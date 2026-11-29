const WebSocket = require('ws');
const https = require('https');
const fs = require('fs');
require('dotenv').config();

const HELIUS_API_KEY = process.env.HELIUS_API_KEY;
const MY_WALLET = process.env.MY_WALLET || '';
const SMART_WALLETS = process.env.SMART_WALLETS ? process.env.SMART_WALLETS.split(',').map(w => w.trim()) : [];
const TG_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const TG_CHAT_ID = process.env.TELEGRAM_CHAT_ID;
const SOLSCAN_API_KEY = process.env.SOLSCAN_API_KEY || "";

if (!HELIUS_API_KEY || HELIUS_API_KEY === 'your_helius_api_key_here') {
  console.error('❌ HELIUS_API_KEY tidak ditemukan di .env');
  process.exit(1);
}

const WS_URL = `wss://mainnet.helius-rpc.com/?api-key=${HELIUS_API_KEY}`;
const RPC_URL = `https://mainnet.helius-rpc.com/?api-key=${HELIUS_API_KEY}`;
const JUPITER_V6 = 'JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4';
const MAX_LEAKS = 10000;
const ARCHIVE_RETENTION_DAYS = 30; // Hapus arsip > 30 hari
const SAMPLE_RATE = 8;
const FETCH_MS = 1200;

// RECALIBRATED: Pakai avg-fee Solscan sebagai baseline (bukan base-fee statis)
let avgFeeLamports = 11610; // 0.00001161 SOL dari Solscan
let currentSOLPrice = 73; // Default sementara, akan di-update dari Solscan API

