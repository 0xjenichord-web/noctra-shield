const WebSocket = require('ws');
const https = require('https');
const fs = require('fs');
require('dotenv').config();

const HELIUS_API_KEY = process.env.HELIUS_API_KEY;
const MY_WALLET = process.env.MY_WALLET || '';
const SMART_WALLETS = process.env.SMART_WALLETS ? process.env.SMART_WALLETS.split(',').map(w => w.trim()) : [];
const USER_SET_PRICE = parseFloat(process.env.SOL_PRICE);
const TG_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const TG_CHAT_ID = process.env.TELEGRAM_CHAT_ID;

if (!HELIUS_API_KEY || HELIUS_API_KEY === 'your_helius_api_key_here') {
  console.error('❌ HELIUS_API_KEY tidak ditemukan di .env');
  process.exit(1);
}

const WS_URL = `wss://mainnet.helius-rpc.com/?api-key=${HELIUS_API_KEY}`;
const RPC_URL = `https://mainnet.helius-rpc.com/?api-key=${HELIUS_API_KEY}`;
const JUPITER_V6 = 'JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4';
const BASE_FEE_LAMPORTS = 5000;

let currentSOLPrice = USER_SET_PRICE && !isNaN(USER_SET_PRICE) ? USER_SET_PRICE : 145;

// ===== TELEGRAM ALERT SYSTEM =====
function sendTelegramAlert(message) {
  if (!TG_TOKEN || !TG_CHAT_ID) return; 
  const data = JSON.stringify({ chat_id: TG_CHAT_ID, text: message, parse_mode: 'HTML' });
  const req = https.request({
    hostname: 'api.telegram.org', path: `/bot${TG_TOKEN}/sendMessage`, method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Content-Length': data.length }
  }, (res) => {});
  req.on('error', () => {});
  req.write(data);
  req.end();
}

// ===== FASE 1 & HONEYPOT TRACKER =====
let globalFailedCount = 0;
const failedTokenTracker = new Map();
const failedWalletQuickCount = new Map();
let lastFailedFetchTime = 0;
const FAILED_FETCH_THROTTLE_MS = 3000;
const HONEYPOT_THRESHOLD = 15;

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
        if (code === 1) return 'Insufficient Funds';
        return `Custom #${code}`;
      }
      return `Instruction Error #${idx}`;
    }
    return JSON.stringify(err).slice(0, 80);
  } catch (e) { return 'Parse Error'; }
}

function trackFailedToken(mintAddress, wallet, reason) {
  if (!mintAddress || mintAddress.length < 30) return;
  const now = Date.now();
  if (!failedTokenTracker.has(mintAddress)) {
    failedTokenTracker.set(mintAddress, { count: 0, wallets: new Set(), lastFail: now, reason: reason });
  }
  const data = failedTokenTracker.get(mintAddress);
  data.wallets.add(wallet);
  data.count = data.wallets.size;
  data.lastFail = now;
  data.reason = reason;

  if (data.count === HONEYPOT_THRESHOLD) {
    const alertMsg = `🚨🚨 <b>HONEYPOT TERDETEKSI!</b> 🚨🚨\n\n🪤 <b>Token:</b> <code>${mintAddress}</code>\n👥 <b>${data.count} Wallet</b> gagal bertransaksi!\n❌ <b>Error:</b> ${reason}\n\n🛡️ <i>JANGAN BELI TOKEN INI!</i>`;
    console.log(`\n🚨🚨 HONEYPOT / SCAM TERDETEKSI! 🚨🚨`);
    console.log(`   🪤 Token Mint: ${mintAddress.slice(0, 8)}...${mintAddress.slice(-4)}`);
    console.log(`   👥 ${data.count} Wallet berbeda GAGAL bertransaksi!`);
    console.log('--------------------------------------------------');
    sendTelegramAlert(alertMsg); 
  }
}

function quickTrackWallet(wallet) {
  const now = Date.now();
  if (!failedWalletQuickCount.has(wallet)) failedWalletQuickCount.set(wallet, []);
  const arr = failedWalletQuickCount.get(wallet);
  arr.push(now);
  while (arr.length > 0 && arr[0] < now - 60000) arr.shift();
  if (arr.length === 8) {
    console.log(`\n🤖 BOT TERDETEKSI! 👤 ${wallet.slice(0, 6)}... | 📊 8+ TX GAGAL/menit`);
  }
}

// ===== HARGA: FETCH SILAHKAN (SILENT) =====
async function fetchJSON(url) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const req = https.request({ hostname: u.hostname, path: u.pathname + u.search, method: 'GET', timeout: 8000 }, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => { if (!body) reject(new Error('Kosong')); else try { resolve(JSON.parse(body)); } catch(e) { reject(e); } });
    });
    req.on('error', reject); req.on('timeout', () => { req.destroy(); reject(new Error('Timeout')); }); req.end();
  });
}

