const SVGNS = "http://www.w3.org/2000/svg";

function el(tag, attrs, parent) {
  const e = document.createElementNS(SVGNS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}

function niceStep(range, target) {
  const raw = range / target;
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  const f = raw / p;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
}

/**
 * @param {HTMLElement} box   wadah grafik (position: relative)
 * @param {HTMLElement} tip   elemen tooltip
 * @param {object} cfg
 *   xs: number[]                      nilai sumbu x (n)
 *   series: [{label, color, values, dashed?, hideInTooltip?}]
 *   yLog: boolean, yTitle: string, xTitle: string
 *   ref: {y:number, label:string} | null
 *   fmtY: (v)=>string, fmtTip: (v)=>string
 */
function renderLineChart(box, tip, cfg) {
  box.querySelectorAll("svg").forEach(function (s) {
    s.remove();
  });
  tip.style.display = "none";
  const W = Math.max(320, box.clientWidth);
  const H = W < 560 ? 280 : 340;
  const m = { l: 66, r: W < 560 ? 16 : 92, t: 14, b: 46 };
  const pw = W - m.l - m.r,
    ph = H - m.t - m.b;
  const xs = cfg.xs;

  let vals = [];
  cfg.series.forEach(function (s) {
    s.values.forEach(function (v) {
      if (v != null && isFinite(v) && (!cfg.yLog || v > 0)) vals.push(v);
    });
  });
  if (cfg.ref) vals.push(cfg.ref.y);
  if (!vals.length) return;
  let yMin,
    yMax,
    yTicks = [],
    yS;
  if (cfg.yLog) {
    yMin = Math.floor(Math.log10(Math.min.apply(null, vals)));
    yMax = Math.ceil(Math.log10(Math.max.apply(null, vals)));
    if (yMax === yMin) yMax++;
    const every = Math.ceil((yMax - yMin + 1) / 8);
    for (let p = yMin; p <= yMax; p += every) yTicks.push(Math.pow(10, p));
    yS = function (v) {
      return m.t + ph - ((Math.log10(v) - yMin) / (yMax - yMin)) * ph;
    };
  } else {
    yMin = 0;
    const mx = Math.max.apply(null, vals);
    const st = niceStep(mx || 1, 5);
    yMax = Math.ceil(mx / st) * st || st;
    for (let v = 0; v <= yMax + 1e-12; v += st) yTicks.push(v);
    yS = function (v) {
      return m.t + ph - ((v - yMin) / (yMax - yMin)) * ph;
    };
  }
  const xMin = Math.min.apply(null, xs),
    xMax = Math.max.apply(null, xs);
  const xPad = xMin === xMax ? 1 : 0;
  const xS = function (x) {
    return m.l + ((x - (xMin - xPad)) / (xMax + xPad - (xMin - xPad))) * pw;
  };

  const svg = el("svg", {
    viewBox: "0 0 " + W + " " + H,
    role: "img",
    "aria-label": cfg.aria || "Grafik",
  });
  box.appendChild(svg);

  const g = el("g", {}, svg);
  yTicks.forEach(function (v) {
    const y = yS(v);
    el(
      "line",
      {
        x1: m.l,
        x2: m.l + pw,
        y1: y,
        y2: y,
        style: "stroke:var(--grid)",
        "stroke-width": 1,
      },
      g,
    );
    const t = el(
      "text",
      {
        x: m.l - 8,
        y: y + 4,
        "text-anchor": "end",
        "font-size": 11,
        style: "fill:var(--text-muted)",
      },
      g,
    );
    t.textContent = cfg.fmtY(v);
  });

  el(
    "line",
    {
      x1: m.l,
      x2: m.l + pw,
      y1: m.t + ph,
      y2: m.t + ph,
      style: "stroke:var(--text-muted)",
      "stroke-width": 1,
    },
    g,
  );
  let xTicks = xs;
  if (xs.length > 14) {
    const st = Math.max(1, Math.round(niceStep(xMax - xMin, 10)));
    xTicks = [];
    for (let v = Math.ceil(xMin / st) * st; v <= xMax; v += st) xTicks.push(v);
  }
  xTicks.forEach(function (v) {
    const t = el(
      "text",
      {
        x: xS(v),
        y: m.t + ph + 18,
        "text-anchor": "middle",
        "font-size": 11,
        style: "fill:var(--text-muted)",
      },
      g,
    );
    t.textContent = v;
  });
  const xt = el(
    "text",
    {
      x: m.l + pw / 2,
      y: H - 6,
      "text-anchor": "middle",
      "font-size": 12,
      style: "fill:var(--text-secondary)",
    },
    g,
  );
  xt.textContent = cfg.xTitle;
  const yt = el(
    "text",
    {
      x: 14,
      y: m.t + ph / 2,
      "text-anchor": "middle",
      "font-size": 12,
      transform: "rotate(-90 14 " + (m.t + ph / 2) + ")",
      style: "fill:var(--text-secondary)",
    },
    g,
  );
  yt.textContent = cfg.yTitle;

  if (cfg.ref) {
    const y = yS(cfg.ref.y);
    el(
      "line",
      {
        x1: m.l,
        x2: m.l + pw,
        y1: y,
        y2: y,
        style: "stroke:var(--ref)",
        "stroke-width": 1.5,
        "stroke-dasharray": "5 4",
      },
      svg,
    );
    const t = el(
      "text",
      {
        x: m.l + 6,
        y: y - 6,
        "text-anchor": "start",
        "font-size": 11,
        style: "fill:var(--text-secondary)",
      },
      svg,
    );
    t.textContent = cfg.ref.label;
  }

  const showMarkers = xs.length <= 32;
  const ends = [];
  cfg.series.forEach(function (s) {
    let d = "",
      pen = false;
    s.values.forEach(function (v, i) {
      if (v == null || !isFinite(v) || (cfg.yLog && v <= 0)) {
        pen = false;
        return;
      }
      d += (pen ? "L" : "M") + xS(xs[i]).toFixed(1) + " " + yS(v).toFixed(1);
      pen = true;
    });
    if (!d) return;
    el(
      "path",
      {
        d: d,
        fill: "none",
        style: "stroke:" + s.color,
        "stroke-width": s.dashed ? 1.5 : 2,
        "stroke-dasharray": s.dashed ? "6 4" : "none",
        "stroke-linejoin": "round",
        "stroke-linecap": "round",
        opacity: s.dashed ? 0.75 : 1,
      },
      svg,
    );
    if (showMarkers && !s.dashed) {
      s.values.forEach(function (v, i) {
        if (v == null || !isFinite(v) || (cfg.yLog && v <= 0)) return;
        el(
          "circle",
          {
            cx: xS(xs[i]),
            cy: yS(v),
            r: 4,
            style: "fill:" + s.color + ";stroke:var(--surface-1)",
            "stroke-width": 2,
          },
          svg,
        );
      });
    }
    if (!s.dashed) {
      for (let i = s.values.length - 1; i >= 0; i--) {
        const v = s.values[i];
        if (v != null && isFinite(v) && (!cfg.yLog || v > 0)) {
          ends.push({ y: yS(v), x: xS(xs[i]), label: s.label });
          break;
        }
      }
    }
  });

  if (W >= 560) {
    ends.sort(function (a, b) {
      return a.y - b.y;
    });
    let tooClose = false;
    for (let i = 1; i < ends.length; i++)
      if (ends[i].y - ends[i - 1].y < 15) tooClose = true;
    if (!tooClose)
      ends.forEach(function (e) {
        const t = el(
          "text",
          {
            x: e.x + 10,
            y: e.y + 4,
            "font-size": 12,
            "font-weight": 600,
            style: "fill:var(--text-primary)",
          },
          svg,
        );
        t.textContent = e.label;
      });
  }

  const cross = el(
    "line",
    {
      y1: m.t,
      y2: m.t + ph,
      style: "stroke:var(--text-muted)",
      "stroke-width": 1,
      visibility: "hidden",
    },
    svg,
  );
  const hl = cfg.series
    .filter(function (s) {
      return !s.dashed;
    })
    .map(function (s) {
      return el(
        "circle",
        {
          r: 6,
          style: "fill:" + s.color + ";stroke:var(--surface-1)",
          "stroke-width": 2,
          visibility: "hidden",
        },
        svg,
      );
    });
  const hit = el(
    "rect",
    {
      x: m.l,
      y: m.t,
      width: pw,
      height: ph,
      fill: "transparent",
      style: "cursor:crosshair",
    },
    svg,
  );

  function move(ev) {
    const r = svg.getBoundingClientRect();
    const sx = (ev.clientX - r.left) * (W / r.width);
    let best = 0,
      bd = Infinity;
    xs.forEach(function (x, i) {
      const d = Math.abs(xS(x) - sx);
      if (d < bd) {
        bd = d;
        best = i;
      }
    });
    const cx = xS(xs[best]);
    cross.setAttribute("x1", cx);
    cross.setAttribute("x2", cx);
    cross.setAttribute("visibility", "visible");
    let html =
      '<div class="t">' +
      cfg.xTitle.split(" ")[0] +
      " " +
      xs[best] +
      (cfg.tipExtra ? cfg.tipExtra(best) : "") +
      "</div>";
    let k = 0;
    cfg.series.forEach(function (s) {
      const v = s.values[best];
      if (!s.dashed) {
        const c = hl[k++];
        if (v != null && isFinite(v) && (!cfg.yLog || v > 0)) {
          c.setAttribute("cx", cx);
          c.setAttribute("cy", yS(v));
          c.setAttribute("visibility", "visible");
        } else c.setAttribute("visibility", "hidden");
      }
      if (s.hideInTooltip) return;
      html +=
        '<div class="r"><span><i class="dot" style="background:' +
        s.color +
        (s.dashed ? ";opacity:.6" : "") +
        '"></i>' +
        s.label +
        "</span><span>" +
        (v == null || !isFinite(v) ? "—" : cfg.fmtTip(v)) +
        "</span></div>";
    });
    tip.innerHTML = html;
    tip.style.display = "block";
    const bx = box.getBoundingClientRect();
    const px = (cx / W) * r.width + (r.left - bx.left);
    let left = px + 14;
    if (left + tip.offsetWidth > bx.width) left = px - tip.offsetWidth - 14;
    tip.style.left = Math.max(0, left) + "px";
    tip.style.top =
      Math.max(0, ev.clientY - bx.top - tip.offsetHeight / 2) + "px";
  }
  function leave() {
    cross.setAttribute("visibility", "hidden");
    hl.forEach(function (c) {
      c.setAttribute("visibility", "hidden");
    });
    tip.style.display = "none";
  }
  hit.addEventListener("mousemove", move);
  hit.addEventListener("mouseleave", leave);
  hit.addEventListener(
    "touchstart",
    function (e) {
      move(e.touches[0]);
    },
    { passive: true },
  );
  hit.addEventListener(
    "touchmove",
    function (e) {
      move(e.touches[0]);
    },
    { passive: true },
  );
}
