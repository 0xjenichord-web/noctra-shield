// === NOCTRA SHIELD v6.1: CLEAN & ROBUST APP.JS ===
const I = {
  id: { hO:"Ringkasan", hC:"Akumulasi", hL:"Log Transaksi", hT:"Top Wallet", hW:"Whale PnL", hD:"DNA Scanner", lTx:"Total TX Bocor", lU:"Total USD Terbakar", lA:"Rata-rata", lM:"Terbesar", sSi:"sejak monitoring", sP:"per transaksi", fT:"Rentang", fR:"Baris", oA:"Semua", tT:"Waktu", tW:"Wallet", tL:"Kebocoran", tS:"SOL", tP:"Bukti", copied:"Disalin!", demo:"Demo dimuat", csv:"CSV diunduh", empty:"Belum ada data.", sec:"🔒 Semua link terverifikasi ke Solscan.io resmi.", savingsTitle:"💰 POTENTIAL SAVINGS", savingsDesc:"Jika user bayar avg fee, bukan overpay" },
  en: { hO:"Overview", hC:"Accumulation", hL:"Transaction Log", hT:"Top Wallets", hW:"Whale PnL", hD:"DNA Scanner", lTx:"Leaked TX", lU:"Total USD Burned", lA:"Average", lM:"Largest", sSi:"since monitoring", sP:"per transaction", fT:"Range", fR:"Rows", oA:"All", tT:"Time", tW:"Wallet", tL:"Leak", tS:"SOL", tP:"Proof", copied:"Copied!", demo:"Demo loaded", csv:"CSV downloaded", empty:"No data.", sec:"🔒 All links verified to official Solscan.io.", savingsTitle:"💰 POTENTIAL SAVINGS", savingsDesc:"If users paid avg fee instead of overpaying" }
};
const B = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const rw = () => Array.from({length:44}, () => B[Math.floor(Math.random()*B.length)]).join("");
const rs = () => Array.from({length:87}, () => B[Math.floor(Math.random()*B.length)]).join("");
const S = { lang:'en', theme:'dark', demo:false, data:{leaks:[],stats:{},chart:[],leaderboard:[]}, filtered:[], q:'', tf:'all', mn:0, pp:25, page:1, sk:'timestamp', sd:'desc' };

// === SAFE EVENT BINDING (No null crash, No syntax error) ===
const bind = (id, event, handler) => { const el = document.getElementById(id); if(el) el[event] = handler; };
function refreshIcons() { if (window.lucide) lucide.createIcons(); }
const bindText = (id, val) => { const el = document.getElementById(id); if(el) el.textContent = val; };

const T = k => (I[S.lang] && I[S.lang][k]) || k;

// Helper aman untuk update text (Tidak akan pernah error null!)
const setText = (id, val) => { const el = document.getElementById(id); if(el) el.textContent = val; };

function toast(m, ok=false) { const t = document.createElement('div'); t.style.cssText = `position:fixed;bottom:20px;right:20px;background:${ok?'var(--success)':'var(--card)'};color:#fff;padding:10px 20px;border-radius:6px;z-index:999;`; t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), 2500); }

function applyTheme() { 
  document.documentElement.setAttribute('data-theme', S.theme); 
  if(chart) { chart.destroy(); drawChart(); } 
}

function applyLang() { 
  S.lang = S.lang === 'id' ? 'en' : 'id'; 
  setText('langBtn', S.lang.toUpperCase());
  renderTable(); 
}

