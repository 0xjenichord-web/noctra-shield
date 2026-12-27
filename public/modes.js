(function(){
"use strict";
if(window.__nsModes)return;
window.__nsModes=true;
function g(id){return document.getElementById(id);}
function ls(k,f){try{var v=localStorage.getItem(k);return v===null?f:JSON.parse(v);}catch(e){return f;}}
function sv(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
var MD={
id:{live:"LIVE",demo:"DEMO",stripLive:"Streaming dari node Solana operator. Semua angka di bawah adalah catatan on-chain nyata.",stripDemo:"MODE DEMO: semua catatan disimulasikan untuk evaluasi antarmuka. Bukan data on-chain. Ekspor diberi awalan DEMO_.",stripOff:"LIVE / OFFLINE: node tidak terjangkau. Menampilkan data live terakhir yang baik, bukan simulasi.",stripWait:"LIVE / MENUNGGU: endpoint menjawab tetapi belum ada catatan. Periksa langkah aktivasi di bawah, atau jelajahi antarmuka dengan DEMO.",guide:"Panduan mode",guideT:"LIVE atau DEMO?",guideB:"Dashboard ini punya dua sumber data yang tidak pernah dicampur. Pilih satu, dan seluruh antarmuka mengikuti pilihan itu.",gLiveT:"LIVE",gLiveB:"Catatan on-chain nyata dari bot operator (/api/data, whale-pnl, token-dna, blacklist). Jika kosong, panel menampilkan keadaan kosong dengan langkah aktivasi, bukan data palsu.",gDemoT:"DEMO",gDemoB:"Dataset simulasi deterministik untuk mencoba filter, zoom, tag, arsip, dan ekspor. Ribbon DEMO dan watermark selalu terlihat selama mode ini aktif.",startLive:"Mulai LIVE",exploreDemo:"Jelajahi DEMO",dontShow:"Jangan tampilkan lagi",modeSet:"Mode diganti",openDemo:"Buka DEMO",enableLive:"Cara aktifkan live",simFeed:"FEED SIMULASI - bukan transaksi nyata",lastGood:"live terakhir",waitT:"Menunggu catatan live pertama",waitB:"Bot operator belum menulis file data di host ini. Jalankan bot, atau jelajahi antarmuka dengan dataset DEMO.",emptyLeakT:"Belum ada bocor fee live",emptyLeakB:"Setiap transaksi yang membayar fee prioritas di atas rata-rata jaringan akan muncul di sini beserta bukti Solscan.",emptyWhaleT:"Belum ada trade whale live",emptyWhaleB:"PnL whale tetap kosong sampai wallet di SMART_WALLETS benar-benar swap. Isi .env lalu restart bot untuk mengaktifkan.",emptyDnaT:"Belum ada scan DNA live",emptyDnaB:"Scanner membaca mint/freeze authority on-chain. Tempel mint address di kolom scan untuk memeriksa token sekarang.",emptyBanT:"Belum ada token di-ban live",emptyBanB:"Blacklist otonom terisi saat scanner menemukan mint+freeze authority aktif pada token yang dipantau.",emptyTopT:"Belum ada wallet boros live",emptyTopB:"Peringkat wallet muncul setelah catatan bocor fee live pertama masuk.",emptyChartT:"Grafik menunggu data live",emptyChartB:"Akumulasi, panas jam/hari, distribusi, dan anomali dihitung hanya dari catatan live.",exportedDemo:"EKSPOR DEMO - data simulasi",ribbonDemo:"DEMO / SIMULASI",ribbonLive:"LIVE",ribbonOff:"LIVE / OFFLINE",ribbonWait:"LIVE / MENUNGGU",diagT:"Diagnosis sumber live",diagB:"Endpoint menjawab 200 tetapi daftar kosong berarti proses bot belum menulis file di host ini. Jalankan langkah berikut di terminal host, lalu tekan Refresh.",d1:"Cek proses bot hidup",d2:"Cek file data terisi",d3:"Restart bot dan dashboard",d4:"Isi wallet pantauan untuk whale",copyCmd:"Copy perintah",retry:"Coba LIVE lagi",copiedCmd:"Perintah disalin",botHint:"Jika leaks.json tetap 0 byte, bot belum memantau transaksi: periksa HELIUS_API_KEY dan koneksi WebSocket di log bot."},
en:{live:"LIVE",demo:"DEMO",stripLive:"Streaming from the operator Solana node. Every number below is a real on-chain record.",stripDemo:"DEMO MODE: all records are simulated for interface evaluation. Not on-chain data. Exports are prefixed DEMO_.",stripOff:"LIVE / OFFLINE: node unreachable. Showing the last good live data, never simulation.",stripWait:"LIVE / WAITING: endpoints answer but no records yet. Follow the activation steps below, or explore the interface in DEMO.",guide:"Mode guide",guideT:"LIVE or DEMO?",guideB:"This dashboard has two data sources that are never mixed. Pick one and the whole interface follows it.",gLiveT:"LIVE",gLiveB:"Real on-chain records from the operator bot (/api/data, whale-pnl, token-dna, blacklist). If empty, panels show an empty state with activation steps, never fake data.",gDemoT:"DEMO",gDemoB:"A deterministic simulated dataset for trying filters, zoom, tags, archive and exports. A DEMO ribbon and watermark stay visible the whole time.",startLive:"Start LIVE",exploreDemo:"Explore DEMO",dontShow:"Do not show again",modeSet:"Mode switched",openDemo:"Open DEMO",enableLive:"How to enable live",simFeed:"SIMULATED FEED - not real transactions",lastGood:"last good live",waitT:"Waiting for the first live record",waitB:"The operator bot has not written data files on this host yet. Run the bot, or explore the interface with the DEMO dataset.",emptyLeakT:"No live fee leaks yet",emptyLeakB:"Every transaction paying priority fee above the network average appears here with Solscan proof.",emptyWhaleT:"No live whale trades yet",emptyWhaleB:"Whale PnL stays empty until wallets in SMART_WALLETS actually swap. Set .env and restart the bot to enable.",emptyDnaT:"No live DNA scans yet",emptyDnaB:"The scanner reads mint/freeze authority on-chain. Paste a mint address in the scan field to check a token now.",emptyBanT:"No live banned tokens yet",emptyBanB:"The autonomous blacklist fills when the scanner finds active mint+freeze authority on watched tokens.",emptyTopT:"No live leaky wallets yet",emptyTopB:"The wallet ranking appears after the first live fee-leak records arrive.",emptyChartT:"Chart waiting for live data",emptyChartB:"Accumulation, hour/weekday heat, distribution and anomalies are computed from live records only.",exportedDemo:"DEMO EXPORT - simulated data",ribbonDemo:"DEMO / SIMULATED",ribbonLive:"LIVE",ribbonOff:"LIVE / OFFLINE",ribbonWait:"LIVE / WAITING",diagT:"Live source diagnosis",diagB:"Endpoints answering 200 with empty lists mean the bot process has not written files on this host yet. Run these steps in the host terminal, then press Refresh.",d1:"Check the bot process is alive",d2:"Check data files are populated",d3:"Restart bot and dashboard",d4:"Set watched wallets for whales",copyCmd:"Copy commands",retry:"Retry LIVE",copiedCmd:"Commands copied",botHint:"If leaks.json stays 0 bytes the bot is not observing transactions: check HELIUS_API_KEY and the WebSocket connection in the bot log."}
};
function mt(k){var d=MD[window.S.lang]||MD.en;return d[k]||MD.en[k]||k;}
var cache={data:null,whales:null,dna:null,black:null};
var lastGood=0,lastPollTs=0;
function state(){
var S=window.S;
if(S.mode==="demo")return "demo";
if(S.health.data==="ok")return "live";
if(S.health.data==="off")return "off";
if(S.mode==='live' && S.leaks && S.leaks.length > 0) return 'live';
return "wait";
}
function cmds(){
return ["./noctra.sh status","ls -lh leaks.json whale_pnl.json token_dna.json blacklist.json","./noctra.sh restart","grep SMART_WALLETS .env"].join("\n");
}
function diagHTML(){
return '<div style="max-width:520px;display:flex;flex-direction:column;gap:8px;text-align:left">'+
'<b style="font-size:14px;text-align:center">'+mt("diagT")+'</b>'+
'<span class="sub" style="font-size:12px;text-align:center">'+mt("diagB")+'</span>'+
'<div class="fm">1 '+mt("d1")+'\n   ./noctra.sh status</div>'+
'<div class="fm">2 '+mt("d2")+'\n   ls -lh leaks.json whale_pnl.json token_dna.json blacklist.json</div>'+
'<div class="fm">3 '+mt("d3")+'\n   ./noctra.sh restart</div>'+
'<div class="fm">4 '+mt("d4")+'\n   grep SMART_WALLETS .env</div>'+
'<span class="sub" style="font-size:11px">'+mt("botHint")+'</span>'+
'<span style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:4px">'+
'<button data-mact="copycmd"><svg class="ic sm"><use href="#i-copy"/></svg>'+mt("copyCmd")+'</button>'+
'<button data-mact="retry"><svg class="ic sm"><use href="#i-reset"/></svg>'+mt("retry")+'</button>'+
'<button data-mact="demo"><svg class="ic sm"><use href="#i-spark"/></svg>'+mt("openDemo")+'</button>'+
'</span></div>';
}
function emptyHTML(kind){
var map={leaks:["emptyLeakT","emptyLeakB"],whale:["emptyWhaleT","emptyWhaleB"],dna:["emptyDnaT","emptyDnaB"],ban:["emptyBanT","emptyBanB"],top:["emptyTopT","emptyTopB"],chart:["emptyChartT","emptyChartB"]};
var m=map[kind]||map.leaks;
return '<div style="max-width:420px;display:flex;flex-direction:column;gap:8px;align-items:center;text-align:center">'+
'<svg class="ic" style="width:26px;height:26px;color:var(--blue)"><use href="#i-clock"/></svg>'+
'<b style="font-size:14px">'+mt(m[0])+'</b>'+
'<span class="sub" style="font-size:12px">'+mt(m[1])+'</span>'+
'<span style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:4px">'+
'<button data-mact="demo"><svg class="ic sm"><use href="#i-spark"/></svg>'+mt("openDemo")+'</button>'+
'<button data-mact="help"><svg class="ic sm"><use href="#i-book"/></svg>'+mt("enableLive")+'</button>'+
'</span></div>';
}
function put(id,html){var e=g(id);if(e)e.innerHTML=html;}
function overlay(wrapId,html){
var w=g(wrapId);if(!w)return;
if(getComputedStyle(w).position==="static")w.style.position="relative";
var o=w.querySelector(".ovl");
if(!o){o=document.createElement("div");o.className="ovl";w.appendChild(o);}
o.innerHTML=html;
}
function clearOverlay(wrapId){var w=g(wrapId);if(!w)return;var o=w.querySelector(".ovl");if(o)o.remove();}
function paintEmpties(){
var S=window.S,st=state();
var liveEmpty=(st==="wait");
var tape=g("tapein");
if(S.mode==="demo"){
if(tape)tape.classList.remove("stop");
clearOverlay("chartWrap");clearOverlay("histWrap");
var dg0=g("diag");if(dg0)dg0.style.display="none";
return;
}
if(tape){
if(liveEmpty||(st==="off"&&!cache.data)){
tape.classList.add("stop");
tape.innerHTML='<span style="cursor:default;color:var(--muted)">LIVE FEED - '+(st==="off"?mt("stripOff"):mt("stripWait"))+'</span>';
}else tape.classList.remove("stop");
}
if(liveEmpty){
put("tb",'<tr><td colspan="7">'+emptyHTML("leaks")+'</td></tr>');
put("rows",emptyHTML("leaks"));
put("top5",emptyHTML("top"));
put("whaleList",emptyHTML("whale"));
put("dnaList",emptyHTML("dna"));
put("banList",emptyHTML("ban"));
put("anomList",emptyHTML("chart"));
put("heat",'<div style="grid-column:1/-1">'+emptyHTML("chart")+'</div>');
overlay("chartWrap",emptyHTML("chart"));
overlay("histWrap",emptyHTML("chart"));
}else{
clearOverlay("chartWrap");clearOverlay("histWrap");
if(!Object.keys(S.whales).length)put("whaleList",emptyHTML("whale"));
if(!Object.keys(S.dna).length)put("dnaList",emptyHTML("dna"));
if(!Object.keys(S.blacklist).length)put("banList",emptyHTML("ban"));
}
var dg=g("diag");
if(dg){
dg.style.display=(st==="wait"||st==="off")?"block":"none";
if(st==="wait"||st==="off")dg.innerHTML=diagHTML();
}
}
function paintStatus(){
var S=window.S,st=state();
document.body.setAttribute("data-mode",S.mode);
var rb=g("ribbon");
if(rb){
rb.className="ribbon "+st;
rb.textContent=st==="demo"?mt("ribbonDemo"):st==="live"?mt("ribbonLive"):st==="off"?mt("ribbonOff"):mt("ribbonWait");
}
var wm=g("wm");if(wm)wm.style.display=S.mode==="demo"?"flex":"none";
var strip=g("modeStrip");
if(strip){
strip.className="modeStrip "+st;
var txt=st==="demo"?mt("stripDemo"):st==="live"?mt("stripLive"):st==="off"?mt("stripOff")+" ("+mt("lastGood")+" "+(lastGood?new Date(lastGood).toLocaleTimeString():"-")+")":mt("stripWait");
strip.innerHTML='<span class="src '+st+'">'+(st==="demo"?"DEMO":st==="live"?"LIVE":st==="off"?"OFFLINE":"WAITING")+'</span><span>'+txt+'</span>';
}
var segL=g("segLive"),segD=g("segDemo");
if(segL)segL.setAttribute("aria-pressed",S.mode==="live"?"true":"false");
if(segD)segD.setAttribute("aria-pressed",S.mode==="demo"?"true":"false");
var hm=g("hdrMode");if(hm)hm.textContent=st==="demo"?"DEMO":st==="live"?"LIVE 8s":st==="off"?"OFFLINE":"WAITING";
var dot=g("connDot");if(dot)dot.className="dot "+(st==="demo"?"demo":st==="off"?"off":st==="wait"?"wait":"");
var ch=g("connHint");if(ch)ch.textContent=st==="demo"?"DEMO":st==="live"?"LIVE":st==="off"?"OFFLINE":"WAITING";
var rm=g("rtMode");if(rm){rm.className="src "+st;rm.textContent=st==="demo"?"DEMO":st==="live"?"LIVE":st==="off"?"OFFLINE":"WAITING";}
var rl=g("rtLast");if(rl)rl.textContent=(st==="live"?mt("live"):st==="demo"?"DEMO":mt("lastGood"))+": "+(st==="demo"?new Date().toLocaleTimeString():lastGood?new Date(lastGood).toLocaleTimeString():"-");
var rf=g("rtRefresh");if(rf){rf.disabled=S.mode==="demo";rf.style.opacity=S.mode==="demo"?".45":"1";}
var wn=g("whaleNote");if(wn)wn.style.display="none";
var bn=g("banner");if(bn)bn.style.display="none";
}
function post(){
try{paintEmpties();}catch(e){console.error(e);}
try{paintStatus();}catch(e){console.error(e);}
}
window.poll=function(manual){
var S=window.S;
if(S.mode!=="live")return;
lastPollTs=Date.now();window.lastPoll=lastPollTs;
var t0=performance.now();
function endpoint(path,key,apply){
return fetch(path).then(function(r){if(!r.ok)throw new Error("http");return r.json();}).then(function(x){
var has=x&&(Array.isArray(x)?x.length:Object.keys(x).length);
if(has){cache[key]=x;apply(x);S.health[key]="ok";S.src[key]="live";}
else{cache[key]=null;apply(null);S.health[key]="empty";S.src[key]="empty";}
}).catch(function(){
S.health[key]="off";S.src[key]="off";
if(cache[key])apply(cache[key]);
});
}
var p1=endpoint("/api/data","data",function(x){
window.S.leaks=Array.isArray(x)?x:(x&&Array.isArray(x.leaks)?x.leaks:[]);
if(x&&x.length){window.prevTop=x[0].signature;lastGood=Date.now();}
else window.prevTop=null;
});
var p2=endpoint("/api/whale-pnl","whales",function(x){window.S.whales=x||{};});
var p3=endpoint("/api/token-dna","dna",function(x){window.S.dna=x||{};});
var p4=endpoint("/api/blacklist","black",function(x){window.S.blacklist=x||{};});
Promise.all([p1,p2,p3,p4]).then(function(){
window.S.lat=Math.round(performance.now()-t0);
window.S.conn=window.S.health.data==="ok"?"live":window.S.health.data==="off"?"off":"empty";if(window.S.leaks&&window.S.leaks.length&&typeof window.renderTape==="function")window.renderTape();
window.applyFilters();
if(window.S.leaks && window.S.leaks.length) window.renderTape();
window.updateConn();
post();
if(manual)window.toast(mt("modeSet")+": LIVE");
});
};
function setMode(m,quiet){
var S=window.S;
S.mode=m;sv("ns_mode",m);
if(m==="demo"){
window.applySeed();
S.dismissed={};S.selected={};
S.src={data:"seed",whales:"seed",dna:"seed",black:"seed"};
S.health={data:"seed",whales:"seed",dna:"seed",black:"seed"};
S.conn="demo";window.prevTop=null;
window.renderTape();window.applyFilters();
}else{
S.leaks=[];S.dna={};S.whales={};S.blacklist={};
S.dismissed={};S.selected={};
S.src={data:"empty",whales:"empty",dna:"empty",black:"empty"};
S.health={data:"empty",whales:"empty",dna:"empty",black:"empty"};
S.conn="empty";window.prevTop=null;
window.renderTape();window.applyFilters();
window.poll(false);
}
post();
if(!quiet)window.toast(mt("modeSet")+": "+(m==="demo"?"DEMO":"LIVE"),{warn:m==="demo"});
}
function openGuide(){
var m=g("guide");if(!m)return;
m.classList.add("show");g("scrim").classList.add("show");
}
function closeGuide(){
var m=g("guide");if(!m)return;
m.classList.remove("show");
if(!g("drawer").classList.contains("show")&&!g("pal").classList.contains("show"))g("scrim").classList.remove("show");
}
function build(){
var st=document.createElement("style");
st.textContent=
".ribbon{position:fixed;top:calc(var(--hdr) + var(--nav) + var(--lab) + 6px);right:10px;z-index:53;font-size:9px;font-weight:900;letter-spacing:1.2px;padding:4px 9px;border-radius:999px;box-shadow:var(--shadow)}"+
".ribbon.demo{background:linear-gradient(120deg,var(--violet),var(--magenta));color:#fff}"+
".ribbon.live{background:rgba(34,229,132,.18);color:var(--green)}"+
".ribbon.off{background:rgba(255,176,32,.18);color:var(--amber)}"+
".ribbon.wait{background:rgba(77,163,255,.18);color:var(--blue)}"+
".modeStrip{display:flex;gap:10px;align-items:center;border-radius:12px;padding:10px 12px;margin-bottom:12px;font-size:12px;box-shadow:var(--shadow)}"+
".modeStrip.demo{background:linear-gradient(120deg,rgba(153,69,255,.2),rgba(255,78,205,.14));outline:1px dashed var(--violet)}"+
".modeStrip.live{background:rgba(34,229,132,.1)}"+
".modeStrip.off{background:rgba(255,176,32,.12)}"+
".modeStrip.wait{background:rgba(77,163,255,.12)}"+
".src.wait{background:rgba(77,163,255,.15);color:var(--blue)}"+
".dot.wait{background:var(--blue);box-shadow:0 0 10px var(--blue)}"+
"#wm{position:fixed;inset:0;z-index:40;pointer-events:none;display:none;align-items:center;justify-content:center}"+
"#wm span{font-size:18vw;font-weight:900;letter-spacing:2vw;color:var(--violet);opacity:.06;transform:rotate(-18deg)}"+
"body[data-mode=demo] .hero{outline:2px dashed var(--violet);outline-offset:-2px}"+
".tapein.stop{animation:none;width:100%;justify-content:center}"+
".ovl{position:absolute;inset:0;z-index:4;display:flex;align-items:center;justify-content:center;background:rgba(18,18,34,.88);padding:14px;border-radius:12px}"+
"[data-theme=light] .ovl{background:rgba(255,255,255,.9)}"+
".segmode{display:inline-flex;background:var(--surface2);border-radius:10px;padding:3px;gap:2px;box-shadow:var(--shadow)}"+
".segmode button{min-height:28px;padding:4px 10px;font-size:10px;font-weight:800;letter-spacing:.8px;border-radius:8px;background:transparent;box-shadow:none;color:var(--muted)}"+
".segmode button[aria-pressed=true]{color:#fff}"+
".segmode button#segLive[aria-pressed=true]{background:linear-gradient(120deg,var(--green),var(--teal))}"+
".segmode button#segDemo[aria-pressed=true]{background:linear-gradient(120deg,var(--violet),var(--magenta))}"+
".guide{position:fixed;z-index:86;left:50%;top:50%;transform:translate(-50%,-46%);width:min(620px,calc(100vw - 28px));max-height:86vh;overflow-y:auto;background:var(--overlay);border-radius:18px;box-shadow:0 24px 70px rgba(0,0,0,.7);opacity:0;pointer-events:none;transition:.2s;padding:20px}"+
".guide.show{opacity:1;pointer-events:auto;transform:translate(-50%,-50%)}"+
".guide .cols{display:grid;gap:12px;margin:14px 0}"+
"@media(min-width:640px){.guide .cols{grid-template-columns:1fr 1fr}}"+
".guide .col{border-radius:12px;padding:14px;box-shadow:var(--shadow)}"+
".guide .col.l{background:rgba(34,229,132,.1);outline:1px solid rgba(34,229,132,.35)}"+
".guide .col.d{background:rgba(153,69,255,.12);outline:1px dashed var(--violet)}"+
"#diag{margin:0 0 14px}"+
"#diag .fm{white-space:pre-wrap}";
document.head.appendChild(st);
var rb=document.createElement("div");rb.id="ribbon";rb.className="ribbon wait";document.body.appendChild(rb);
var wm=document.createElement("div");wm.id="wm";wm.innerHTML="<span>DEMO</span>";document.body.appendChild(wm);
var hd=document.querySelector("header");
var old=g("modeBtn");if(old)old.remove();
if(hd&&!g("segMode")){
var sm=document.createElement("span");sm.className="segmode";sm.id="segMode";
sm.innerHTML='<button id="segLive" aria-pressed="false">LIVE</button><button id="segDemo" aria-pressed="false">DEMO</button>';
hd.appendChild(sm);
g("segLive").onclick=function(){setMode("live");};
g("segDemo").onclick=function(){setMode("demo");};
var gb=document.createElement("button");gb.className="hbtn";gb.id="guideBtn";gb.title="Mode guide";
gb.innerHTML='<svg class="ic"><use href="#i-info"/></svg>';
hd.appendChild(gb);gb.onclick=openGuide;
}
var main=document.querySelector("main");
if(main&&!g("modeStrip")){
var ms=document.createElement("div");ms.id="modeStrip";ms.className="modeStrip wait";
main.insertBefore(ms,main.firstChild);
}
if(main&&!g("diag")){
var dg=document.createElement("div");dg.id="diag";dg.className="card";dg.style.display="none";
var strip=g("modeStrip");
if(strip&&strip.nextSibling)main.insertBefore(dg,strip.nextSibling);else main.appendChild(dg);
}
var hw=g("hist");if(hw&&hw.parentNode&&!g("histWrap"))hw.parentNode.id="histWrap";
if(!g("guide")){
var gd=document.createElement("div");gd.id="guide";gd.className="guide";gd.setAttribute("role","dialog");gd.setAttribute("aria-modal","true");
gd.innerHTML='<div class="dhead"><svg class="ic v-blue"><use href="#i-info"/></svg><h3>'+mt("guideT")+'</h3><button id="guideX"><svg class="ic"><use href="#i-x"/></svg></button></div>'+
'<p class="desc">'+mt("guideB")+'</p><div class="cols">'+
'<div class="col l"><div class="lab2" style="color:var(--green)"><svg class="ic sm"><use href="#i-zap"/></svg>'+mt("gLiveT")+'</div><p class="sub" style="margin-top:8px">'+mt("gLiveB")+'</p></div>'+
'<div class="col d"><div class="lab2" style="color:var(--violet)"><svg class="ic sm"><use href="#i-spark"/></svg>'+mt("gDemoT")+'</div><p class="sub" style="margin-top:8px">'+mt("gDemoB")+'</p></div></div>'+
'<label class="mono" style="display:inline-flex;gap:8px;align-items:center;font-size:11px;margin-bottom:12px"><input id="guideNever" type="checkbox" style="min-height:0;width:15px;height:15px;padding:0;box-shadow:none">'+mt("dontShow")+'</label>'+
'<div style="display:flex;gap:8px;flex-wrap:wrap"><button id="guideLive" style="background:linear-gradient(120deg,var(--green),var(--teal));color:#fff"><svg class="ic sm"><use href="#i-zap"/></svg>'+mt("startLive")+'</button><button id="guideDemo" style="background:linear-gradient(120deg,var(--violet),var(--magenta));color:#fff"><svg class="ic sm"><use href="#i-spark"/></svg>'+mt("exploreDemo")+'</button></div>';
document.body.appendChild(gd);
g("guideX").onclick=function(){if(g("guideNever").checked)sv("ns_guide","0");closeGuide();};
g("guideLive").onclick=function(){if(g("guideNever").checked)sv("ns_guide","0");closeGuide();setMode("live");};
g("guideDemo").onclick=function(){if(g("guideNever").checked)sv("ns_guide","0");closeGuide();setMode("demo");};
}
document.addEventListener("click",function(e){
var b=e.target.closest("[data-mact]");if(!b)return;
var a=b.getAttribute("data-mact");
if(a==="demo")setMode("demo");
else if(a==="help"){var el=g("about");if(el)el.scrollIntoView({behavior:"smooth"});}
else if(a==="copycmd"){window.copyText(cmds());window.toast(mt("copiedCmd"));}
else if(a==="retry"){window.poll(true);}
});
document.addEventListener("keydown",function(e){
if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="m"){e.preventDefault();setMode(window.S.mode==="live"?"demo":"live");}
if(e.key==="Escape"&&g("guide").classList.contains("show"))closeGuide();
});
var od=window.download;
window.download=function(name,mime,data){
if(window.S.mode==="demo"){name="DEMO_"+name;window.toast(mt("exportedDemo"),{warn:true});}
od(name,mime,data);
};
var op=window.palActions;
window.palActions=function(){var a=op();a.push({label:mt("guide"),icon:"info",run:openGuide});a.push({label:"LIVE / DEMO (Ctrl+M)",icon:"spark",run:function(){setMode(window.S.mode==="live"?"demo":"live");}});return a;};
var or=window.renderAll;
window.renderAll=function(){or();post();};
var os=window.renderStatus;
window.renderStatus=function(){os();post();};
}
build();
var saved=ls("ns_mode",null);
if(saved==="demo"||saved==="live"){setMode(saved,true);}
else{
fetch("/api/data").then(function(r){return r.json();}).then(function(d){
setMode(d&&d.leaks&&d.leaks.length?"live":"demo",true);
if(ls("ns_guide","1")!=="0")openGuide();
}).catch(function(){
setMode("demo",true);
if(ls("ns_guide","1")!=="0")openGuide();
});
}
})();
