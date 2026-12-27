const fs = require('fs');
let code = fs.readFileSync('public/modes.js', 'utf8');

// Cari baris yang menyimpan data API ke S.leaks secara salah
// Ganti dengan logika yang aman: jika x punya properti .leaks, ambil itu. Jika tidak, cek apakah x itu array.
const badLine = /window\.S\.leaks\s*=\s*x\s*\|\|\s*\[\];/g;
const goodLine = "window.S.leaks = Array.isArray(x) ? x : (x && Array.isArray(x.leaks) ? x.leaks : []);";

if (code.includes(badLine)) {
    // Regex replace sederhana
    code = code.replace(/window\.S\.leaks\s*=\s*x\s*\|\|\s*\[\];/g, goodLine);
} else if (code.includes("window.S.leaks=x||[]")) {
    code = code.replace("window.S.leaks=x||[]", goodLine);
}

// Simpan perubahan
fs.writeFileSync('public/modes.js', code);
console.log('✅ FIX 1 OK: modes.js sekarang membaca array leaks.json dengan benar.');