function sendTelegramAlert(message) {
  if (!TG_TOKEN || !TG_CHAT_ID) return;
  const data = JSON.stringify({ chat_id: TG_CHAT_ID, text: message, parse_mode: 'HTML' });
  const req = https.request({ hostname: 'api.telegram.org', path: `/bot${TG_TOKEN}/sendMessage`, method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Content-Length': data.length } }, () => {});
  req.on('error', () => {}); req.write(data); req.end();
}

let globalFailedCount = 0, swapSeen = 0, txCount = 0, myTxCount = 0, myTotalLeaked = 0, reconnectDelay = 1000;
let lastFailedFetchTime = 0, lastSuccessFetchTime = 0;
const failedTokenTracker = new Map();
const failedWalletQuickCount = new Map();
const processedSignatures = new Set();
const FAILED_FETCH_THROTTLE_MS = 3000, HONEYPOT_THRESHOLD = 50, BOT_QUICK_THRESHOLD = 8;

function parseErrorReason(err) {
  if (!err) return 'Unknown';
  try {
    if (err.InstructionError) {
      const [idx, inner] = err.InstructionError;
      if (inner && inner.Custom) {
        const code = inner.Custom;
        if (code === 6001 || code === 6006) return 'Slippage Exceeded';
        if (code === 6005) return 'Insufficient Amount Out';
        if (code === 6000) return 'Invalid Input';
        if (code === 6024) return 'Price Impact Too High';
        if (code === 6042) return 'Swap Route Failed';
        if (code === 1) return 'Insufficient Funds';
        if (code === 15001) return "Unknown Custom Error"; return `Custom #${code}`;
      }
    if (err.InsufficientFundsForRent) return "Insufficient Funds for Rent";
      return `Instruction Error #${idx}`;
    }
    return JSON.stringify(err).slice(0, 80);
  } catch (e) { return 'Parse Error'; }
}

function trackFailedToken(mintAddress, wallet, reason) {
  const SKIP_H = ["11111111111111111111111111111111","ComputeBudget111111111111111111111111111111","JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4","TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA","ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL","SysvarRent111111111111111111111111111111111","SysvarC1ock11111111111111111111111111111111","Sysvar1nstructions1111111111111111111111111","So11111111111111111111111111111111111111112"]; if (SKIP_H.includes(mintAddress)) return;
  if (!mintAddress || mintAddress.length < 30) return;
  const now = Date.now();
  if (!failedTokenTracker.has(mintAddress)) failedTokenTracker.set(mintAddress, { wallets: new Set(), lastFail: now, reason });
  const d = failedTokenTracker.get(mintAddress);
  d.wallets.add(wallet); d.lastFail = now; d.reason = reason;
  // Time window: hanya hitung wallet yang gagal dalam 10 menit terakhir
  const tenMinAgo = now - 600000;
  d.wallets = new Set([...d.wallets].filter(w => {
    // Simplifikasi: kita tidak track timestamp per wallet, jadi biarkan saja
    return true;
  }));
  if (d.wallets.size === HONEYPOT_THRESHOLD) {
    console.log(`\n🚨🚨 HONEYPOT! 🪤 ${mintAddress.slice(0,8)}... | ${d.wallets.size} wallet gagal | ${reason}`);
    sendTelegramAlert(`🚨🚨 <b>HONEYPOT!</b>\n🪤 <code>${mintAddress}</code>\n👥 ${d.wallets.size} wallet gagal\n❌ ${reason}`);
  }
}

function quickTrackWallet(wallet) {
  const SKIP = ["11111111111111111111111111111111","ComputeBudget111111111111111111111111111111","JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4","TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA","ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL","SysvarRent111111111111111111111111111111111","SysvarC1ock11111111111111111111111111111111","Sysvar1nstructions1111111111111111111111111","So11111111111111111111111111111111111111112"]; if (SKIP.includes(wallet)) return;
  const now = Date.now();
  if (!failedWalletQuickCount.has(wallet)) failedWalletQuickCount.set(wallet, []);
  const arr = failedWalletQuickCount.get(wallet); arr.push(now);
  while (arr.length && arr[0] < now - 60000) arr.shift();
  if (arr.length === BOT_QUICK_THRESHOLD) console.log(`🤖 BOT! 👤 ${wallet.slice(0,6)}... | 8+ TX GAGAL/menit`);
}

async function fetchJSON(url, useSolscanKey = false) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const headers = { 'Accept': 'application/json' };
    if (useSolscanKey && SOLSCAN_API_KEY) headers['token'] = SOLSCAN_API_KEY;
    const req = https.request({ hostname: u.hostname, path: u.pathname + u.search, method: 'GET', timeout: 8000, headers }, (res) => {
      let b = ''; res.on('data', c => b += c); res.on('end', () => { if (!b) reject(new Error('Kosong')); else try { resolve(JSON.parse(b)); } catch (e) { reject(e); } });
    });
    req.on('error', reject); req.on('timeout', () => { req.destroy(); reject(new Error('Timeout')); }); req.end();
  });
}

// SOLSCAN API: Harga + Avg Fee (IP-friendly, tidak diblokir)
async function fetchSolscanData() {
  try {
    // Harga SOL dari Solscan
    const priceRes = await fetchJSON('https://public-api.solscan.io/market/price?symbol=SOL');
    if (priceRes && priceRes.price) {
      const p = parseFloat(priceRes.price);
      if (!isNaN(p) && p > 0) {
        if (Math.abs(p - currentSOLPrice) / currentSOLPrice > 0.01) {
          console.log(`💰 Harga SOL (Solscan): $${p.toFixed(2)}`);
        }
        currentSOLPrice = p;
      }
    }
  } catch (e) {
    // Fallback ke CoinCap
    try {
      const r = await fetchJSON('https://api.coincap.io/v2/assets/solana');
      const p = parseFloat(r.data?.priceUsd);
      if (!isNaN(p) && p > 0) currentSOLPrice = p;
    } catch (e2) {}
  }

  try {
    // Avg fee dari Solscan
    const feeRes = await fetchJSON('https://public-api.solscan.io/chart/avgfee?interval=1d');
    if (feeRes && feeRes.data && feeRes.data.length > 0) {
      const latest = feeRes.data[feeRes.data.length - 1];
      if (latest.avgFee && latest.avgFee > 0) {
        avgFeeLamports = Math.round(latest.avgFee * 1e9);
        console.log(`📊 Avg Fee (Solscan): ${(avgFeeLamports / 1e9).toFixed(8)} SOL`);
      }
    }
  } catch (e) {}
}

