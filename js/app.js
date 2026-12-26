(function () {
  const N_MAKS = 28;
  const $ = function (id) {
    return document.getElementById(id);
  };
  const nf = new Intl.NumberFormat("id-ID");

  const state = {
    daftarN: [],
    algos: [],
    hasil: {},
    worker: null,
    berjalan: false,
    selesai: 0,
    totalTugas: 0,
  };

  function fmtSig(v, sig) {
    if (v === 0) return "0";
    const abs = Math.abs(v);
    const dec = Math.max(0, Math.min(6, sig - 1 - Math.floor(Math.log10(abs))));
    return v.toLocaleString("id-ID", {
      minimumFractionDigits: dec,
      maximumFractionDigits: dec,
    });
  }
  function fmtMs(v) {
    return v == null ? "—" : fmtSig(v, 4);
  }
  function fmtDurasi(ms) {
    if (ms < 1000) return fmtSig(ms, 3) + " ms";
    const s = ms / 1000;
    if (s < 60) return fmtSig(s, 3) + " detik";
    if (s < 3600) return fmtSig(s / 60, 3) + " menit";
    if (s < 86400) return fmtSig(s / 3600, 3) + " jam";
    if (s < 86400 * 365) return fmtSig(s / 86400, 3) + " hari";
    return nf.format(Math.round(s / (86400 * 365.25))) + " tahun";
  }
  function langkah(n) {
    return Math.pow(2, n) - 1;
  }

  function algoTerpilih() {
    const v = document.querySelector("input[name=algo]:checked").value;
    return v === "keduanya" ? ["iteratif", "rekursif"] : [v];
  }
  function bacaDaftarN() {
    const mode = document.querySelector("input[name=mode]:checked").value;
    let arr = [];
    if (mode === "rentang") {
      const a = parseInt($("n-awal").value, 10),
        b = parseInt($("n-akhir").value, 10),
        s = parseInt($("n-step").value, 10);
      if (!Number.isInteger(a) || !Number.isInteger(b) || !Number.isInteger(s))
        return {
          err: "Isi n awal, n akhir, dan langkah dengan bilangan bulat.",
        };
      if (s < 1) return { err: "Langkah minimal 1." };
      if (a > b) return { err: "n awal tidak boleh lebih besar dari n akhir." };
      for (let n = a; n <= b; n += s) arr.push(n);
    } else {
      const parts = $("n-list")
        .value.split(/[,;\s]+/)
        .filter(Boolean);
      for (const p of parts) {
        if (!/^\d+$/.test(p))
          return { err: '"' + p + '" bukan bilangan bulat positif.' };
        arr.push(parseInt(p, 10));
      }
      arr = Array.from(new Set(arr)).sort(function (x, y) {
        return x - y;
      });
    }
    if (!arr.length) return { err: "Belum ada nilai n." };
    const salah = arr.filter(function (n) {
      return n < 1 || n > N_MAKS;
    });
    if (salah.length)
      return {
        err:
          "n harus di antara 1 dan " +
          N_MAKS +
          '. Lihat tab "Tentang" untuk alasannya.',
      };
    return { daftar: arr };
  }

  function perkiraanMs(daftar, algos, ulangan) {
    const c = 1.5e-5;
    let t = 0;
    daftar.forEach(function (n) {
      t += Math.max(40, langkah(n) * c * 1.3);
    });
    return t * algos.length * ulangan;
  }

  function perbaruiInfo() {
    const r = bacaDaftarN();
    $("err-input").hidden = !r.err;
    $("err-input").textContent = r.err || "";
    $("btn-run").disabled = !!r.err || state.berjalan;
    if (r.err) {
      $("info-input").innerHTML = "";
      $("warn-input").hidden = true;
      return;
    }
    const d = r.daftar,
      algos = algoTerpilih(),
      ul = parseInt($("ulangan").value, 10);
    const maks = d[d.length - 1];
    let totalLangkah = 0;
    d.forEach(function (n) {
      totalLangkah += langkah(n);
    });
    const preview =
      d.length <= 8
        ? d.join(", ")
        : d.slice(0, 4).join(", ") + ", …, " + d.slice(-2).join(", ");
    $("info-input").innerHTML =
      "<b>" +
      d.length +
      "</b> nilai n: " +
      preview +
      "<br>" +
      "Langkah per jalan (n = " +
      maks +
      "): <b>" +
      nf.format(langkah(maks)) +
      "</b><br>" +
      "Perkiraan waktu benchmark: <b>± " +
      fmtDurasi(perkiraanMs(d, algos, ul)) +
      "</b>";
    const w = $("warn-input");
    if (maks >= 25) {
      w.hidden = false;
      w.textContent =
        'n ≥ 25 berarti lebih dari 33 juta langkah per jalan. Benchmark bisa lama; kamu bisa menekan "Batalkan" kapan saja dan hasil yang sudah ada tetap tersimpan.';
    } else w.hidden = true;
  }

  function mulai() {
    const r = bacaDaftarN();
    if (r.err) return;
    state.daftarN = r.daftar;
    state.algos = algoTerpilih();
    state.hasil = {};
    state.selesai = 0;
    state.totalTugas = r.daftar.length * state.algos.length;
    state.berjalan = true;
    setTombol();
    renderSemua();

    const w = buatWorkerBenchmark();
    state.worker = w;
    w.onmessage = function (e) {
      const m = e.data;
      if (m.tipe === "progres") {
        $("bar-label").textContent =
          "Mengukur " +
          m.algoritma +
          " untuk n = " +
          m.n +
          " (" +
          nf.format(langkah(m.n)) +
          " langkah)…";
      } else if (m.tipe === "hasil") {
        (state.hasil[m.n] = state.hasil[m.n] || {})[m.algoritma] = m;
        state.selesai++;
        $("bar").style.width = (100 * state.selesai) / state.totalTugas + "%";
        jadwalRender();
      } else if (m.tipe === "selesai") {
        selesai("Selesai: " + state.totalTugas + " pengukuran.");
      }
    };
    w.onerror = function (err) {
      selesai("Terjadi galat: " + err.message);
    };
    w.postMessage({
      cmd: "jalankan",
      daftarN: state.daftarN,
      algoritma: state.algos,
      ulangan: parseInt($("ulangan").value, 10),
      targetMs: 25,
    });
  }
  function selesai(pesan) {
    if (state.worker) {
      state.worker.terminate();
      URL.revokeObjectURL(state.worker._blobUrl);
    }
    state.worker = null;
    state.berjalan = false;
    $("bar-label").textContent = pesan;
    setTombol();
    renderSemua();
  }
  function batal() {
    selesai(
      "Dibatalkan. " +
        state.selesai +
        " dari " +
        state.totalTugas +
        " pengukuran tersimpan.",
    );
  }
  function setTombol() {
    $("btn-run").disabled = state.berjalan;
    $("btn-stop").disabled = !state.berjalan;
    $("btn-csv").disabled = state.selesai === 0;
    $("btn-copy").disabled = state.selesai === 0;
    if (!state.berjalan) perbaruiInfo();
  }

  let rafPending = false;
  function jadwalRender() {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(function () {
      rafPending = false;
      renderSemua();
    });
  }

  function nilai(n, alg) {
    const h = state.hasil[n];
    return h && h[alg] ? h[alg].medianMs : null;
  }
  function faktorTumbuh(alg) {
    const out = [];
    state.daftarN.forEach(function (n, i) {
      if (i === 0) {
        out.push(null);
        return;
      }
      const a = nilai(state.daftarN[i - 1], alg),
        b = nilai(n, alg);
      out.push(a && b ? Math.pow(b / a, 1 / (n - state.daftarN[i - 1])) : null);
    });
    return out;
  }
  function fitKonstanta(alg) {
    let sxy = 0,
      sxx = 0,
      cnt = 0;
    state.daftarN.forEach(function (n) {
      const t = nilai(n, alg);
      if (t == null) return;
      const x = langkah(n);
      sxy += x * t;
      sxx += x * x;
      cnt++;
    });
    return cnt ? sxy / sxx : null;
  }

  function renderSemua() {
    renderTiles();
    renderTabel();
    renderGrafik();
    renderAnalisis();
    $("btn-csv").disabled = state.selesai === 0;
    $("btn-copy").disabled = state.selesai === 0;
  }

  function renderTiles() {
    const ada = state.daftarN.filter(function (n) {
      return state.hasil[n];
    });
    if (!ada.length) {
      ["t-n", "t-moves", "t-iter", "t-rek"].forEach(function (id) {
        $(id).textContent = "—";
      });
      return;
    }
    const n = ada[ada.length - 1];
    $("t-n").textContent = n;
    $("t-moves").textContent = nf.format(langkah(n));
    const ti = nilai(n, "iteratif"),
      tr = nilai(n, "rekursif");
    $("t-iter").closest(".tile").hidden = state.algos.indexOf("iteratif") < 0;
    $("t-rek").closest(".tile").hidden = state.algos.indexOf("rekursif") < 0;
    $("t-iter").textContent = ti == null ? "—" : fmtSig(ti, 3) + " ms";
    $("t-rek").textContent = tr == null ? "—" : fmtSig(tr, 3) + " ms";
  }

  function renderTabel() {
    const tb = $("tbody");
    if (!state.daftarN.length) return;
    const gi = faktorTumbuh("iteratif"),
      gr = faktorTumbuh("rekursif");
    let html = "";
    state.daftarN.forEach(function (n, i) {
      const h = state.hasil[n] || {};
      const ti = nilai(n, "iteratif"),
        tr = nilai(n, "rekursif");
      const runs = Object.keys(h);
      const valid = runs.length
        ? runs.every(function (k) {
            return h[k].valid;
          })
        : null;
      const na = function (v, f) {
        return v == null ? '<td class="na">—</td>' : "<td>" + f(v) + "</td>";
      };
      html +=
        "<tr><td>" +
        n +
        "</td><td>" +
        nf.format(langkah(n)) +
        "</td>" +
        na(ti, fmtMs) +
        na(tr, fmtMs) +
        na(ti && tr ? tr / ti : null, function (v) {
          return fmtSig(v, 3) + "×";
        }) +
        na(gi[i], function (v) {
          return fmtSig(v, 3);
        }) +
        na(gr[i], function (v) {
          return fmtSig(v, 3);
        }) +
        (valid == null
          ? '<td class="na" style="text-align:center">…</td>'
          : valid
            ? '<td class="ok">✓ Ya</td>'
            : '<td class="bad">✗ Tidak</td>') +
        "</tr>";
    });
    tb.innerHTML = html;
  }

  function renderLegend(items) {
    $("legend").innerHTML = items
      .map(function (it) {
        return (
          '<span><i class="ln' +
          (it.dashed ? " dash" : "") +
          '" style="border-color:' +
          it.color +
          '"></i>' +
          it.label +
          "</span>"
        );
      })
      .join("");
  }

  function renderGrafik() {
    const box = $("chart");
    const view = document.querySelector("input[name=view]:checked").value;
    const log =
      document.querySelector("input[name=scale]:checked").value === "log";
    $("scale-seg").style.display = view === "waktu" ? "" : "none";
    $("theory-wrap").style.display = view === "waktu" ? "" : "none";
    const xs = state.daftarN.filter(function (n) {
      return state.hasil[n];
    });
    $("chart-empty").style.display = xs.length ? "none" : "";
    if (!xs.length) {
      box.querySelectorAll("svg").forEach(function (s) {
        s.remove();
      });
      $("legend").innerHTML = "";
      $("chart-note").textContent = "";
      return;
    }

    const warna = { iteratif: "var(--series-1)", rekursif: "var(--series-2)" };
    const nama = { iteratif: "Iteratif", rekursif: "Rekursif" };
    const series = [],
      legend = [];

    if (view === "waktu") {
      state.algos.forEach(function (a) {
        series.push({
          label: nama[a],
          color: warna[a],
          values: xs.map(function (n) {
            return nilai(n, a);
          }),
        });
        legend.push({ label: nama[a], color: warna[a] });
      });
      if ($("theory").checked) {
        state.algos.forEach(function (a) {
          const c = fitKonstanta(a);
          if (c == null) return;
          series.push({
            label: "Teori " + nama[a].toLowerCase(),
            color: warna[a],
            dashed: true,
            values: xs.map(function (n) {
              return c * langkah(n);
            }),
          });
          legend.push({
            label: "c·(2ⁿ−1), c dari data " + nama[a].toLowerCase(),
            color: warna[a],
            dashed: true,
          });
        });
      }
      renderLegend(legend);
      renderLineChart(box, $("tip"), {
        xs: xs,
        series: series,
        yLog: log,
        xTitle: "n (jumlah piringan)",
        yTitle: "Running time (ms)" + (log ? ", skala log" : ""),
        fmtY: function (v) {
          return fmtSig(v, 2);
        },
        fmtTip: function (v) {
          return fmtMs(v) + " ms";
        },
        tipExtra: function (i) {
          return " · " + nf.format(langkah(xs[i])) + " langkah";
        },
        aria: "Grafik running time iteratif dan rekursif terhadap n",
      });
      $("chart-note").textContent = log
        ? "Pada skala log, pertumbuhan 2ⁿ tampak sebagai garis lurus. Kemiringan yang sama berarti kelas kompleksitas yang sama; jarak vertikal menunjukkan selisih konstanta."
        : "Pada skala linear, kurva hampir rata lalu melonjak tajam di n besar. Ini ciri pertumbuhan eksponensial: setiap tambahan satu piringan menggandakan waktu.";
    } else {
      const map = {
        iteratif: faktorTumbuh("iteratif"),
        rekursif: faktorTumbuh("rekursif"),
      };
      state.algos.forEach(function (a) {
        const vals = state.daftarN
          .map(function (n, i) {
            return state.hasil[n] ? map[a][i] : undefined;
          })
          .filter(function (v) {
            return v !== undefined;
          });
        series.push({ label: nama[a], color: warna[a], values: vals });
        legend.push({
          label: "Faktor tumbuh " + nama[a].toLowerCase(),
          color: warna[a],
        });
      });
      legend.push({
        label: "Teori: 2 (Θ(2ⁿ))",
        color: "var(--ref)",
        dashed: true,
      });
      renderLegend(legend);
      renderLineChart(box, $("tip"), {
        xs: xs,
        series: series,
        yLog: false,
        ref: { y: 2, label: "teori = 2" },
        xTitle: "n (jumlah piringan)",
        yTitle: "Faktor tumbuh per piringan",
        fmtY: function (v) {
          return fmtSig(v, 2);
        },
        fmtTip: function (v) {
          return fmtSig(v, 3) + "×";
        },
        aria: "Grafik faktor pertumbuhan running time terhadap n",
      });
      $("chart-note").textContent =
        "Untuk n kecil, faktornya melenceng dari 2 karena waktu sangat kecil dan didominasi overhead tetap (pemanggilan fungsi, alokasi tiang, resolusi timer). Untuk n besar, suku 2ⁿ mendominasi sehingga faktornya mendekati 2.";
    }
  }

  function renderAnalisis() {
    const box = $("analysis");
    if (state.selesai === 0) {
      box.innerHTML =
        '<span class="muted">Muncul setelah benchmark selesai.</span>';
      return;
    }
    const li = [];
    const semuaValid = state.daftarN.every(function (n) {
      const h = state.hasil[n];
      if (!h) return true;
      return Object.keys(h).every(function (k) {
        return h[k].valid;
      });
    });
    li.push(
      semuaValid
        ? "Semua hasil <b>valid</b>: setiap jalan memindahkan seluruh piringan ke tiang C dalam tepat 2ⁿ−1 langkah tanpa melanggar aturan."
        : '<b style="color:var(--bad)">Ada hasil yang tidak valid.</b> Periksa implementasi.',
    );

    const nama = { iteratif: "iteratif", rekursif: "rekursif" };
    state.algos.forEach(function (a) {
      const g = faktorTumbuh(a),
        pakai = [];
      state.daftarN.forEach(function (n, i) {
        const prev = state.daftarN[i - 1];
        if (g[i] != null && nilai(prev, a) >= 1) pakai.push(g[i]);
      });
      const c = fitKonstanta(a);
      let teks = "Algoritma <b>" + nama[a] + "</b>: ";
      if (pakai.length) {
        const s = pakai.slice().sort(function (x, y) {
          return x - y;
        });
        const med =
          s.length % 2
            ? s[s.length >> 1]
            : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
        teks +=
          "faktor tumbuh median <b>" +
          fmtSig(med, 3) +
          "×</b> per tambahan satu piringan (dari " +
          pakai.length +
          " titik dengan waktu ≥ 1 ms). ";
        teks +=
          med >= 1.7 && med <= 2.3
            ? "Nilai ini dekat dengan 2, konsisten dengan Θ(2ⁿ). "
            : "Nilai ini cukup jauh dari 2, kemungkinan karena derau pengukuran. Coba tutup aplikasi lain dan naikkan jumlah ulangan. ";
      } else
        teks +=
          "belum ada titik dengan waktu ≥ 1 ms untuk menghitung faktor tumbuh secara andal; jalankan sampai n ≥ 18. ";
      if (c != null)
        teks +=
          "Konstanta hasil fitting c ≈ <b>" +
          fmtSig(c * 1e6, 3) +
          " ns per langkah</b>.";
      li.push(teks);
    });

    if (state.algos.length === 2) {
      const rasio = [];
      state.daftarN.forEach(function (n) {
        const ti = nilai(n, "iteratif"),
          tr = nilai(n, "rekursif");
        if (ti && tr && ti >= 1) rasio.push(tr / ti);
      });
      if (rasio.length) {
        const s = rasio.slice().sort(function (a, b) {
          return a - b;
        });
        const med = s[s.length >> 1];
        const lebih = med > 1 ? "lebih lambat" : "lebih cepat";
        const kali = med > 1 ? med : 1 / med;
        li.push(
          "Untuk n dengan waktu ≥ 1 ms, rekursif secara median <b>" +
            fmtSig(kali, 3) +
            "× " +
            lebih +
            "</b> daripada iteratif " +
            "(rasio rekursif ÷ iteratif berkisar " +
            fmtSig(s[0], 3) +
            "× sampai " +
            fmtSig(s[s.length - 1], 3) +
            "× pada " +
            s.length +
            " titik). " +
            "Karena keduanya Θ(2ⁿ), selisih ini berasal dari konstanta, bukan dari kelas kompleksitas: overhead pemanggilan fungsi rekursif dibandingkan biaya cek paritas dan perbandingan puncak tiang pada versi iteratif. " +
            "Rasio ini tidak ikut tumbuh secara eksponensial ketika n naik.",
        );
      }
    }

    const cAll = state.algos.map(fitKonstanta).filter(function (c) {
      return c != null;
    });
    if (cAll.length) {
      const c = Math.min.apply(null, cAll);
      li.push(
        "Ekstrapolasi dengan konstanta tercepat: n = 30 ≈ " +
          fmtDurasi(c * langkah(30)) +
          ", n = 40 ≈ " +
          fmtDurasi(c * langkah(40)) +
          ", n = 64 ≈ " +
          fmtDurasi(c * langkah(64)) +
          ". Inilah sebabnya ukuran input untuk Θ(2ⁿ) tidak bisa mencapai ratusan, apalagi ribuan.",
      );
    }
    li.push(
      "Jumlah langkah untuk n tertentu selalu 2ⁿ−1, berapa pun susunan awalnya. Jadi kasus terbaik = rata-rata = terburuk = Θ(2ⁿ); variasi pengujian hanya ada pada n.",
    );
    box.innerHTML =
      "<ul>" +
      li
        .map(function (t) {
          return "<li>" + t + "</li>";
        })
        .join("") +
      "</ul>" +
      '<p class="muted" style="margin:8px 0 0">Angka di atas dihitung otomatis dari hasil pengukuran di perangkat ini. Hasil di perangkat atau browser lain bisa berbeda.</p>';
  }

  function buatBarisCSV() {
    const gi = faktorTumbuh("iteratif"),
      gr = faktorTumbuh("rekursif");
    const rows = [
      [
        "n",
        "langkah",
        "iteratif_ms",
        "rekursif_ms",
        "rasio_rekursif_iteratif",
        "faktor_tumbuh_iteratif",
        "faktor_tumbuh_rekursif",
        "valid",
      ],
    ];
    state.daftarN.forEach(function (n, i) {
      const h = state.hasil[n];
      if (!h) return;
      const ti = nilai(n, "iteratif"),
        tr = nilai(n, "rekursif");
      const v = Object.keys(h).every(function (k) {
        return h[k].valid;
      });
      rows.push([
        n,
        langkah(n),
        ti ?? "",
        tr ?? "",
        ti && tr ? tr / ti : "",
        gi[i] ?? "",
        gr[i] ?? "",
        v,
      ]);
    });
    return rows;
  }
  function unduhCSV() {
    const csv = buatBarisCSV()
      .map(function (r) {
        return r.join(",");
      })
      .join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "hasil_benchmark_hanoi.csv";
    a.click();
    setTimeout(function () {
      URL.revokeObjectURL(a.href);
    }, 1000);
  }

  function salinTabel() {
    const txt = buatBarisCSV()
      .map(function (r) {
        return r.join("\t");
      })
      .join("\n");
    const b = $("btn-copy");
    navigator.clipboard
      .writeText(txt)
      .then(function () {
        b.textContent = "Tersalin ✓";
        setTimeout(function () {
          b.textContent = "Salin tabel";
        }, 1500);
      })
      .catch(function () {
        b.textContent = "Gagal menyalin";
      });
  }

  document.querySelectorAll("nav.tabs button").forEach(function (b) {
    b.addEventListener("click", function () {
      document.querySelectorAll("nav.tabs button").forEach(function (x) {
        x.setAttribute("aria-selected", x === b);
      });
      document.querySelectorAll(".panel").forEach(function (p) {
        p.hidden = p.id !== "tab-" + b.dataset.tab;
      });
      if (b.dataset.tab === "benchmark") renderGrafik();
      if (b.dataset.tab === "visual" && window.VisualHanoi)
        window.VisualHanoi.gambar();
    });
  });
  document.querySelectorAll("input[name=mode]").forEach(function (r) {
    r.addEventListener("change", function () {
      const daftar =
        document.querySelector("input[name=mode]:checked").value === "daftar";
      $("range-fields").hidden = daftar;
      $("list-fields").hidden = !daftar;
      perbaruiInfo();
    });
  });
  document.querySelectorAll(".chip").forEach(function (c) {
    c.addEventListener("click", function () {
      if (c.dataset.preset) {
        const p = c.dataset.preset.split(",");
        $("mode-range").checked = true;
        $("n-awal").value = p[0];
        $("n-akhir").value = p[1];
        $("n-step").value = p[2];
      } else {
        $("mode-list").checked = true;
        $("n-list").value = c.dataset.list.split(",").join(", ");
      }
      $("mode-range").dispatchEvent(new Event("change"));
    });
  });
  ["n-awal", "n-akhir", "n-step", "n-list", "ulangan"].forEach(function (id) {
    $(id).addEventListener("input", perbaruiInfo);
  });
  document.querySelectorAll("input[name=algo]").forEach(function (r) {
    r.addEventListener("change", perbaruiInfo);
  });
  document
    .querySelectorAll("input[name=view], input[name=scale]")
    .forEach(function (r) {
      r.addEventListener("change", renderGrafik);
    });
  $("theory").addEventListener("change", renderGrafik);
  $("btn-run").addEventListener("click", mulai);
  $("btn-stop").addEventListener("click", batal);
  $("btn-csv").addEventListener("click", unduhCSV);
  $("btn-copy").addEventListener("click", salinTabel);
  let rt;
  window.addEventListener("resize", function () {
    clearTimeout(rt);
    rt = setTimeout(renderGrafik, 120);
  });

  perbaruiInfo();
})();