async function fetchSOLPrice() {
  const apis = [
    { url: 'https://api.jup.ag/price/v2?ids=So11111111111111111111111111111111111111112', parse: (r) => r.data?.['So11111111111111111111111111111111111111112']?.price },
    { url: 'https://api.coincap.io/v2/assets/solana', parse: (r) => r.data?.priceUsd },
    { url: 'https://api.coinpaprika.com/v1/tickers/sol-solana', parse: (r) => r.quotes?.USD?.price }
  ];
  for (const api of apis) {
    try {
      const res = await fetchJSON(api.url);
      const price = parseFloat(api.parse(res));
      if (!isNaN(price) && price > 10) { currentSOLPrice = price; return; }
    } catch (e) { /* Silent */ }
  }
}

// ===== RPC & HELPERS =====
async function rpcCall(method, params, retries = 3) {
  for (let i = 0; i < retries; i++) {
    try {
      return await new Promise((resolve, reject) => {
        const url = new URL(RPC_URL);
        const data = JSON.stringify({ jsonrpc: '2.0', id: 1, method, params });
        const req = https.request({ hostname: url.hostname, path: url.pathname + url.search, method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': data.length }, timeout: 10000 }, (res) => {
          let body = '';
          res.on('data', (chunk) => body += chunk);
          res.on('end', () => {
            if (!body) return reject(new Error('Kosong'));
            try { const json = JSON.parse(body); json.error ? reject(new Error(json.error.message)) : resolve(json.result); } catch(e) { reject(e); }
          });
        });
        req.on('error', reject); req.on('timeout', () => { req.destroy(); reject(new Error('Timeout')); }); req.write(data); req.end();
      });
    } catch (error) { if (i === retries - 1) return null; await new Promise(r => setTimeout(r, 1000 * (i + 1))); }
  }
}

async function getTransaction(signature) { return await rpcCall('getTransaction', [signature, { encoding: 'json', maxSupportedTransactionVersion: 1 }]); }

function extractAccounts(tx) {
  const message = tx?.transaction?.message;
  if (!message) return [];
  if (Array.isArray(message.accountKeys) && typeof message.accountKeys[0] === 'object') return message.accountKeys.map(acc => acc.pubkey);
  return Array.isArray(message.accountKeys) ? message.accountKeys : [];
}

let txCount = 0, myTxCount = 0, myTotalLeaked = 0, reconnectDelay = 1000;
const processedSignatures = new Set();

process.on('SIGINT', () => {
  console.log('\n\n🛑 Menghentikan Noctra Shield...');
  console.log(`📊 TX Sukses: ${txCount} | 🗑️ TX Gagal: ${globalFailedCount}`);
  process.exit(0);
});