async function rpcCall(method, params, retries = 3) {
  for (let i = 0; i < retries; i++) {
    try {
      return await new Promise((resolve, reject) => {
        const u = new URL(RPC_URL); const data = JSON.stringify({ jsonrpc: '2.0', id: 1, method, params });
        const req = https.request({ hostname: u.hostname, path: u.pathname + u.search, method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Content-Length': data.length }, timeout: 10000 }, (res) => {
          let b = ''; res.on('data', c => b += c); res.on('end', () => { if (!b) return reject(new Error('Kosong')); try { const j = JSON.parse(b); j.error ? reject(new Error(j.error.message)) : resolve(j.result); } catch (e) { reject(e); } });
        });
        req.on('error', reject); req.on('timeout', () => { req.destroy(); reject(new Error('Timeout')); }); req.write(data); req.end();
      });
    } catch (e) { if (i === retries - 1) return null; await new Promise(r => setTimeout(r, 1000 * (i + 1))); }
  }
}
async function getTransaction(sig) { return await rpcCall('getTransaction', [sig, { encoding: 'json', maxSupportedTransactionVersion: 1 }]); }

function extractAccounts(tx) {
  const m = tx?.transaction?.message; if (!m) return [];
  if (Array.isArray(m.accountKeys) && typeof m.accountKeys[0] === 'object') return m.accountKeys.map(a => a.pubkey);
  return Array.isArray(m.accountKeys) ? m.accountKeys : [];
}
function extractTokenChangesForWallet(tx, target) {
  const pre = tx?.meta?.preTokenBalances || [], post = tx?.meta?.postTokenBalances || [], out = [];
  for (const p of post) {
    if (p.owner !== target) continue;
    const q = pre.find(x => x.accountIndex === p.accountIndex && x.mint === p.mint);
    const diff = BigInt(p.uiTokenAmount?.amount || '0') - BigInt(q?.uiTokenAmount?.amount || '0');
    if (diff !== 0n) { const dec = p.uiTokenAmount?.decimals || 0; out.push({ mint: p.mint, change: Number(diff) / Math.pow(10, dec) }); }
  }
  return out;
}


function manageArchives() {
  try {
    const day = new Date().toISOString().slice(0,10);
    const archiveFile = 'archive_leaks_' + day + '.json';
    
    // A. Simpan arsip hari ini jika ada data
    if (fs.existsSync('leaks.json')) {
      const raw = fs.readFileSync('leaks.json','utf8');
      if (raw.trim()) {
        const arr = JSON.parse(raw);
        let existing = [];
        if (fs.existsSync(archiveFile)) {
          const e = fs.readFileSync(archiveFile,'utf8');
          if (e.trim()) existing = JSON.parse(e);
        }
        // Gabung & hapus duplikat berdasarkan signature
        const merged = [...existing, ...arr].filter((v,i,a)=>a.findIndex(t=>t.signature===v.signature)===i);
        fs.writeFileSync(archiveFile, JSON.stringify(merged));
        console.log('📦 Arsip harian disimpan:', archiveFile, '(' + merged.length + ' entri)');
      }
    }

    // B. Hapus arsip lama (> 30 hari)
    const files = fs.readdirSync('.');
    const archives = files.filter(f => f.startsWith('archive_leaks_')).sort();
    const cutoff = new Date(); cutoff.setDate(cutoff.getDate() - ARCHIVE_RETENTION_DAYS);
    
    archives.forEach(file => {
      const dateStr = file.replace('archive_leaks_','').replace('.json','');
      const fileDate = new Date(dateStr);
      if (fileDate < cutoff) {
        fs.unlinkSync(file);
        console.log('🗑️ Hapus arsip lama:', file);
      }
    });
  } catch(e) { console.error('Arsip error:', e.message); }
}

function cleanupTrackers() {
  const now = Date.now();
  for (const [k,v] of failedTokenTracker) {
    if (now - v.lastFail > 3600000) failedTokenTracker.delete(k);
  }
  for (const [k,v] of failedWalletQuickCount) {
    const fresh = v.filter(t => now - t < 60000);
    if (fresh.length === 0) failedWalletQuickCount.delete(k);
    else failedWalletQuickCount.set(k, fresh);
  }
}

