/*
 * visual.js — Animasi Menara Hanoi untuk n kecil (1–8).
 * Langkah diambil dari fungsi hanoiIteratif / hanoiRekursif yang sama
 * dengan yang di-benchmark (dengan log langkah diaktifkan).
 */
(function () {
  const $ = function (id) { return document.getElementById(id); };
  const NAMA_TIANG = ['A', 'B', 'C'];
  const WARNA = ['#84b9f3', '#6aabf1', '#519ced', '#338ced', '#257de0', '#2370cd', '#1b64be', '#1757ac'];
  const NS = 'http://www.w3.org/2000/svg';
  const v = { n: 3, algo: 'iteratif', log: [], idx: 0, timer: null };

  function siapkan() {
    berhenti();
    v.n = parseInt($('v-n').value, 10);
    v.algo = document.querySelector('input[name=valgo]:checked').value;
    v.log = [];
    (v.algo === 'iteratif' ? hanoiIteratif : hanoiRekursif)(v.n, v.log);
    v.idx = 0;
    $('v-moves').innerHTML = v.log.map(function (m, i) {
      return '<div data-i="' + i + '">' + String(i + 1).padStart(3, ' ') + '. piringan ' + m[0] + ': ' + NAMA_TIANG[m[1]] + ' → ' + NAMA_TIANG[m[2]] + '</div>';
    }).join('');
    $('v-note').textContent = 'Urutan langkah iteratif dan rekursif identik, karena solusi optimal Menara Hanoi hanya ada satu. ' +
      'Yang berbeda adalah cara menghasilkannya. Rekursif memakai tumpukan pemanggilan fungsi sedalam n = ' + v.n + '. ' +
      'Iteratif memakai satu perulangan sebanyak 2ⁿ−1 = ' + v.log.length + ' kali dengan aturan paritas.';
    gambar();
  }

  function tiangSaatIni() {
    const t = buatTiang(v.n);
    for (let i = 0; i < v.idx; i++) { const m = v.log[i]; t[m[2]].push(t[m[1]].pop()); }
    return t;
  }

  function gambar() {
    const stage = $('stage');
    const W = 600, H = 260, base = 220, poleH = 170, diskH = 18;
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Posisi piringan Menara Hanoi');
    function el(tag, a) { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); svg.appendChild(e); return e; }
    el('rect', { x: 20, y: base, width: W - 40, height: 8, rx: 4, style: 'fill:var(--border)' });
    const t = tiangSaatIni();
    const last = v.idx > 0 ? v.log[v.idx - 1] : null;
    for (let p = 0; p < 3; p++) {
      const cx = 110 + p * 190;
      el('rect', { x: cx - 4, y: base - poleH, width: 8, height: poleH, rx: 4, style: 'fill:var(--border)' });
      const lab = el('text', { x: cx, y: H - 8, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 600, style: 'fill:var(--text-secondary)' });
      lab.textContent = NAMA_TIANG[p];
      t[p].forEach(function (d, i) {
        const w = 34 + d * 18;
        const y = base - (i + 1) * (diskH + 2);
        const isLast = last && last[0] === d && i === t[p].length - 1;
        el('rect', { x: cx - w / 2, y: y, width: w, height: diskH, rx: 5, fill: WARNA[d - 1],
          style: isLast ? 'stroke:var(--text-primary)' : 'stroke:var(--surface-1)', 'stroke-width': 2 });
        const tx = el('text', { x: cx, y: y + 13, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 600, fill: d >= 4 ? '#ffffff' : '#0e3d7e' });
        tx.textContent = d;
      });
    }
    stage.innerHTML = '';
    stage.appendChild(svg);

    const total = v.log.length;
    $('v-counter').innerHTML = 'Langkah <b>' + v.idx + '</b> dari <b>' + total + '</b>' +
      (last ? ' · terakhir: piringan ' + last[0] + ' dari ' + NAMA_TIANG[last[1]] + ' ke ' + NAMA_TIANG[last[2]] : '') +
      (v.idx === total ? ' · <b>selesai</b>' : '');
    document.querySelectorAll('#v-moves div').forEach(function (d) {
      const i = parseInt(d.dataset.i, 10);
      d.className = i === v.idx - 1 ? 'cur' : i < v.idx ? 'done' : '';
    });
    const cur = document.querySelector('#v-moves div.cur');
    if (cur) {
      const box = $('v-moves');
      if (cur.offsetTop < box.scrollTop || cur.offsetTop > box.scrollTop + box.clientHeight - 30) box.scrollTop = cur.offsetTop - 60;
    } else $('v-moves').scrollTop = 0;
    $('v-prev').disabled = v.idx === 0;
    $('v-next').disabled = v.idx === total;
  }

  function maju() { if (v.idx < v.log.length) { v.idx++; gambar(); } if (v.idx >= v.log.length) berhenti(); }
  function mundur() { if (v.idx > 0) { v.idx--; gambar(); } }
  function interval() { return 1100 - parseInt($('v-speed').value, 10) * 100; }
  function putar() {
    if (v.timer) { berhenti(); return; }
    if (v.idx >= v.log.length) { v.idx = 0; gambar(); }
    $('v-play').textContent = 'Jeda';
    v.timer = setInterval(maju, interval());
  }
  function berhenti() {
    if (v.timer) clearInterval(v.timer);
    v.timer = null;
    $('v-play').textContent = 'Putar';
  }

  $('v-n').addEventListener('change', siapkan);
  document.querySelectorAll('input[name=valgo]').forEach(function (r) { r.addEventListener('change', siapkan); });
  $('v-play').addEventListener('click', putar);
  $('v-next').addEventListener('click', function () { berhenti(); maju(); });
  $('v-prev').addEventListener('click', function () { berhenti(); mundur(); });
  $('v-reset').addEventListener('click', function () { berhenti(); v.idx = 0; gambar(); });
  $('v-speed').addEventListener('input', function () { if (v.timer) { clearInterval(v.timer); v.timer = setInterval(maju, interval()); } });

  siapkan();
  window.VisualHanoi = { gambar: gambar };
})();