function connectShield() {
  console.log('🛡️ Noctra Shield v4.8 (Telegram Alert System)');
  console.log(`💰 Harga SOL: $${currentSOLPrice}`);
  if (TG_TOKEN && TG_CHAT_ID) console.log('📱 Telegram Alert: AKTIF ✅');
  else console.log('📱 Telegram Alert: NONAKTIF (Set TELEGRAM_BOT_TOKEN & CHAT_ID di .env)');
  if (MY_WALLET) console.log(`👤 My Wallet: ${MY_WALLET.slice(0, 6)}...${MY_WALLET.slice(-4)}`);
  if (SMART_WALLETS.length > 0) console.log(`🕵️ Smart Money: ${SMART_WALLETS.length} wallet`);
  console.log('🔌 Menghubungkan...\n');

  const ws = new WebSocket(WS_URL);

  ws.on('open', () => {
    console.log('✅ Terhubung.\n');
    reconnectDelay = 1000;
    ws.send(JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'logsSubscribe', params: [{ mentions: [JUPITER_V6] }, { commitment: 'confirmed' }] }));
  });

  ws.on('message', async (data) => {
    const msg = JSON.parse(data.toString());
    if (!msg.method || msg.method !== 'logsNotification') return;
    const logs = msg.params.result.value;

    if (processedSignatures.has(logs.signature)) return;
    processedSignatures.add(logs.signature);
    if (processedSignatures.size > 2000) { const first = processedSignatures.values().next().value; processedSignatures.delete(first); }

    if (msg.id === 1 && logs.err) {
      globalFailedCount++;
      const logText = logs.logs ? logs.logs.join(' ') : '';
      const walletMatch = logText.match(/([1-9A-HJ-NP-Za-km-z]{32,44})/);
      if (walletMatch) quickTrackWallet(walletMatch[1]);

      const now = Date.now();
      if (now - lastFailedFetchTime > FAILED_FETCH_THROTTLE_MS) {
        lastFailedFetchTime = now;
        const tx = await getTransaction(logs.signature);
        if (tx) {
          const accounts = extractAccounts(tx);
          const wallet = accounts[0] || 'Unknown';
          const reason = parseErrorReason(logs.err);
          
          console.log(`\n🗑️ TX GAGAL [${globalFailedCount}] | 👤 ${wallet.slice(0,6)}... | ❌ ${reason}`);
          
          const knownPrograms = [JUPITER_V6, 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA', 'ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL'];
          const potentialMints = accounts.filter(acc => acc.length >= 32 && acc.length <= 44);
          
          potentialMints.forEach(mint => {
             if (!knownPrograms.includes(mint) && mint !== wallet) {
                trackFailedToken(mint, wallet, reason);
             }
          });
        }
      }
      return;
    }

    if (msg.id === 1 && !logs.err) {
      const isSwap = logs.logs.some(log => log.includes('Instruction: Swap') || log.includes('Instruction: Route'));
      if (!isSwap) return;
      txCount++;
      const tx = await getTransaction(logs.signature);
      if (!tx) return;

      const accounts = extractAccounts(tx);
      const userWallet = accounts[0] || 'Unknown';
      
      // SMART MONEY ALERT (Kirim ke Telegram)
      if (SMART_WALLETS.length > 0 && SMART_WALLETS.includes(userWallet)) {
        const tokenChanges = [];
        const pre = tx?.meta?.preTokenBalances || [], post = tx?.meta?.postTokenBalances || [];
        for (const postAcc of post) {
          if (postAcc.owner !== userWallet) continue;
          const preAcc = pre.find(p => p.accountIndex === postAcc.accountIndex && p.mint === postAcc.mint);
          const diff = BigInt(postAcc.uiTokenAmount?.amount || '0') - BigInt(preAcc?.uiTokenAmount?.amount || '0');
          if (diff !== 0n) {
            const decimals = postAcc.uiTokenAmount?.decimals || 0;
            tokenChanges.push({ mint: postAcc.mint, change: Number(diff) / Math.pow(10, decimals) });
          }
        }
        const sold = tokenChanges.find(c => c.change < 0);
        const bought = tokenChanges.find(c => c.change > 0);
        
        if (sold && bought) {
          const alertMsg = `🐋 <b>SMART MONEY ALERT!</b>\n\n👤 <b>Whale:</b> <code>${userWallet}</code>\n💱 <b>Jual:</b> ${Math.abs(sold.change).toFixed(2)} ${sold.mint.slice(0,8)}...\n💱 <b>Beli:</b> ${bought.change.toFixed(2)} ${bought.mint.slice(0,8)}...\n\n🔗 <a href="https://solscan.io/tx/${logs.signature}">Lihat di Solscan</a>`;
          console.log(`\n🚨 SMART MONEY ALERT! 👤 ${userWallet.slice(0, 6)}...`);
          console.log(`   💱 JUAL: ${Math.abs(sold.change).toFixed(4)} ${sold.mint.slice(0, 8)}...`);
          console.log(`   💱 BELI: ${bought.change.toFixed(4)} ${bought.mint.slice(0, 8)}...`);
          sendTelegramAlert(alertMsg); 
        }
      }

      if (userWallet === MY_WALLET) {
        const totalFeeLamports = tx.meta?.fee || 0;
        const leakedSOL = Math.max(0, totalFeeLamports - BASE_FEE_LAMPORTS) / 1e9;
        console.log(`\n🔴 [WALLET KAMU] TX Sukses | 💸 Fee: ${(totalFeeLamports/1e9).toFixed(6)} SOL`);
        if (leakedSOL > 0.00001) {
          console.log(`⚠️ Kebocoran priority fee: ${leakedSOL.toFixed(6)} SOL ($${(leakedSOL * currentSOLPrice).toFixed(2)})`);
          if (leakedSOL * currentSOLPrice > 0.50) {
             sendTelegramAlert(`⚠️ <b>Wallet Kamu Bocor!</b>\n\n💸 Kebocoran: ${leakedSOL.toFixed(6)} SOL ($${(leakedSOL * currentSOLPrice).toFixed(2)})\n🔗 <a href="https://solscan.io/tx/${logs.signature}">Lihat TX</a>`);
          }
        } else { console.log(`✅ Fee normal.`); }
        console.log('--------------------------------------------------');
      }
    }
  });

  ws.on('error', (err) => console.error('❌ WS Error:', err.message));
  ws.on('close', () => {
    console.log(`\n⚠️ Putus. Reconnect ${reconnectDelay/1000}s...`);
    setTimeout(connectShield, reconnectDelay);
    reconnectDelay = Math.min(reconnectDelay * 2, 30000);
  });
}

async function init() {
  fetchSOLPrice();
  setInterval(fetchSOLPrice, 5 * 60 * 1000);
  connectShield();
}

init();