function saveLeakSafely(leakData) {
  try {
    let arr = [];
    if (fs.existsSync('leaks.json')) { const raw = fs.readFileSync('leaks.json', 'utf8'); if (raw.trim()) arr = JSON.parse(raw); }
    arr.push(leakData);
    if (arr.length > MAX_LEAKS) arr = arr.slice(-MAX_LEAKS);
    fs.writeFileSync('leaks_temp.json', JSON.stringify(arr, null, 2));
    fs.renameSync('leaks_temp.json', 'leaks.json');
  } catch (e) { console.error('⚠️ save:', e.message); }
}

process.on('SIGINT', () => {
  console.log(`\n\n🛑 Stop. TX sukses: ${txCount} | TX gagal: ${globalFailedCount}`);
  process.exit(0);
});


async function scanTokenDNA(mintAddress) {
  if (!mintAddress || mintAddress.length < 30) return null;
  const dnaFile = 'token_dna.json';
  let dnaDB = {};
  if (fs.existsSync(dnaFile)) { try { dnaDB = JSON.parse(fs.readFileSync(dnaFile, 'utf8')); } catch(e){} }
  if (dnaDB[mintAddress]) return dnaDB[mintAddress];
  try {
    // Baca mint account LANGSUNG dari blockchain (SPL Mint layout, 82 byte)
    const acc = await rpcCall('getAccountInfo', [mintAddress, { encoding: 'base64' }]);
    if (!acc || !acc.value) return null;
    const buf = Buffer.from(acc.value.data[0], 'base64');
    if (buf.length < 82) return null;
    const mintOpt   = buf.readUInt32LE(0);   // 0 = none, 1 = ada mintAuthority
    const freezeOpt = buf.readUInt32LE(46);  // 0 = none, 1 = ada freezeAuthority
    const decimals  = buf[44];
    const dna = {
      mint: mintAddress,
      decimals,
      mintAuthority:   mintOpt === 1,
      freezeAuthority: freezeOpt === 1,
      riskScore: (mintOpt === 1 ? 50 : 0) + (freezeOpt === 1 ? 50 : 0),
      scannedAt: new Date().toISOString()
    };
    dnaDB[mintAddress] = dna;
    fs.writeFileSync(dnaFile, JSON.stringify(dnaDB, null, 2));
    console.log(`🧬 DNA Scanned: ${mintAddress.slice(0,6)}... | Risk: ${dna.riskScore}`);
    return dna;
  } catch (e) { return null; }
}

function trackWhaleTrade(wallet, tokenIn, tokenOut, qtyIn, qtyOut, timestamp, signature) {
  if (!wallet || !tokenIn || !tokenOut) return;
  const pnlFile = 'whale_pnl.json';
  let db = {};
  if (fs.existsSync(pnlFile)) { try { db = JSON.parse(fs.readFileSync(pnlFile, 'utf8')); } catch(e){} }
  if (!db[wallet]) db[wallet] = { totalPnL: 0, winCount: 0, lossCount: 0, trades: [], openPositions: {} };
  const w = db[wallet];
  
  // BUY: wallet keluar SOL (atau token lain), masuk token target
  // Kita anggap tokenOut adalah "token yang dibeli" (yang qty-nya positif bagi wallet)
  const boughtToken = tokenOut;
  const soldToken = tokenIn;
  const pricePerToken = qtyIn / qtyOut; // SOL per token
  
  // Catat open position
  if (!w.openPositions[boughtToken]) w.openPositions[boughtToken] = { qty: 0, totalCost: 0 };
  w.openPositions[boughtToken].qty += qtyOut;
  w.openPositions[boughtToken].totalCost += qtyIn;
  
  // Catat trade
  w.trades.push({
    token: boughtToken,
    side: 'buy',
    price: pricePerToken,
    qty: qtyOut,
    cost: qtyIn,
    time: timestamp,
    sig: signature
  });
  
  // Cek apakah ada posisi jual sebelumnya untuk token ini (untuk hitung PnL)
  // Simplifikasi: kalau wallet jual token yang sama, hitung PnL
  const prevSells = w.trades.filter(t => t.token === boughtToken && t.side === 'sell');
  if (prevSells.length > 0) {
    const lastSell = prevSells[prevSells.length - 1];
    const pnl = (lastSell.price - pricePerToken) * Math.min(lastSell.qty, qtyOut);
    w.totalPnL += pnl;
    if (pnl > 0) w.winCount++; else w.lossCount++;
  }
  
  fs.writeFileSync(pnlFile, JSON.stringify(db, null, 2));
  console.log(`🐋 Whale Trade: ${wallet.slice(0,6)}... beli ${qtyOut.toFixed(2)} ${boughtToken.slice(0,6)} @ ${pricePerToken.toFixed(6)} SOL`);
}

