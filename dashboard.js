const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;

const server = http.createServer((req, res) => {
    if (req.url === '/') {
        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.end(fs.readFileSync(path.join(__dirname, 'dashboard.html')));
    } else if (req.url === '/api/data') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        try {
            if (!fs.existsSync('leaks.json')) {
                res.end(JSON.stringify({ leaks: [], stats: { totalTx: 0, totalUsd: 0, avgLeak: 0 }, chart: [] }));
                return;
            }
            const raw = fs.readFileSync('leaks.json', 'utf8');
            const leaks = raw.trim() ? JSON.parse(raw) : [];

            // Hitung Statistik
            const totalUsd = leaks.reduce((sum, l) => sum + (l.leakedUSD || 0), 0);
            const avgLeak = leaks.length > 0 ? totalUsd / leaks.length : 0;

            // Siapkan Data Grafik (Akumulasi)
            let cumulative = 0;
            const chartData = leaks.map(l => {
                cumulative += (l.leakedUSD || 0);
                return { 
                    time: new Date(l.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}), 
                    value: parseFloat(cumulative.toFixed(2)) 
                };
            });

            res.end(JSON.stringify({
                leaks: leaks.slice().reverse().slice(0, 15), // 15 Terbaru
                stats: { 
                    totalTx: leaks.length, 
                    totalUsd: totalUsd.toFixed(2), 
                    avgLeak: avgLeak.toFixed(4) 
                },
                chart: chartData
            }));
        } catch (e) {
            res.end(JSON.stringify({ error: e.message }));
        }
    }
});

server.listen(PORT, '127.0.0.1', () => {
    console.log(`\n🚀 Dashboard Noctra Shield Berjalan!`);
    console.log(`🌐 Buka Chrome, ketik: http://localhost:${PORT}`);
    console.log(`⏹️  Tekan Ctrl+C untuk stop.\n`);
});
