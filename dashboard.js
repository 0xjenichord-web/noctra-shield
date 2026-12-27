"use strict";
var http = require("http");
var fs = require("fs");
var path = require("path");
var ROOT = __dirname;
var PUB = path.join(ROOT, "public");
var PORT = Number(process.env.PORT || 3000);
var MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".map": "application/json"
};
function readJSON(file, fallback) {
  try {
    var t = fs.readFileSync(path.join(ROOT, file), "utf8");
    if (!t || !t.trim()) return fallback;
    return JSON.parse(t);
  } catch (e) {
    return fallback;
  }
}
function leakList() {
  var j = readJSON("leaks.json", []);
  if (Array.isArray(j)) return j;
  if (j && Array.isArray(j.leaks)) return j.leaks;
  if (j && Array.isArray(j.rows)) return j.rows;
  return [];
}
function sendJSON(res, code, obj) {
  var body = JSON.stringify(obj);
  res.writeHead(code, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Access-Control-Allow-Origin": "*"
  });
  res.end(body);
}
function fileInfo(f) {
  try {
    var s = fs.statSync(path.join(ROOT, f));
    return { exists: true, bytes: s.size, mtime: s.mtimeMs };
  } catch (e) {
    return { exists: false, bytes: 0, mtime: 0 };
  }
}
function buildStats(a) {
  var u = 0, s = 0, mx = 0, wm = {};
  for (var i = 0; i < a.length; i++) {
    var l = a[i] || {};
    var usd = Number(l.leakedUSD || 0);
    var sol = Number(l.leakedSOL || 0);
    u += usd; s += sol;
    if (usd > mx) mx = usd;
    var w = l.user || "unknown";
    if (!wm[w]) wm[w] = { user: w, totalUsd: 0, count: 0 };
    wm[w].totalUsd += usd; wm[w].count++;
  }
  var lb = Object.keys(wm).map(function (k) { return wm[k]; })
    .sort(function (x, y) { return y.totalUsd - x.totalUsd; }).slice(0, 5);
  return {
    totalTx: a.length,
    totalUsd: Math.round(u * 1e4) / 1e4,
    totalSol: Math.round(s * 1e6) / 1e6,
    avgLeak: a.length ? Math.round((u / a.length) * 1e4) / 1e4 : 0,
    maxLeak: Math.round(mx * 1e4) / 1e4
  };
}
var server = http.createServer(function (req, res) {
  var url = (req.url || "/").split("?")[0];
  if (url === "/api/data") {
    var a = leakList();
    return sendJSON(res, 200, { leaks: a, stats: buildStats(a), chart: [], leaderboard: [], source: "bot-files", at: Date.now() });
  }
  if (url === "/api/whale-pnl") return sendJSON(res, 200, readJSON("whale_pnl.json", {}));
  if (url === "/api/token-dna") return sendJSON(res, 200, readJSON("token_dna.json", {}));
  if (url === "/api/blacklist") return sendJSON(res, 200, readJSON("blacklist.json", {}));
  if (url === "/api/health") {
    return sendJSON(res, 200, {
      ok: true,
      leaks: leakList().length,
      files: {
        "leaks.json": fileInfo("leaks.json"),
        "whale_pnl.json": fileInfo("whale_pnl.json"),
        "token_dna.json": fileInfo("token_dna.json"),
        "blacklist.json": fileInfo("blacklist.json")
      },
      at: Date.now()
    });
  }
  if (url.indexOf("/api/") === 0) return sendJSON(res, 404, { error: "unknown endpoint" });
  var rel = url === "/" ? "/index.html" : url;
  var file = path.normalize(path.join(PUB, rel));
  if (file.indexOf(PUB) !== 0) { res.writeHead(403); return res.end("forbidden"); }
  fs.readFile(file, function (err, buf) {
    if (err) {
      if (rel !== "/index.html") { res.writeHead(404, { "Content-Type": "text/plain" }); return res.end("not found"); }
      res.writeHead(500, { "Content-Type": "text/plain" }); return res.end("index missing");
    }
    var ext = path.extname(file).toLowerCase();
    res.writeHead(200, {
      "Content-Type": MIME[ext] || "application/octet-stream",
      "Cache-Control": ext === ".html" ? "no-store" : "public, max-age=60",
      "Access-Control-Allow-Origin": "*"
    });
    res.end(buf);
  });
});
server.on("error", function (e) {
  if (e && e.code === "EADDRINUSE") {
    console.error("PORT " + PORT + " already in use. Stop the old dashboard first: ./noctra.sh stop");
    process.exit(1);
  }
  console.error(e);
  process.exit(1);
});
server.listen(PORT, "0.0.0.0", function () {
  console.log("Noctra server on http://0.0.0.0:" + PORT + " (api + public)");
});
