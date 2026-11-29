const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json'
};

function loadData() {
  try {
    if (!fs.existsSync('leaks.json')) return [];
    const raw = fs.readFileSync('leaks.json', 'utf8');
    return raw.trim() ? JSON.parse(raw) : [];
  } catch (e) { return []; }
}

function buildResponse(leaks, query) {
  let filtered = leaks;
  if (query) {
    const q = query.toLowerCase();
    filtered = leaks.filter(l =>
      (l.user && l.user.toLowerCase().includes(q)) ||
      (l.signature && l.signature.toLowerCase().includes(q))
    );
  }
  const totalUsd = filtered.reduce((s, l) => s + (l.leakedUSD || 0), 0);
  const totalSol = filtered.reduce((s, l) => s + (l.leakedSOL || 0), 0);
  const avgLeak = filtered.length > 0 ? totalUsd / filtered.length : 0;
  const maxLeak = filtered.length > 0 ? Math.max(...filtered.map(l => l.leakedUSD || 0)) : 0;
  const wm = {};
  filtered.forEach(l => {
    if (!wm[l.user]) wm[l.user] = { t: 0, c: 0 };
    wm[l.user].t += (l.leakedUSD || 0); wm[l.user].c++;
  });
  const lb = Object.entries(wm).map(([u, d]) => ({ user: u, totalUsd: d.t, count: d.c }))
    .sort((a, b) => b.totalUsd - a.totalUsd).slice(0, 5);
  let cum = 0;
  let cumBase = 0, cumPriority = 0, cumLeak = 0;
  const chart = filtered.map(l => {
    cum += (l.leakedUSD || 0);
    cumBase += (l.feeBreakdown?.base || 0.000005) * 73;
    cumPriority += (l.feeBreakdown?.priority || 0) * 73;
    cumLeak += (l.leakedUSD || ((l.feeBreakdown && l.feeBreakdown.leak) || 0) * 73);
    return { time: new Date(l.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), value: +cum.toFixed(4), base: +cumBase.toFixed(4), priority: +cumPriority.toFixed(4), leak: +cumLeak.toFixed(4) };
  });
  return { leaks: filtered.slice().reverse(), stats: { totalTx: filtered.length, totalUsd: +totalUsd.toFixed(4), totalSol: +totalSol.toFixed(6), avgLeak: +avgLeak.toFixed(4), maxLeak: +maxLeak.toFixed(4) }, leaderboard: lb, chart };
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  res.setHeader('Access-Control-Allow-Origin', '*');

  // API endpoint
  if (url.pathname === '/api/data') {
    const leaks = loadData();
    const query = url.searchParams.get('q') || '';
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(buildResponse(leaks, query)));
    return;
  }

  
  
  // API Endpoint: Whale PnL
  if (url.pathname === '/api/whale-pnl') {
    res.setHeader('Content-Type', 'application/json');
    try {
      if (!fs.existsSync('whale_pnl.json')) res.end('{}');
      else res.end(fs.readFileSync('whale_pnl.json', 'utf8'));
    } catch(e) { res.end('{}'); }
    return;
  }

  
  // API Endpoint: Blacklist & Threats
  if (url.pathname === '/api/blacklist') {
    res.setHeader('Content-Type', 'application/json');
    try {
      if (!fs.existsSync('blacklist.json')) res.end('{}');
      else res.end(fs.readFileSync('blacklist.json', 'utf8'));
    } catch(e) { res.end('{}'); }
    return;
  }

  // API Endpoint: Token DNA
  if (url.pathname === '/api/token-dna') {
    res.setHeader('Content-Type', 'application/json');
    try {
      if (!fs.existsSync('token_dna.json')) res.end('{}');
      else res.end(fs.readFileSync('token_dna.json', 'utf8'));
    } catch(e) { res.end('{}'); }
    return;
  }

  // Static files dari folder public/ (dengan keamanan path traversal)
  let filePath = path.join(PUBLIC_DIR, url.pathname === '/' ? 'index.html' : url.pathname);
  filePath = path.resolve(filePath);
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403); res.end('Forbidden'); return;
  }

  const ext = path.extname(filePath).toLowerCase();
  const mime = MIME[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, data) => {
    if (err) { res.writeHead(404); res.end('Not Found'); return; }
    res.writeHead(200, { 'Content-Type': mime, 'Cache-Control': 'no-cache' });
    res.end(data);
  });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`\n🚀 Noctra Shield Dashboard v5.5 (Separated)`);
  console.log(`📁 Struktur: public/{index.html, style.css, app.js}`);
  console.log(`🌐 http://localhost:${PORT}\n`);
});