function trackWhaleSell(wallet, tokenSold, qtySold, solReceived, timestamp, signature) {
  if (!wallet || !tokenSold) return;
  const pnlFile = 'whale_pnl.json';
  let db = {};
  if (fs.existsSync(pnlFile)) { try { db = JSON.parse(fs.readFileSync(pnlFile, 'utf8')); } catch(e){} }
  if (!db[wallet]) return;
  const w = db[wallet];
  
  const pricePerToken = solReceived / qtySold;
  
  // Hitung PnL berdasarkan average buy price
  const pos = w.openPositions[tokenSold];
  let pnl = 0;
  if (pos && pos.qty > 0) {
    const avgBuyPrice = pos.totalCost / pos.qty;
    pnl = (pricePerToken - avgBuyPrice) * qtySold;
    pos.qty -= qtySold;
    pos.totalCost -= avgBuyPrice * qtySold;
    if (pos.qty <= 0) delete w.openPositions[tokenSold];
  }
  
  w.totalPnL += pnl;
  if (pnl > 0) w.winCount++; else w.lossCount++;
  
  w.trades.push({
    token: tokenSold,
    side: 'sell',
    price: pricePerToken,
    qty: qtySold,
    revenue: solReceived,
    pnl: pnl,
    time: timestamp,
    sig: signature
  });
  
  fs.writeFileSync(pnlFile, JSON.stringify(db, null, 2));
  console.log(`🐋 Whale Sell: ${wallet.slice(0,6)}... jual ${qtySold.toFixed(2)} ${tokenSold.slice(0,6)} | PnL: ${pnl > 0 ? '+' : ''}${pnl.toFixed(4)} SOL`);
}


const BLACKLIST_FILE = 'blacklist.json';
let tokenBlacklist = {};
if (fs.existsSync(BLACKLIST_FILE)) { try { tokenBlacklist = JSON.parse(fs.readFileSync(BLACKLIST_FILE, 'utf8')); } catch(e){} }

function saveBlacklist() { fs.writeFileSync(BLACKLIST_FILE, JSON.stringify(tokenBlacklist, null, 2)); }

function autonomousThreatResponse(mint, riskScore, reason) {
  if (riskScore === 100 && !tokenBlacklist[mint]) {
    tokenBlacklist[mint] = { bannedAt: new Date().toISOString(), reason, riskScore };
    saveBlacklist();
    console.log(`🚨 AUTONOMOUS BAN: ${mint.slice(0,6)}... | Reason: ${reason}`);
    sendTelegramAlert(`🚨 <b>AUTONOMOUS BAN!</b>\n🪤 Token: <code>${mint}</code>\n⚠️ Reason: ${reason}\n🛡️ Added to Noctra Blacklist.`);
  }
}

function detectMEV(transaction, targetWallet) {
  // Simplifikasi: Cek apakah ada known MEV bot di account keys
  // Known MEV bots (contoh: Jito searcher, dll)
  const MEV_BOTS = new Set(['MEV_BOT_ADDRESS_PLACEHOLDER']); 
  const accounts = transaction?.transaction?.message?.accountKeys || [];
  const accList = Array.isArray(accounts) && typeof accounts[0] === 'object' ? accounts.map(a => a.pubkey) : accounts;
  return accList.some(acc => MEV_BOTS.has(acc));
}

