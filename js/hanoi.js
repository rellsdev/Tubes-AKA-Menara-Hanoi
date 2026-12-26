/*
 * hanoi.js — Implementasi Menara Hanoi (iteratif & rekursif)
 * Tugas Besar Analisis Kompleksitas Algoritma — Kelompok IF-49-03
 *
 * Kedua algoritma benar-benar MEMINDAHKAN piringan di antara tiga tiang
 * (array), bukan sekadar menghitung 2^n - 1. Dengan begitu kerja per langkah
 * setara (pop + push) dan hasil akhirnya bisa divalidasi.
 *
 * Konvensi:
 *   - Tiang 0 = A (asal), 1 = B (bantu), 2 = C (tujuan).
 *   - Piringan diberi nomor 1 (terkecil) .. n (terbesar).
 *   - Elemen terakhir array = piringan paling atas.
 *
 * Semua fungsi di file ini sengaja ditulis mandiri (tanpa variabel global)
 * karena teks fungsinya disalin ke Web Worker untuk benchmark.
 */

/** Membuat tiga tiang; semua piringan n..1 ada di tiang A. O(n). */
function buatTiang(n) {
  const a = [];
  for (let d = n; d >= 1; d--) a.push(d);
  return [a, [], []];
}

/**
 * ALGORITMA REKURSIF
 *   pindah(k, asal, tujuan, bantu):
 *     jika k = 0: selesai
 *     pindah(k-1, asal, bantu, tujuan)   // buka jalan untuk piringan k
 *     pindahkan piringan k: asal -> tujuan
 *     pindah(k-1, bantu, tujuan, asal)   // tumpuk kembali di atas piringan k
 *
 *   Relasi rekurens : T(n) = 2T(n-1) + 1, T(0) = 0  =>  T(n) = 2^n - 1
 *   Kompleksitas    : Θ(2^n) waktu, Θ(n) ruang (kedalaman call stack)
 *
 * @param {number} n        jumlah piringan
 * @param {Array|null} log  jika diisi array, setiap langkah dicatat [piringan, dari, ke]
 * @returns {{langkah:number, tiang:number[][]}}
 */
function hanoiRekursif(n, log) {
  const tiang = buatTiang(n);
  let langkah = 0;

  function pindah(k, asal, tujuan, bantu) {
    if (k === 0) return;
    pindah(k - 1, asal, bantu, tujuan);
    const d = tiang[asal].pop();
    tiang[tujuan].push(d);
    langkah++;
    if (log) log.push([d, asal, tujuan]);
    pindah(k - 1, bantu, tujuan, asal);
  }

  pindah(n, 0, 2, 1);
  return { langkah: langkah, tiang: tiang };
}

/**
 * ALGORITMA ITERATIF (aturan paritas, tiga stack)
 *   total = 2^n - 1
 *   jika n genap: tukar peran tiang tujuan dan bantu
 *   untuk i = 1 .. total:
 *     i mod 3 = 1 -> langkah legal antara (asal, tujuan)
 *     i mod 3 = 2 -> langkah legal antara (asal, bantu)
 *     i mod 3 = 0 -> langkah legal antara (bantu, tujuan)
 *   "Langkah legal" = piringan teratas yang lebih kecil dipindah ke tiang
 *   yang lain (atau ke tiang yang kosong).
 *
 *   Jumlah iterasi : tepat 2^n - 1, setiap iterasi O(1)
 *   Kompleksitas   : Θ(2^n) waktu, Θ(n) ruang (isi tiga tiang)
 *   Tidak ada pemanggilan fungsi rekursif sama sekali.
 *
 * @param {number} n
 * @param {Array|null} log
 * @returns {{langkah:number, tiang:number[][]}}
 */
function hanoiIteratif(n, log) {
  const tiang = buatTiang(n);
  const total = Math.pow(2, n) - 1;
  let asal = 0, tujuan = 2, bantu = 1;
  if (n % 2 === 0) { const t = tujuan; tujuan = bantu; bantu = t; }

  let langkah = 0;
  for (let i = 1; i <= total; i++) {
    const r = i % 3;
    let x, y;
    if (r === 1)      { x = asal;  y = tujuan; }
    else if (r === 2) { x = asal;  y = bantu;  }
    else              { x = bantu; y = tujuan; }

    const px = tiang[x], py = tiang[y];
    const atasX = px.length ? px[px.length - 1] : Infinity;
    const atasY = py.length ? py[py.length - 1] : Infinity;
    if (atasX < atasY) {
      py.push(px.pop());
      if (log) log.push([atasX, x, y]);
    } else {
      px.push(py.pop());
      if (log) log.push([atasY, y, x]);
    }
    langkah++;
  }
  return { langkah: langkah, tiang: tiang };
}

/**
 * Validasi hasil: semua piringan ada di tiang C dengan urutan n..1,
 * tiang A dan B kosong, dan jumlah langkah = 2^n - 1.
 */
function validasiHanoi(n, hasil) {
  const t = hasil.tiang;
  if (t[0].length !== 0 || t[1].length !== 0 || t[2].length !== n) return false;
  for (let i = 0; i < n; i++) if (t[2][i] !== n - i) return false;
  return hasil.langkah === Math.pow(2, n) - 1;
}

/** Memeriksa bahwa daftar langkah tidak pernah menaruh piringan besar di atas yang kecil. */
function cekLangkahLegal(n, log) {
  const t = buatTiang(n);
  for (const [d, dari, ke] of log) {
    const atas = t[dari][t[dari].length - 1];
    if (atas !== d) return false;
    const bawah = t[ke].length ? t[ke][t[ke].length - 1] : Infinity;
    if (d > bawah) return false;
    t[ke].push(t[dari].pop());
  }
  return true;
}

// Ekspor untuk pengujian di Node.js (diabaikan di browser).
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { buatTiang, hanoiRekursif, hanoiIteratif, validasiHanoi, cekLangkahLegal };
}