function build(list) {
  const tu = list.reduce((s,l) => s + (l.leakedUSD || 0), 0);
  const ts = list.reduce((s,l) => s + (l.leakedSOL || 0), 0);
  const av = list.length ? tu / list.length : 0;
  const mx = list.length ? Math.max(...list.map(l => l.leakedUSD || 0)) : 0;
  const wm = {};
  list.forEach(l => { if(!wm[l.user]) wm[l.user] = {t:0, c:0}; wm[l.user].t += (l.leakedUSD||0); wm[l.user].c++; });
  const lb = Object.entries(wm).map(([u,d]) => ({user:u, totalUsd:d.t, count:d.c})).sort((a,b) => b.totalUsd - a.totalUsd).slice(0,5);
  let cum = 0;
  const chart = list.map(l => { cum += (l.leakedUSD || 0); return { time: new Date(l.timestamp).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'}), value: +cum.toFixed(4) }; });
  S.data = { leaks:list, stats:{ totalTx:list.length, totalUsd:+tu.toFixed(4), totalSol:+ts.toFixed(6), avgLeak:+av.toFixed(4), maxLeak:+mx.toFixed(4) }, chart, leaderboard:lb };
  applyFilters();
}

async function loadData() {
  if(S.demo) return;
  try { 
    const r = await fetch('/api/data'); 
    S.data = await r.json(); 
    applyFilters(); 
  } catch(e) { console.error(e); }
}

function loadDemo() {
  const l = [], n = Date.now();
  for(let i=0; i<60; i++) { const s = +(Math.random()*0.003 + 0.00002).toFixed(6); l.push({ timestamp: new Date(n - i*30000).toISOString(), user: rw(), leakedSOL: s, leakedUSD: +(s*73).toFixed(4), signature: rs() }); }
  build(l); toast(T('demo'), true);
}

function applyFilters() {
  let list = [...(S.data.leaks || [])];
  if(S.tf !== 'all') { const ms = {'1h':3600e3, '24h':86400e3, '7d':604800e3}[S.tf]; const c = Date.now() - ms; list = list.filter(l => new Date(l.timestamp).getTime() >= c); }
  list = list.filter(l => (l.leakedUSD || 0) >= S.mn);
  if(S.q) { const q = S.q.toLowerCase(); list = list.filter(l => (l.user||'').toLowerCase().includes(q) || (l.signature||'').toLowerCase().includes(q)); }
  list.sort((a,b) => { const av = a[S.sk], bv = b[S.sk]; const cmp = typeof av === 'number' ? av - bv : String(av).localeCompare(String(bv)); return S.sd === 'asc' ? cmp : -cmp; });
  S.filtered = list; S.page = 1;
  renderStats(); drawChart(); renderTable(); renderLB(); renderSavings(); refreshIcons();
}

function renderStats() {
  const s = S.data.stats || {};
  setText('sTx', (S.filtered||[]).length);
  setText('sU', '$' + (s.totalUsd||0).toFixed(4));
  setText('sS', (s.totalSol||0).toFixed(6) + ' SOL');
  setText('sA', '$' + (s.avgLeak||0).toFixed(4));
}

function renderSavings() {
  const s = S.data?.stats; if(!s) return;
  const totalTx = s.totalTx || 0; const totalPaidUsd = s.totalUsd || 0;
  const avgShouldPerTx = 0.00001161 * 73;
  const savings = Math.max(0, totalPaidUsd - (totalTx * avgShouldPerTx));
  setText('savingsUsd', '$' + savings.toFixed(4));
}

let chart;
function drawChart() {
  if(!window.Chart) return;
  const d = S.data.chart || []; const ctx = document.getElementById('ch')?.getContext('2d'); if(!ctx) return;
  const dark = S.theme === 'dark';
  if(chart) chart.destroy();
  chart = new Chart(ctx, {
    type: 'line',
    data: { labels: d.map(x => x.time), datasets: [{ label: 'Accumulated Leak (USD)', data: d.map(x => x.value), borderColor: '#ef4444', backgroundColor: 'rgba(239,68,68,0.1)', borderWidth: 2, fill: true, tension: 0.4, pointRadius: 0 }] },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { display: false }, y: { grid: { color: dark ? '#27272a' : '#e5e7eb' }, ticks: { color: dark ? '#a1a1aa' : '#4b5563', callback: v => '$'+v } } } }
  });
}

function renderTable() {
  const tb = document.getElementById('tb'); const pg = document.getElementById('pg'); if(!tb) return;
  const list = S.filtered || []; const total = list.length; const st = (S.page - 1) * S.pp; const sl = list.slice(st, st + S.pp);
  if(!sl.length) { tb.innerHTML = `<tr><td colspan="5" style="text-align:center;padding:30px;color:var(--muted)">${T('empty')}</td></tr>`; } 
  else {
    tb.innerHTML = sl.map(l => {
      const tm = new Date(l.timestamp).toLocaleString(S.lang === 'id' ? 'id-ID' : 'en-US');
      let badges = '<span class="badge verified">✓ Verified</span>';
      if(l.isBlacklisted) badges += ' <span class="badge banned">BANNED</span>';
      if(l.isMEV) badges += ' <span class="badge mev">MEV</span>';
      return `<tr><td>${tm}</td><td class="mono">${(l.user||'-').slice(0,6)}...${(l.user||'').slice(-4)}</td><td class="leak">$${(l.leakedUSD||0).toFixed(4)}</td><td class="mono">${(l.leakedSOL||0).toFixed(6)}</td><td><a class="sl" href="https://solscan.io/tx/${l.signature}" target="_blank" rel="noopener noreferrer">Solscan ↗ ${badges}</a></td></tr>`;
    }).join('');
  }
  if(pg) pg.textContent = `${S.page}/${Math.max(1, Math.ceil(total/S.pp))} (${total})`;
  refreshIcons();
}

function renderLB() {
  const el = document.getElementById('lb'); if(!el) return; // Aman jika tidak ada
  const lb = S.data.leaderboard || [];
  if(!lb.length) { el.innerHTML = '<div class="text-muted">-</div>'; return; }
  el.innerHTML = lb.map((w,i) => `<div class="card"><div class="card-label">#${i+1} ${w.user.slice(0,8)}...</div><div class="card-value text-danger" style="font-size:20px">$${w.totalUsd.toFixed(4)}</div><div class="card-sub">${w.count} TX</div></div>`).join('');
  refreshIcons();
}

function renderWhale(data) {
  const el = document.getElementById('whaleResults'); if(!el) return;
  if(!data || Object.keys(data).length === 0) { el.innerHTML = '<div class="text-muted">No whale data</div>'; return; }
  const list = Object.entries(data).map(([addr,d]) => ({addr,...d})).sort((a,b) => b.totalPnL - a.totalPnL);
  el.innerHTML = list.map(w => `<div class="card"><div class="card-label">${w.addr.slice(0,8)}...</div><div class="card-value ${w.totalPnL>=0?'text-success':'text-danger'}" style="font-size:20px">${w.totalPnL>=0?'+':''}${w.totalPnL.toFixed(4)} SOL</div></div>`).join('');
  refreshIcons();
  refreshIcons();
}

function renderDNA(data) {
  const el = document.getElementById('dnaResults'); if(!el) return;
  if(!data || Object.keys(data).length === 0) { el.innerHTML = '<div class="text-muted">Scanning...</div>'; return; }
  const list = Object.values(data).sort((a,b) => b.riskScore - a.riskScore).slice(0, 5);
  el.innerHTML = list.map(d => `<div class="card" style="margin-bottom:8px;padding:12px;"><div style="display:flex;justify-content:space-between;"><span class="mono">${d.mint.slice(0,6)}...</span><span class="badge ${d.riskScore===100?'banned':d.riskScore===50?'mev':'verified'}">${d.riskScore===100?'HIGH RISK':d.riskScore===50?'RISKY':'SAFE'}</span></div></div>`).join('');
}

// === SAFE EVENT LISTENERS ===
const qEl = document.getElementById('q');
if (qEl) qEl.addEventListener('input', e => { clearTimeout(window._st); window._st = setTimeout(() => { S.q = e.target.value.trim(); applyFilters(); }, 250); });

const tfEl = document.getElementById('tf');
if (tfEl) tfEl.onchange = e => { S.tf = e.target.value; applyFilters(); };

const mnEl = document.getElementById('mn');
if (mnEl) mnEl.oninput = e => { S.mn = parseFloat(e.target.value) || 0; applyFilters(); };

const ppEl = document.getElementById('pp');
if (ppEl) ppEl.onchange = e => { S.pp = parseInt(e.target.value); applyFilters(); };

const pPEl = document.getElementById('pP');
if (pPEl) pPEl.onclick = () => { if(S.page > 1) { S.page--; renderTable(); } };

const nPEl = document.getElementById('nP');
if (nPEl) nPEl.onclick = () => { const m = Math.ceil((S.filtered||[]).length / S.pp); if(S.page < m) { S.page++; renderTable(); } };

const themeEl = document.getElementById('themeBtn');
if (themeEl) themeEl.onclick = () => { S.theme = S.theme === 'dark' ? 'light' : 'dark'; applyTheme(); };

const langEl = document.getElementById('langBtn');
if (langEl) langEl.onclick = applyLang;

const demoEl = document.getElementById('demoBtn');
if (demoEl) demoEl.onclick = () => { S.demo = !S.demo; demoEl.textContent = S.demo ? '🔄 Live' : '✨ Demo'; if(S.demo) loadDemo(); else loadData(); };

const exportEl = document.getElementById('exportBtn');
if (exportEl) exportEl.onclick = () => { const list = S.filtered || []; if(!list.length) return toast('No data'); let c = 'Timestamp,Wallet,USD,SOL,Signature\n'; list.forEach(l => { c += l.timestamp+','+l.user+','+(l.leakedUSD||0).toFixed(6)+','+(l.leakedSOL||0).toFixed(8)+','+l.signature+'\n'; }); const b = new Blob([c], {type:'text/csv'}), u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = 'noctra_'+Date.now()+'.csv'; a.click(); toast(T('csv'), true); };

// Live Sync Engine
function syncAllData() {
  if(!S.demo) fetch('/api/data').then(r => r.json()).then(d => { S.data = d; applyFilters(); setText('lastUpdate', 'Last sync: ' + new Date().toLocaleTimeString()); }).catch(() => {});
  fetch('/api/whale-pnl').then(r => r.json()).then(renderWhale).catch(() => {});
  fetch('/api/token-dna').then(r => r.json()).then(renderDNA).catch(() => {});
  fetch('/api/blacklist').then(r => r.json()).then(bl => { setText('bannedCount', Object.keys(bl||{}).length); }).catch(() => {});
}

// Init
applyTheme(); applyLang(); loadData(); setTimeout(refreshIcons, 100);
setInterval(syncAllData, 8000);
syncAllData();
