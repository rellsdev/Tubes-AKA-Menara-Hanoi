# Menara Hanoi: iteratif vs rekursif

Aplikasi web untuk membandingkan running time dua algoritma Menara Hanoi, iteratif dan rekursif. Keduanya Θ(2ⁿ). Kami membuatnya untuk Tugas Besar Analisis Kompleksitas Algoritma, semester ganjil 2026/2027.

## Studi kasus

Kami harus memindahkan n piringan dari tiang A ke tiang C dengan bantuan tiang B. Satu langkah memindahkan satu piringan, dan piringan besar tidak boleh menindih piringan yang lebih kecil.

Topik kami berada di domain E-Commerce & Retail dengan rujukan [Amazon Products Dataset 2023](https://www.kaggle.com/datasets/asaniczka/amazon-products-dataset-2023-1-4m-products). Dataset itu hanya menjadi latar cerita untuk skala n. Aplikasi tidak membaca datanya, dan pengguna menentukan n sendiri.

## Fitur

- Memilih algoritma: iteratif, rekursif, atau keduanya.
- Mengatur n (1 sampai 28) sebagai rentang atau daftar.
- Tabel waktu, rasio rekursif/iteratif, faktor pertumbuhan, dan hasil validasi.
- Grafik running time (linear atau logaritmik), rasio pertumbuhan, dan kurva teoretis c·(2ⁿ−1).
- Ringkasan analisis otomatis dari hasil pengukuran.
- Menyalin tabel atau mengunduh CSV.
- Simulasi perpindahan piringan langkah demi langkah (n 1 sampai 8).

## Menjalankan

Tidak ada proses build atau dependensi yang perlu dipasang.

```bash
git clone https://github.com/honeypotatopie/tubes-aka-menara-hanoi.git
cd tubes-aka-menara-hanoi
```

Buka `index.html` di browser. Font Inter diambil dari Google Fonts, jadi perangkat tanpa internet memakai font cadangan.

Untuk menguji kebenaran algoritma (perlu Node.js):

```bash
node tests/test_hanoi.js
```

Tes ini memeriksa kedua algoritma untuk n = 1 sampai 20 dan memastikan urutan langkahnya sama untuk n = 1 sampai 12.

## Algoritma

**Rekursif.** Pindahkan n−1 piringan ke tiang bantu, pindahkan piringan terbesar ke tujuan, lalu pindahkan n−1 piringan tadi ke atasnya.

```
T(0) = 0
T(n) = 2T(n−1) + 1 = 2ⁿ − 1
```

**Iteratif.** Satu perulangan sebanyak 2ⁿ−1 kali. Tiap iterasi melakukan langkah legal pada pasangan tiang (A,C), (A,B), (B,C) secara bergiliran. Untuk n genap, peran tiang B dan C ditukar.

| Algoritma | Waktu | Ruang |
|-----------|-------|-------|
| Rekursif  | Θ(2ⁿ) | Θ(n), call stack dan isi tiang |
| Iteratif  | Θ(2ⁿ) | Θ(n), isi tiang |

Jumlah langkah untuk satu nilai n selalu 2ⁿ−1, sehingga kasus terbaik, rata-rata, dan terburuk sama.

## Cara pengukuran

- Benchmark berjalan di Web Worker supaya halaman tetap responsif.
- Worker melakukan pemanasan JIT sebelum mengukur.
- Untuk n kecil, worker mengulang satu jalan sampai totalnya minimal 25 ms, lalu membaginya.
- Angka yang tampil adalah median dari 1, 3, 5, atau 7 ulangan (bawaan 5).
- Selama pengukuran, algoritma tidak mencatat langkah dan tidak menulis ke layar.

Hasil waktu bergantung pada perangkat dan browser.

## Kenapa n dibatasi 28

n = 28 berarti 268.435.455 langkah. Tiap tambahan satu piringan menggandakan jumlah itu, sehingga input seperti 1.000 atau 10.000 tidak mungkin diuji.

## Struktur folder

```
├── index.html
├── css/style.css
├── js/
│   ├── hanoi.js       # algoritma iteratif dan rekursif
│   ├── benchmark.js   # pengukuran di Web Worker
│   ├── chart.js       # grafik SVG
│   ├── visual.js      # simulasi piringan
│   └── app.js         # input, tabel, ringkasan
└── tests/test_hanoi.js
```

## Kelompok

Kelas IF-49-03, S1 Informatika, Telkom University.

| Nama | NIM |
|------|-----|
| Farel Adsenov Situmorang | 1012500244 |
| I Gusti Bagus Yudistira Gheartha | 1012500346 |
| Faris Fatikhul Ihsan | 1012500113 |