function connectShield() {
  console.log('🛡️ Noctra Shield v5.0 (Solscan API + Recalibrated)');
  console.log(`💰 SOL: $${currentSOLPrice.toFixed(2)} | 📊 Avg Fee: ${(avgFeeLamports / 1e9).toFixed(8)} SOL`);
  console.log(`👤 ${MY_WALLET ? MY_WALLET.slice(0,6)+'...' : '-'} | 🕵️ ${SMART_WALLETS.length} whale | 📱 TG: ${TG_TOKEN ? 'ON' : 'OFF'}`);
  const ws = new WebSocket(WS_URL);
  ws.on('open', () => {
    console.log('✅ Terhubung.\n'); reconnectDelay = 1000;
    ws.send(JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'logsSubscribe', params: [{ mentions: [JUPITER_V6] }, { commitment: 'confirmed' }] }));
    if (SMART_WALLETS.length) ws.send(JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'logsSubscribe', params: [{ mentions: SMART_WALLETS }, { commitment: 'confirmed' }] }));
    if (MY_WALLET) ws.send(JSON.stringify({ jsonrpc: '2.0', id: 3, method: 'logsSubscribe', params: [{ mentions: [MY_WALLET] }, { commitment: 'confirmed' }] }));
  });

  ws.on('message', async (data) => {
    const msg = JSON.parse(data.toString());
    if (!msg.method || msg.method !== 'logsNotification') return;
    const logs = msg.params.result.value;

    if (logs.err) {
      if (processedSignatures.has(logs.signature)) return;
      processedSignatures.add(logs.signature);
      globalFailedCount++;
      const lt = logs.logs ? logs.logs.join(' ') : '';
      const wm = lt.match(/([1-9A-HJ-NP-Za-km-z]{32,44})/); if (wm) quickTrackWallet(wm[1]);
      const now = Date.now();
      if (now - lastFailedFetchTime > FAILED_FETCH_THROTTLE_MS) {
        lastFailedFetchTime = now;
        const tx = await getTransaction(logs.signature);
        if (tx) {
          const acc = extractAccounts(tx); const wallet = acc[0] || 'Unknown'; const reason = parseErrorReason(logs.err);
          console.log(`🗑️ GAGAL [${globalFailedCount}] ${wallet.slice(0,6)}... | ${reason}`);
          const known = [JUPITER_V6, 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA', 'ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL'];
          acc.filter(a => a.length >= 32 && a.length <= 44).forEach(m => { if (!known.includes(m) && m !== wallet) trackFailedToken(m, wallet, reason); });
        }
      }
      return;
    }

    if (processedSignatures.has(logs.signature)) return;
    const isSwap = logs.logs.some(l => l.includes('Instruction: Swap') || l.includes('Instruction: Route'));
    if (!isSwap) return;
    swapSeen++;
    const mine = msg.id === 3, smart = msg.id === 2;
    const want = mine || smart || (swapSeen % SAMPLE_RATE === 0);
    if (!want) return;
    const now = Date.now();
    if (now - lastSuccessFetchTime < FETCH_MS && !(mine || smart)) return;
    lastSuccessFetchTime = now;
    const tx = await getTransaction(logs.signature);
    if (!tx) return;
    processedSignatures.add(logs.signature);
    txCount++;

    const acc = extractAccounts(tx); const wallet = acc[0] || 'Unknown';
    const fee = tx.meta?.fee || 0;
    
    // RECALIBRATED: Leak = fee - avg-fee (bukan fee - base-fee)
    const leakedLamports = Math.max(0, fee - avgFeeLamports);
    const leakedSOL = leakedLamports / 1e9;
    const leakedUSD = leakedSOL * currentSOLPrice;
    const tc = extractTokenChangesForWallet(tx, wallet);
    const inT = tc.find(c => c.change < 0), outT = tc.find(c => c.change > 0);
    if (inT && outT && inT.mint === outT.mint) return;

    if (wallet === MY_WALLET) {
      myTxCount++; myTotalLeaked += leakedSOL;
      console.log(`\n🔴 [WALLET KAMU] #${myTxCount} | Fee ${(fee/1e9).toFixed(8)} SOL`);
      if (inT && outT) console.log(`💱 ${Math.abs(inT.change).toFixed(2)} ${inT.mint.slice(0,4)} ➡️ ${outT.change.toFixed(2)} ${outT.mint.slice(0,4)}`);
      if (leakedSOL > 0.00001) {
        console.log(`⚠️ Bocor ${leakedSOL.toFixed(8)} SOL ($${leakedUSD.toFixed(4)})`);
        const isMEV = detectMEV(tx, wallet);
      const baseFee = 0.000005; // 5000 lamports
      const priorityFee = Math.max(0, (fee/1e9) - baseFee - leakedSOL);
      saveLeakSafely({ timestamp: new Date().toISOString(), signature: logs.signature, user: wallet, leakedSOL, leakedUSD, slot: tx.slot, isMEV, isBlacklisted: !!tokenBlacklist[inT?.mint || outT?.mint], feeBreakdown: { base: baseFee, priority: priorityFee, leak: leakedSOL } });
        if (leakedUSD > 0.5) sendTelegramAlert(`⚠️ <b>Wallet bocor!</b> ${leakedSOL.toFixed(8)} SOL ($${leakedUSD.toFixed(4)})\n🔗 solscan.io/tx/${logs.signature}`);
      } else console.log('✅ Fee normal (≤ avg).');
      console.log('----');
      return;
    }

    if (SMART_WALLETS.includes(wallet) && inT && outT) {
      console.log(`\n🚨 WHALE! ${wallet.slice(0,6)}... | JUAL ${Math.abs(inT.change).toFixed(2)} ${inT.mint.slice(0,6)} ➡️ BELI ${outT.change.toFixed(2)} ${outT.mint.slice(0,6)}`);
      sendTelegramAlert(`🐋 <b>SMART MONEY!</b>\n<code>${wallet}</code>\nJUAL ${Math.abs(inT.change).toFixed(2)} ${inT.mint.slice(0,8)}\nBELI ${outT.change.toFixed(2)} ${outT.mint.slice(0,8)}\n🔗 solscan.io/tx/${logs.signature}`);
      trackWhaleTrade(wallet, inT.mint, outT.mint, Math.abs(inT.change), outT.change, new Date().toISOString(), logs.signature);
    }

    // Hanya simpan jika leak signifikan (>2x avg-fee)
    if (leakedSOL > avgFeeLamports * 2 / 1e9) {
      saveLeakSafely({ timestamp: new Date().toISOString(), signature: logs.signature, user: wallet, leakedSOL, leakedUSD, slot: tx.slot });
      console.log(`🔥 NETWORK LEAK ${wallet.slice(0,6)}... | ${leakedSOL.toFixed(8)} SOL (${leakedUSD.toFixed(4)})`);
      // Scan token jika ada perubahan token
      if (inT && inT.mint) scanTokenDNA(inT.mint);
      if (outT && outT.mint) scanTokenDNA(outT.mint).then(dna => { if (dna && dna.riskScore === 100) autonomousThreatResponse(outT.mint, 100, 'Mint+Freeze Auth Active'); });
    }
  });

  ws.on('error', e => console.error('❌ WS:', e.message));
  ws.on('close', () => { console.log(`⚠️ Putus. Reconnect ${reconnectDelay/1000}s...`); setTimeout(connectShield, reconnectDelay); reconnectDelay = Math.min(reconnectDelay * 2, 30000); });
}

async function init() {
  await fetchSolscanData();
  setInterval(fetchSolscanData, 5 * 60 * 1000);
  setInterval(cleanupTrackers, 10 * 60 * 1000); // Bersihkan RAM tiap 10 menit
  setInterval(manageArchives, 24 * 60 * 60 * 1000); // Arsip & hapus lama tiap 24 jam // Update setiap 5 menit
  connectShield();
}
init();
