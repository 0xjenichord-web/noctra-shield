# 🛡️ Noctra Shield v6.0

**On-Chain Intelligence Platform for Solana**

> *"95% of Solana fee waste is preventable — Noctra Shield proves it with live data."*

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Solana](https://img.shields.io/badge/Solana-Mainnet-purple)](https://solana.com)
[![Node.js](https://img.shields.io/badge/Node.js-18+-green)](https://nodejs.org)

---

## 🎯 What is Noctra Shield?

Noctra Shield is an **open-source, self-hosted intelligence platform** that detects and visualizes on-chain inefficiencies on Solana — from priority fee leaks to honeypot tokens, stuck bots, and whale trading patterns.

Unlike commercial tools (Jito, Token Sniffer, Whale Alert) that focus on **one problem**, Noctra Shield combines **4 engines in a single dashboard** — designed for retail users who can't afford $50/month subscriptions.

---

## 🧠 The 4 Engines

### 1. 🔥 Fee Leak Detector
Tracks transactions where users **overpay priority fees** beyond network average.
- **Baseline:** Solscan's real-time avg fee (0.00001161 SOL)
- **Detection:** Any TX paying >2x avg fee is flagged as "leak"
- **Impact:** In 24h monitoring → **1,464 TX leaked $95.53**, of which **$91.12 (95.4%) was recoverable**

### 2. 🪤 Behavioral Honeypot Radar
Detects scam tokens by **behavioral analysis** (not static code scan):
- Triggers alert when **50+ unique wallets fail** on the same token within 10 minutes
- Complements static scanners (Token Sniffer, RugCheck) with **real-time failure patterns**

### 3. 🧬 Token DNA Scanner
Reads **on-chain mint account state** directly via Helius RPC:
- ✅ **SAFE** — Mint & Freeze Authority disabled
- ⚠️ **RISKY** — Mint Authority active (dev can inflate supply)
- 🔴 **HIGH RISK** — Both active (classic rug pull pattern)

### 4. 🐋 Whale PnL Tracker
Calculates **profit/loss & win rate** for monitored smart money wallets:
- Entry/exit price from on-chain swap ratios (no external price API)
- Realized PnL in SOL + USD
- Win/Loss ratio per wallet

---

## 📊 Live Dashboard Features

- **Real-time chart** of leak accumulation
- **Top 5 leaky wallets** leaderboard
- **Potential Savings widget** (impact metric)
- **Search** across wallets & signatures with highlight
- **Filters:** time range, min USD, rows per page
- **Sorting** on every column
- **Pagination** with prev/next
- **CSV export** of filtered data
- **Verified badges** on Solscan links (`rel="noopener noreferrer"`)
- **Multi-language:** 🇮🇩 Indonesian / 🇬🇧 English
- **Theme:** 🌙 Dark / ☀️ Light / Auto (system)
- **Keyboard shortcuts:** `Ctrl+K` search, `Ctrl+L` theme

---

## 🏗️ Architecture
**Data flow:**
**Data flow:**
---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- [Helius API key](https://helius.dev) (free tier)
- Optional: [Solscan API key](https://solscan.io) (free tier)

### Install
```bash
git clone https://github.com/0xjenichord-web/noctra-shield.git
cd noctra-shield
npm install
```

### Configure
```bash
cp .env.example .env
# Edit .env with your keys
```

### Run
```bash
# Terminal 1: Bot
node src/index.js

# Terminal 2: Dashboard
node dashboard.js
# Open http://localhost:3000
```

---

## 📈 Production Data (24h Run)

| Metric | Value |
|---|---|
| Leaked TX tracked | **1,464** |
| Total USD burned | **$95.53** |
| **Recoverable savings** | **$91.12 (95.4%)** |
| Tokens DNA scanned | **26+** |
| High-risk tokens found | **5** |
| Whale wallets tracked | **2** (configurable) |
| Stuck bot detected | **FHpcNS6** (262 failed TX) |

---

## 🆚 How We Compare

| Feature | Noctra Shield | Jito | Token Sniffer | Whale Alert |
|---|---|---|---|---|
| **Price** | Free, open-source | Free (wallet) | Freemium | $50/mo |
| **Self-hosted** | ✅ | ❌ | ❌ | ❌ |
| **Fee Leak Detection** | ✅ | ❌ | ❌ | ❌ |
| **Behavioral Honeypot** | ✅ | ❌ | ❌ | ❌ |
| **Token DNA (on-chain)** | ✅ | ❌ | ✅ (static) | ❌ |
| **Whale PnL** | ✅ | ❌ | ❌ | ✅ (no PnL) |
| **Real-time alerts** | ✅ Telegram | ❌ | ❌ | ✅ |
| **Privacy** | 100% local | Cloud | Cloud | Cloud |

---

## 🛡️ Security

- All external links use `rel="noopener noreferrer"` (anti-tabnabbing)
- Verified badges on Solscan links
- No seed phrase / private key ever requested
- `.env` gitignored — API keys stay local
- Data stays on your device (no telemetry)

---

## 📜 License

MIT © 2026 [0xjenichord](https://github.com/0xjenichord-web)

---

## 🙏 Acknowledgments

- [Helius](https://helius.dev) — RPC infrastructure
- [Solscan](https://solscan.io) — On-chain data & pricing
- [Solana Foundation](https://solana.com) — The chain we protect
- [Superteam](https://superteam.fun) — The ecosystem that inspires

---

> *"Solscan shows the weather. Noctra Shield hands you the umbrella."*
