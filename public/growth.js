(function(){
"use strict";
if(window.__nsGrowth)return;
window.__nsGrowth=true;
var D=String.fromCharCode(36);
function g(id){return document.getElementById(id);}
function ls(k,f){try{var v=localStorage.getItem(k);return v?JSON.parse(v):f;}catch(e){return f;}}
function sv(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
var GD={
id:{navVault:"Vault",vaultTitle:"Vault dan Loyalitas",vaultDesc:"Aset jangka panjang alat ini: ledger operasi, arsip hash-chain, watchlist, dan memo investasi. Semua tersimpan lokal di perangkat operator.",ledger:"Ledger operasi",days:"Hari operasi",streak:"Streak",sessions:"Sesi",impact:"Dampak kumulatif",wallets:"Wallet unik terpantau",tier:"Tingkat operator",score:"Skor",next:"Berikutnya",vault:"Arsip snapshot",vaultHint:"Setiap snapshot di-hash dan dirantai ke snapshot sebelumnya sehingga riwayat data dapat diaudit.",archive:"Arsipkan",verify:"Verifikasi rantai",vexport:"Ekspor vault",watch:"Watchlist",watchPh:"wallet atau mint prefix",add:"Tambah",rules:"Aturan alert",rUsd:"leak >= USD",rZ:"z >=",rBlack:"alert blacklist",rsave:"Simpan aturan",alerts:"Pusat alert",clear:"Bersihkan",digest:"Digest 24 jam",dcopy:"Copy digest",pitch:"Memo investasi",pmd:"Unduh memo",pcopy:"Copy memo",road:"Struktur dan roadmap",onboard:"Aktivasi operator",t1:"Tambah watch",t2:"Buat arsip",t3:"Ekspor memo",t4:"Simpan view",chainOk:"Rantai terverifikasi",chainBad:"Rantai rusak",archived:"Arsip dibuat",pitched:"Memo diekspor",ruleSaved:"Aturan disimpan",watchAdded:"Watch ditambahkan",alertCleared:"Alert dibersihkan",shipped:"Rilis",now:"Berikutnya",later:"Nanti"},
en:{navVault:"Vault",vaultTitle:"Vault and Loyalty",vaultDesc:"The long-term assets of this tool: operating ledger, hash-chained archive, watchlist, and investment memo. Everything is stored locally on the operator device.",ledger:"Operating ledger",days:"Operating days",streak:"Streak",sessions:"Sessions",impact:"Cumulative impact",wallets:"Distinct wallets seen",tier:"Operator tier",score:"Score",next:"Next",vault:"Snapshot archive",vaultHint:"Each snapshot is hashed and chained to the previous one so the data history stays auditable.",archive:"Archive",verify:"Verify chain",vexport:"Export vault",watch:"Watchlist",watchPh:"wallet or mint prefix",add:"Add",rules:"Alert rules",rUsd:"leak >= USD",rZ:"z >=",rBlack:"blacklist alerts",rsave:"Save rules",alerts:"Alert center",clear:"Clear",digest:"24h digest",dcopy:"Copy digest",pitch:"Investment memo",pmd:"Download memo",pcopy:"Copy memo",road:"Structure and roadmap",onboard:"Operator activation",t1:"Add a watch",t2:"Create archive",t3:"Export memo",t4:"Save a view",chainOk:"Chain verified",chainBad:"Chain broken",archived:"Archive created",pitched:"Memo exported",ruleSaved:"Rules saved",watchAdded:"Watch added",alertCleared:"Alerts cleared",shipped:"Shipped",now:"Next",later:"Later"}
};
function gt(k){var d=GD[window.S.lang]||GD.en;return d[k]||GD.en[k]||k;}
var L=ls("ns_ledger",{first:Date.now(),days:[],sessions:0,impact:0,archives:0,pitch:0,wallets:[],alerts:0});
var V=ls("ns_vault",[]);
var W=ls("ns_watch",[]);
var A=ls("ns_alerts",[]);
var RULE=ls("ns_rules",{usd:0.05,z:3,black:true});
var unread=ls("ns_unread",0);
var today=new Date().toISOString().slice(0,10);
if(L.days.indexOf(today)<0){L.days.push(today);if(L.days.length>400)L.days.shift();L.sessions++;sv("ns_ledger",L);}
function streak(){var s=0;var d=new Date();for(;;){var k=d.toISOString().slice(0,10);if(L.days.indexOf(k)>=0){s++;d.setDate(d.getDate()-1);}else break;}return s;}
function tier(){
var sc=streak()*2+V.length*3+W.length+Math.floor(A.length/5)+L.pitch*2;
var tiers=[[0,"Observer"],[10,"Analyst"],[30,"Guardian"],[70,"Architect"]];
var cur=tiers[0],next=null;
for(var i=0;i<tiers.length;i++){if(sc>=tiers[i][0])cur=tiers[i];}
for(var j=0;j<tiers.length;j++){if(sc<tiers[j][0]){next=tiers[j];break;}}
return {sc:sc,cur:cur,next:next};
}
function fnv(s){var h=0x811c9dc5;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0;}return ("00000000"+h.toString(16)).slice(-8);}
function hashOf(s){
if(window.crypto&&window.crypto.subtle&&window.crypto.subtle.digest){
return window.crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)).then(function(b){return Array.from(new Uint8Array(b)).map(function(x){return ("0"+x.toString(16)).slice(-2);}).join("");});
}
return Promise.resolve("fnv:"+fnv(s));
}
function payloadOf(p){return {ts:p.ts,n:p.n,usd:p.usd,sol:p.sol,src:p.src,policy:p.policy,z:p.z,rows:p.rows};}
function archive(){
var S=window.S,st=S.st||{n:0,u:0,s:0};
var prev=V.length?V[V.length-1].hash:"genesis";
var p={ts:new Date().toISOString(),n:st.n,usd:Math.round(st.u*1e4)/1e4,sol:Math.round(st.s*1e6)/1e6,src:S.src.data,policy:S.mult,z:S.z,rows:S.filtered.slice(0,40).map(function(l){return [l.signature,l.leakedUSD,Math.round((l.z||0)*100)/100];})};
hashOf(JSON.stringify(p)+prev).then(function(h){
p.hash=h;p.prev=prev;p.alg=h.indexOf("fnv:")===0?"fnv":"sha256";
V.push(p);if(V.length>60)V.shift();
sv("ns_vault",V);L.archives=V.length;sv("ns_ledger",L);
window.toast(gt("archived")+" "+h.slice(0,8));window.beep(1100,0.08,0.025);render();
});
}
function verify(){
var prev="genesis",chain=Promise.resolve(true);
V.forEach(function(p){
chain=chain.then(function(ok){
if(!ok)return false;
return hashOf(JSON.stringify(payloadOf(p))+prev).then(function(h){prev=p.hash;return h===p.hash;});
});
});
chain.then(function(ok){window.toast(ok?gt("chainOk"):gt("chainBad"),{warn:!ok});window.beep(ok?1200:400,0.12,0.03);render();});
}
function checkNew(rows){
var hits=[];
rows.forEach(function(l){
var why=[];
if(RULE.usd>0&&(l.leakedUSD||0)>=RULE.usd)why.push("leak>= "+D+RULE.usd);
if(RULE.z>0&&(l.z||0)>=RULE.z)why.push("z>= "+RULE.z);
if(RULE.black&&l.isBlacklisted)why.push("blacklist");
var watched=W.some(function(w){return w&&((l.user||"").indexOf(w)===0||(l.signature||"").indexOf(w)===0);});
if(watched)why.push("watch");
if(why.length)hits.push({ts:l.timestamp,sig:l.signature,user:l.user,usd:l.leakedUSD,why:why.join(", ")});
});
if(hits.length){
A=hits.concat(A).slice(0,100);sv("ns_alerts",A);
unread+=hits.length;sv("ns_unread",unread);
L.alerts=A.length;sv("ns_ledger",L);
window.alertSnd();window.toast(hits.length+" watch alerts",{warn:true});
}
}
var lastTop=null;
function tick(){
var S=window.S;
var top=S.leaks[0]?S.leaks[0].signature:null;
if(top&&top!==lastTop){
var idx=0;
if(lastTop){for(var i=0;i<S.leaks.length;i++){if(S.leaks[i].signature===lastTop){idx=i;break;}if(i>300){idx=300;break;}}}
var rows=lastTop?S.leaks.slice(0,idx):[];
if(rows.length&&S.src.data==="live"){
var add=0;rows.forEach(function(l){add+=l.leakedUSD||0;});
L.impact=Math.round((L.impact+add)*1e4)/1e4;
rows.forEach(function(l){if(L.wallets.indexOf(l.user)<0&&L.wallets.length<3000)L.wallets.push(l.user);});
sv("ns_ledger",L);
checkNew(rows);
}
lastTop=top;
}
render();
}
function digestText(){
var S=window.S,cut=Date.now()-864e5;
var rows=S.leaks.filter(function(l){return new Date(l.timestamp).getTime()>=cut;});
var u=0;rows.forEach(function(l){u+=l.leakedUSD||0;});
var wm={};rows.forEach(function(l){wm[l.user]=(wm[l.user]||0)+(l.leakedUSD||0);});
var top=Object.keys(wm).sort(function(a,b){return wm[b]-wm[a];})[0]||"-";
return "Noctra digest 24h: "+rows.length+" tx, "+D+u.toFixed(2)+" waste, top "+String(top).slice(0,8)+", streak "+streak()+"d, tier "+tier().cur[1]+", archive "+V.length;
}
function pitchText(){
var S=window.S,st=S.st||{n:0,u:0};
var tr=tier();
var sav=Math.max(0,st.u+st.n*0.00001161*73*(1-S.mult));
var an=S.filtered.filter(function(l){return (l.z||0)>=S.z;}).length;
return ["# Noctra Shield - investment memo","",
"## Proof (current dataset)",
"- leaked TX: "+st.n,
"- fee waste USD: "+D+st.u.toFixed(2),
"- recoverable USD: "+D+sav.toFixed(2),
"- anomalies z>="+S.z+": "+an,"",
"## Compounding assets",
"- operating days: "+L.days.length,
"- current streak: "+streak(),
"- hash-chained snapshots: "+V.length,
"- cumulative observed waste USD: "+D+L.impact.toFixed(2),
"- distinct wallets observed: "+L.wallets.length,
"- watch alerts served: "+A.length,
"- operator tier: "+tr.cur[1]+" (score "+tr.sc+")","",
"## Method",
"leak = max(0, priority paid - network avg); z = (x - mean) / sd; snapshots hash-chained with sha256 (fnv fallback on insecure origins).","",
"## Structure",
"shipped: terminal v10 + vault v11; next: server-side archival and public verification endpoint; later: multi-operator federation and wallet integrations.","",
"## Ask",
"Grant or revenue-share to fund server-side archival, public verification, and wallet integrations. Equity-free, open source, operator-local data."].join("\n");
}
var HTML=
'<div class="stitle"><span data-i18n="navVault">Vault</span><span class="hint"><span class="src live" id="gvTierChip">-</span></span></div>'+
'<p class="desc" id="gvDesc"></p>'+
'<div class="grid g3">'+
'<div class="card reveal"><div class="lab2"><svg class="ic sm v-green"><use href="#i-coins"/></svg><span id="gvLedgerT"></span></div><div id="gvLedger" class="list" style="max-height:200px;margin-top:10px"></div></div>'+
'<div class="card reveal"><div class="lab2"><svg class="ic sm v-magenta"><use href="#i-spark"/></svg><span id="gvTierT"></span></div><div id="gvTier" style="margin-top:10px"></div><div class="lab2" style="margin-top:14px"><span id="gvOnboardT"></span></div><div id="gvOnboard" class="list" style="max-height:150px;margin-top:8px"></div></div>'+
'<div class="card reveal"><div class="lab2"><svg class="ic sm v-blue"><use href="#i-shield"/></svg><span id="gvVaultT"></span></div><p class="sub" id="gvVaultHint" style="margin:6px 0 10px"></p><div style="display:flex;gap:6px;flex-wrap:wrap"><button data-act="archive"><svg class="ic sm"><use href="#i-plus"/></svg><span id="gvArchiveT"></span></button><button data-act="verify"><svg class="ic sm"><use href="#i-check"/></svg><span id="gvVerifyT"></span></button><button data-act="vexport"><svg class="ic sm"><use href="#i-down"/></svg><span id="gvVexportT"></span></button></div><div id="gvVault" class="list" style="max-height:170px;margin-top:10px"></div></div>'+
'<div class="card reveal"><div class="lab2"><svg class="ic sm v-amber"><use href="#i-alert"/></svg><span id="gvWatchT"></span></div><div style="display:flex;gap:6px;margin:8px 0"><input id="wIn" style="flex:1;min-width:0"><button data-act="watchAdd"><svg class="ic sm"><use href="#i-plus"/></svg><span id="gvAddT"></span></button></div><div id="gvWatch" class="views"></div><div class="lab2" style="margin-top:12px"><span id="gvRulesT"></span></div><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;align-items:center"><input id="rUsd" type="number" step="0.01" style="width:80px"><input id="rZ" type="number" step="0.5" style="width:70px"><label class="mono" style="display:inline-flex;gap:6px;align-items:center;font-size:11px"><input id="rBlack" type="checkbox" style="min-height:0;width:15px;height:15px;padding:0;box-shadow:none"><span id="gvBlackT"></span></label><button data-act="ruleSave"><svg class="ic sm"><use href="#i-check"/></svg><span id="gvRsaveT"></span></button></div></div>'+
'<div class="card reveal"><div class="lab2"><svg class="ic sm v-red"><use href="#i-zap"/></svg><span id="gvAlertsT"></span></div><div style="display:flex;gap:6px;margin:8px 0"><button data-act="alertClear"><svg class="ic sm"><use href="#i-trash"/></svg><span id="gvClearT"></span></button></div><div id="gvAlerts" class="list" style="max-height:200px"></div></div>'+
'<div class="card reveal"><div class="lab2"><svg class="ic sm v-teal" style="color:var(--teal)"><use href="#i-clock"/></svg><span id="gvDigestT"></span></div><div id="gvDigest" class="fm" style="white-space:normal;margin-top:10px"></div><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px"><button data-act="dcopy"><svg class="ic sm"><use href="#i-copy"/></svg><span id="gvDcopyT"></span></button><button data-act="pmd"><svg class="ic sm"><use href="#i-down"/></svg><span id="gvPmdT"></span></button><button data-act="pcopy"><svg class="ic sm"><use href="#i-copy"/></svg><span id="gvPcopyT"></span></button></div><div class="lab2" style="margin-top:14px"><span id="gvRoadT"></span></div><div id="gvRoad" class="list" style="max-height:150px;margin-top:8px"></div></div>'+
'</div>';
function build(){
if(window.I18N){window.I18N.id.navVault=GD.id.navVault;window.I18N.en.navVault=GD.en.navVault;}
var st=document.createElement("style");
st.textContent=".gvbar{height:8px;border-radius:6px;background:var(--surface2);overflow:hidden;margin-top:8px}.gvbar i{display:block;height:100%;background:linear-gradient(90deg,var(--teal),var(--magenta))}";
document.head.appendChild(st);
var nav=g("secnav");
if(nav&&!g("navVault")){var a=document.createElement("a");a.id="navVault";a.href="#vault";a.innerHTML='<svg class="ic sm"><use href="#i-shield"/></svg><span data-i18n="navVault">Vault</span>';nav.appendChild(a);}
var hd=document.querySelector("header");
if(hd&&!g("bellBtn")){
var b=document.createElement("button");b.className="hbtn";b.id="bellBtn";b.title="Alerts";
b.innerHTML='<svg class="ic"><use href="#i-alert"/></svg><span class="lbl" id="bellN">0</span>';
hd.appendChild(b);
b.onclick=function(){unread=0;sv("ns_unread",0);var el=g("vault");if(el)el.scrollIntoView({behavior:"smooth"});render();};
}
var main=document.querySelector("main");
if(main&&!g("vault")){var sec=document.createElement("section");sec.id="vault";sec.innerHTML=HTML;main.appendChild(sec);
sec.addEventListener("click",function(e){
var btn=e.target.closest("[data-act]");if(!btn)return;
var act=btn.getAttribute("data-act");
if(act==="archive")archive();
else if(act==="verify")verify();
else if(act==="vexport"){window.download("noctra_vault_"+Date.now()+".json","application/json",JSON.stringify({chain:V,ledger:L},null,2));window.toast(gt("vexport"));}
else if(act==="watchAdd"){var v=(g("wIn").value||"").trim();if(v&&W.indexOf(v)<0){W.push(v);sv("ns_watch",W);g("wIn").value="";window.toast(gt("watchAdded"));window.beep(980,0.06,0.02);render();}}
else if(act==="ruleSave"){RULE.usd=parseFloat(g("rUsd").value)||0;RULE.z=parseFloat(g("rZ").value)||0;RULE.black=g("rBlack").checked;sv("ns_rules",RULE);window.toast(gt("ruleSaved"));}
else if(act==="alertClear"){A=[];sv("ns_alerts",A);unread=0;sv("ns_unread",0);L.alerts=0;sv("ns_ledger",L);window.toast(gt("alertCleared"));render();}
else if(act==="dcopy")window.copyText(digestText());
else if(act==="pcopy")window.copyText(pitchText());
else if(act==="pmd"){window.download("noctra_memo_"+Date.now()+".md","text/markdown",pitchText());L.pitch++;sv("ns_ledger",L);window.toast(gt("pitched"));render();}
});
sec.addEventListener("click",function(e){
var d=e.target.closest("[data-wdel]");if(!d)return;
var w=d.getAttribute("data-wdel");
W=W.filter(function(x){return x!==w;});sv("ns_watch",W);render();
});
}
if(window.applyI18n)window.applyI18n();
var ru=g("rUsd");if(ru)ru.value=RULE.usd;
var rz=g("rZ");if(rz)rz.value=RULE.z;
var rb=g("rBlack");if(rb)rb.checked=!!RULE.black;
if(window.io){try{document.querySelectorAll("#vault .reveal").forEach(function(el){window.io.observe(el);});}catch(e){}}
render();
}
function setT(id,k){var e=g(id);if(e)e.textContent=gt(k);}
function render(){
var S=window.S,tr=tier();
setT("gvDesc","vaultDesc");setT("gvLedgerT","ledger");setT("gvTierT","tier");setT("gvOnboardT","onboard");
setT("gvVaultT","vault");setT("gvVaultHint","vaultHint");setT("gvArchiveT","archive");setT("gvVerifyT","verify");setT("gvVexportT","vexport");
setT("gvWatchT","watch");setT("gvAddT","add");setT("gvRulesT","rules");setT("gvBlackT","rBlack");setT("gvRsaveT","rsave");
setT("gvAlertsT","alerts");setT("gvClearT","clear");setT("gvDigestT","digest");setT("gvDcopyT","dcopy");setT("gvPmdT","pmd");setT("gvPcopyT","pcopy");setT("gvRoadT","road");
var wi=g("wIn");if(wi)wi.placeholder=gt("watchPh");
var chip=g("gvTierChip");if(chip){chip.className="src live";chip.textContent=tr.cur[1]+" "+tr.sc;}
var bn=g("bellN");if(bn)bn.textContent=String(unread);
var bb=g("bellBtn");if(bb)bb.setAttribute("aria-pressed",unread>0?"true":"false");
var led=g("gvLedger");
if(led)led.innerHTML=[
[gt("days"),L.days.length],[gt("streak"),streak()+"d"],[gt("sessions"),L.sessions],
[gt("impact"),D+L.impact.toFixed(2)],[gt("wallets"),L.wallets.length],[gt("alerts"),A.length]
].map(function(r){return '<div class="li" style="cursor:default"><div><div class="meta">'+r[0]+'</div><div class="t">'+r[1]+'</div></div></div>';}).join("");
var ti=g("gvTier");
if(ti){
var pct=tr.next?Math.max(4,Math.min(100,Math.round((tr.sc-tr.cur[0])/(tr.next[0]-tr.cur[0])*100))):100;
ti.innerHTML='<div class="val v-magenta" style="font-size:22px">'+tr.cur[1]+'</div><div class="sub">'+gt("score")+" "+tr.sc+(tr.next?" / "+gt("next")+" "+tr.next[1]+" "+tr.next[0]:"")+'</div><div class="gvbar"><i style="width:'+pct+'%"></i></div>';
}
var ob=g("gvOnboard");
if(ob)ob.innerHTML=[[gt("t1"),W.length>0],[gt("t2"),V.length>0],[gt("t3"),L.pitch>0],[gt("t4"),S.views.length>0]].map(function(r){
return '<div class="li" style="cursor:default"><svg class="ic sm '+(r[1]?"v-green":"v-amber")+'"><use href="#i-'+(r[1]?"check":"clock")+'"/></svg><div class="t">'+r[0]+'</div><span class="right badge '+(r[1]?"b-ok":"b-mev")+'">'+(r[1]?"OK":"...")+'</span></div>';
}).join("");
var vv=g("gvVault");
if(vv)vv.innerHTML=V.slice(-8).reverse().map(function(p){
return '<div class="li" style="cursor:default"><svg class="ic sm v-blue"><use href="#i-shield"/></svg><div><div class="t">'+p.hash.slice(0,10)+'</div><div class="meta">'+new Date(p.ts).toLocaleString()+' / '+p.n+' tx / '+p.alg+'</div></div><span class="right badge b-ok">'+D+p.usd.toFixed(2)+'</span></div>';
}).join("")||'<div class="empty">'+gt("vaultHint")+'</div>';
var wa=g("gvWatch");
if(wa)wa.innerHTML=W.map(function(w){return '<span class="chip"><span>'+String(w).slice(0,10)+'</span><span class="del" data-wdel="'+w+'"><svg class="ic sm"><use href="#i-x"/></svg></span></span>';}).join("")||'<span class="sub">'+gt("watchPh")+'</span>';
var al=g("gvAlerts");
if(al)al.innerHTML=A.slice(0,12).map(function(a){
return '<div class="li" style="cursor:default"><svg class="ic sm v-red"><use href="#i-zap"/></svg><div><div class="t">'+String(a.user).slice(0,8)+' '+D+Number(a.usd||0).toFixed(4)+'</div><div class="meta">'+a.why+'</div></div><span class="right mono" style="font-size:10px">'+new Date(a.ts).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})+'</span></div>';
}).join("")||'<div class="empty">-</div>';
var dg=g("gvDigest");if(dg)dg.textContent=digestText();
var rd=g("gvRoad");
if(rd)rd.innerHTML=[
[gt("shipped"),"v10 terminal: live feed, heat, anomaly, palette, exports"],
[gt("shipped"),"v11 vault: ledger, hash-chain archive, watch rules, memo"],
[gt("now"),"server-side archival + public verification endpoint"],
[gt("now"),"wallet push alerts (Telegram / webhook)"],
[gt("later"),"multi-operator federation + shared blacklist"],
[gt("later"),"hosted tier with revenue-share for operators"]
].map(function(r){return '<div class="li" style="cursor:default"><span class="badge '+(r[0]===gt("shipped")?"b-ok":r[0]===gt("now")?"b-mev":"b-tag")+'">'+r[0]+'</span><div class="t" style="font-family:var(--sans);font-size:12px">'+r[1]+'</div></div>';}).join("");
}
var origRender=window.renderAll;
window.renderAll=function(){origRender();try{tick();}catch(e){console.error(e);}};
build();
})();
