var CACHE = "noctra-v11";
self.addEventListener("install", function(e){
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function(c){ return c.add("./").catch(function(){}); }));
});
self.addEventListener("activate", function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.map(function(k){ if(k !== CACHE) return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});
self.addEventListener("fetch", function(e){
  var req = e.request;
  if(req.method !== "GET") return;
  if(req.mode === "navigate"){
    e.respondWith(fetch(req).then(function(res){
      var cp = res.clone();
      caches.open(CACHE).then(function(c){ c.put("./", cp); });
      return res;
    }).catch(function(){ return caches.match(req).then(function(m){ return m || caches.match("./"); }); }));
    return;
  }
  if(req.url.indexOf("/api/") >= 0){
    e.respondWith(fetch(req).catch(function(){ return new Response("{}", {headers: {"Content-Type": "application/json"}}); }));
    return;
  }
  e.respondWith(fetch(req).catch(function(){ return caches.match(req); }));
});
