# 🛡️ Noctra Shield: Solana On-Chain Security & Analytics

**Noctra Shield** is a lightweight, real-time monitoring tool designed to protect Solana users from priority fee leaks, MEV attacks, and honeypot scams. Built for efficiency, it runs seamlessly on low-resource environments (like Android/Termux) while providing institutional-grade analytics.

## 🚀 Key Features

*   **🔍 Priority Fee Leak Detector:** Identifies transactions where users overpay for gas, saving retail users money.
*   **🪤 Honeypot & Scam Radar:** Tracks failed transactions across the network to detect tokens that cannot be sold (honeypots) before users buy them.
*   **🐋 Smart Money Tracker:** Monitors specific "Whale" wallets and sends real-time alerts via Telegram when they make significant moves.
*   **📱 Telegram Integration:** Instant mobile alerts for critical on-chain events.
*   **📊 Analytics Dashboard:** A built-in web dashboard with Chart.js to visualize network health and leak accumulation.

## 🛠️ Tech Stack

*   **Runtime:** Node.js (ES6+)
*   **Network:** Solana Mainnet via Helius WebSocket & RPC
*   **Frontend:** HTML5, CSS3, Chart.js (No heavy frameworks)
*   **Alerts:** Telegram Bot API

## 📦 Installation

1. Clone the repository:
```bash
   git clone https://github.com/0xjenichord-web/noctra-shield.git
   cd noctra-shield
```
2. Install dependencies:
```bash
   npm install
```
3. Configure your environment:
```bash
   cp .env.example .env
   # Edit .env with your Helius API Key and Telegram Bot Token
```
4. Run the shield:
```bash
   node src/index.js
```

## 📈 Use Cases

1.  **For Retail Traders:** Avoid buying scam tokens by checking the Honeypot database.
2.  **For Developers:** Use the leak data to optimize DEX routing and UX.
3.  **For Researchers:** Analyze network congestion and failed transaction patterns.

## 🤝 Contributing

Contributions are welcome! This project is open-source to help secure the Solana ecosystem.

## 📄 License

MIT License - Free for community use.
