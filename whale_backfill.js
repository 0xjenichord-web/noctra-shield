"use strict";
var https = require("https");
var fs = require("fs");
function env(k){try{var m=fs.readFileSync(".env","utf8").match(new RegExp("^"+k+"=(.*)$","m"));return m?m[1].trim():"";}catch(e){return "";}}
var KEY=env("HELIUS_API_KEY");
var WALLETS=(env("SMART_WALLETS")||"").split(",").map(function(s){return s.trim();}).filter(Boolean);
var RPC=KEY?("https://mainnet.helius-rpc.com/?api-key="+KEY):"https://api.mainnet-beta.solana.com";
var DEX={"5Q544fKrFoe6tsEbD7S8EmxGTJYAKtTVhAW5Q5pge4j1":1,"JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4":1,"6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P":1,"CAMMCzo5YL8w4VFF8KVHrK22GGUsp5VTaW7grrKgrWqK":1,"whirLbMiicVdio4qvUfM5KAg6Ct8VwpYzGff3uctyCc":1,"LBUZKhRxPF3XUpBCjp4YzTKgLccjZhTSDM9YuVaPwxo":1};
function rpc(method,params){
  return new Promise(function(res,rej){
    var body=JSON.stringify({jsonrpc:"2.0",id:1,method:method,params:params});
    var u=new URL(RPC);
    var req=https.request({hostname:u.hostname,path:u.pathname+u.search,method:"POST",headers:{"Content-Type":"application/json","Content-Length":Buffer.byteLength(body)}},function(r){
      var d="";r.on("data",function(c){d+=c;});r.on("end",function(){try{var j=JSON.parse(d);if(j.error)return rej(new Error(j.error.message));res(j.result);}catch(e){rej(e);}});
    });
    req.on("error",rej);req.write(body);req.end();
  });
}
function txFor(sig){return rpc("getTransaction",[sig,{encoding:"jsonParsed",maxSupportedTransactionVersion:0}]).catch(function(){return null;});}
async function analyze(wallet){
  var sigs=await rpc("getSignaturesForAddress",[wallet,{limit:25}]).catch(function(){return [];});
  var trades=0,wins=0,losses=0,net=0;
  for(var i=0;i<sigs.length;i++){
    var tx=await txFor(sigs[i].signature);
    if(!tx||!tx.transaction||!tx.meta)continue;
    var keys=tx.transaction.message.accountKeys||[];
    var idx=-1;for(var k=0;k<keys.length;k++){if(keys[k].pubkey===wallet){idx=k;break;}}
    if(idx<0)continue;
    var isSwap=keys.some(function(a){return DEX[a.pubkey];});
    if(!isSwap)continue;
    trades++;
    var delta=((tx.meta.postBalances[idx]||0)-(tx.meta.preBalances[idx]||0))/1e9;
    net+=delta;
    if(delta>0)wins++;else if(delta<0)losses++;
  }
  return {addr:wallet,totalPnL:Math.round(net*1e4)/1e4,winCount:wins,lossCount:losses,trades:trades};
}
(async function(){
  console.log("Backfill whale untuk "+WALLETS.length+" wallet via "+(KEY?"Helius":"public RPC")+"...");
  var out={};var any=false;
  for(var i=0;i<WALLETS.length;i++){
    try{
      var r=await analyze(WALLETS[i]);
      console.log("  "+r.addr.slice(0,8)+" -> trades="+r.trades+" net="+r.totalPnL+" SOL");
      if(r.trades>0){out[r.addr]=r;any=true;}
    }catch(e){console.log("  skip "+WALLETS[i].slice(0,8)+": "+e.message);}
  }
  if(any){fs.writeFileSync("whale_pnl.json",JSON.stringify(out,null,2));console.log("✅ whale_pnl.json ditulis ("+Object.keys(out).length+" wallet).");}
  else{console.log("⚠️ Tidak ada swap ditemukan. Panel akan tetap kosong (jujur). Tambah wallet trader aktif ke SMART_WALLETS.");}
  process.exit(0);
})();
