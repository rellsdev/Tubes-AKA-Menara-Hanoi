// Uji kebenaran algoritma: node tests/test_hanoi.js
const H = require('../js/hanoi.js');
let gagal = 0;

for (let n = 1; n <= 20; n++) {
  for (const [nama, fn] of [['rekursif', H.hanoiRekursif], ['iteratif', H.hanoiIteratif]]) {
    const log = n <= 12 ? [] : null;
    const hasil = fn(n, log);
    const ok = H.validasiHanoi(n, hasil) && (!log || H.cekLangkahLegal(n, log));
    if (!ok) { gagal++; console.log(`GAGAL ${nama} n=${n}`); }
  }
}
// Untuk n kecil, urutan langkah iteratif harus identik dengan rekursif (solusi optimal unik).
for (let n = 1; n <= 12; n++) {
  const a = [], b = [];
  H.hanoiRekursif(n, a); H.hanoiIteratif(n, b);
  if (JSON.stringify(a) !== JSON.stringify(b)) { gagal++; console.log(`Urutan beda n=${n}`); }
}
console.log(gagal === 0 ? 'SEMUA UJI LULUS (n = 1..20)' : `${gagal} uji gagal`);

// Gambaran kecepatan kasar di Node
for (const n of [16, 20, 22, 24, 25]) {
  let t = performance.now(); H.hanoiIteratif(n, null); const ti = performance.now() - t;
  t = performance.now(); H.hanoiRekursif(n, null); const tr = performance.now() - t;
  console.log(`n=${n}  iteratif ${ti.toFixed(1)} ms  rekursif ${tr.toFixed(1)} ms`);
}
process.exit(gagal ? 1 : 0);
