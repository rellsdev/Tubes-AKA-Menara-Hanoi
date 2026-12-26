/*
 * benchmark.js — Pengukuran running time di Web Worker
 *
 * Kenapa Web Worker? Untuk n besar satu kali jalan bisa memakan beberapa
 * detik; kalau dijalankan di thread utama, halaman akan membeku dan tombol
 * "Batalkan" tidak bisa ditekan.
 *
 * Worker dibuat dari Blob berisi teks fungsi-fungsi di hanoi.js, sehingga
 * aplikasi tetap jalan walau index.html dibuka langsung (file://) tanpa server.
 *
 * Metode pengukuran (per n, per algoritma):
 *   1. Pemanasan (warm-up) agar JIT JavaScript sudah mengompilasi fungsi.
 *   2. Kalibrasi: jika satu kali jalan lebih cepat dari TARGET_MS, algoritma
 *      diulang k kali (k digandakan) sampai total waktu >= TARGET_MS, lalu
 *      waktu per jalan = total / k. Ini mengatasi resolusi performance.now()
 *      yang di browser dibatasi (± 0,1 ms).
 *   3. Diulang sebanyak "ulangan"; yang dilaporkan median (tahan pencilan).
 *   4. Urutan algoritma diselang-seling tiap n agar tidak ada yang selalu
 *      diuntungkan oleh kondisi cache/JIT.
 *   5. Tidak ada pencatatan langkah (log = null) dan tidak ada output ke
 *      layar selama pengukuran, supaya yang terukur murni algoritmanya.
 */

/* Fungsi ini dijalankan DI DALAM worker. */
function workerUtama(e) {
  const pesan = e.data;
  if (pesan.cmd !== 'jalankan') return;

  const TARGET_MS = pesan.targetMs || 25;
  const fungsi = { iteratif: hanoiIteratif, rekursif: hanoiRekursif };

  function median(arr) {
    const s = arr.slice().sort(function (a, b) { return a - b; });
    const m = s.length >> 1;
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }

  function ukurSekali(fn, n) {
    let k = 1, total = 0, hasil = null;
    while (true) {
      const t0 = performance.now();
      for (let j = 0; j < k; j++) hasil = fn(n, null);
      total = performance.now() - t0;
      if (total >= TARGET_MS || k >= 1 << 20) break;
      k *= 2;
    }
    return { ms: total / k, k: k, hasil: hasil };
  }

  // Pemanasan JIT
  for (let w = 0; w < 30; w++) { hanoiIteratif(12, null); hanoiRekursif(12, null); }

  const daftarN = pesan.daftarN;
  const algos = pesan.algoritma;
  for (let idx = 0; idx < daftarN.length; idx++) {
    const n = daftarN[idx];
    const urutan = idx % 2 === 0 ? algos.slice() : algos.slice().reverse();
    for (const nama of urutan) {
      self.postMessage({ tipe: 'progres', n: n, algoritma: nama, idx: idx, total: daftarN.length });
      const sampel = [];
      let k = 1, valid = true, langkah = 0;
      for (let u = 0; u < pesan.ulangan; u++) {
        const r = ukurSekali(fungsi[nama], n);
        sampel.push(r.ms);
        k = r.k;
        langkah = r.hasil.langkah;
        if (u === 0) valid = validasiHanoi(n, r.hasil);
      }
      self.postMessage({
        tipe: 'hasil', n: n, algoritma: nama,
        medianMs: median(sampel), minMs: Math.min.apply(null, sampel),
        maxMs: Math.max.apply(null, sampel), sampel: sampel,
        pengulanganInternal: k, langkah: langkah, valid: valid
      });
    }
  }
  self.postMessage({ tipe: 'selesai' });
}

/** Membuat worker dari teks fungsi (jalan di http:// maupun file://). */
function buatWorkerBenchmark() {
  const sumber = [
    buatTiang, hanoiRekursif, hanoiIteratif, validasiHanoi, workerUtama
  ].map(function (f) { return f.toString(); }).join('\n\n') +
    '\n\nself.onmessage = workerUtama;';
  const url = URL.createObjectURL(new Blob([sumber], { type: 'text/javascript' }));
  const w = new Worker(url);
  w._blobUrl = url;
  return w;
}
