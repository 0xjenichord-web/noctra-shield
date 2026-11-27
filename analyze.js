const fs = require('fs');

const data = JSON.parse(fs.readFileSync('leaks.json'));
const totalLeakedSOL = data.reduce((sum, item) => sum + item.leakedSOL, 0);
const totalLeakedUSD = data.reduce((sum, item) => sum + item.leakedUSD, 0);

console.log('\n📊 LAPORAN NOCTRA SHIELD 📊');
console.log('--------------------------------');
console.log(`Total Transaksi Bocor: ${data.length} TX`);
console.log(`Total SOL Terbakar:    ${totalLeakedSOL.toFixed(6)} SOL`);
console.log(`Total USD Terbakar:    $${totalLeakedUSD.toFixed(2)}`);
console.log('--------------------------------\n');

if (data.length > 0) {
  console.log('🏆 Top 3 Kebocoran Terbesar:');
  data.sort((a, b) => b.leakedUSD - a.leakedUSD).slice(0, 3).forEach((item, i) => {
    console.log(`${i+1}. $${item.leakedUSD.toFixed(2)} | User: ${item.user}`);
  });
}
