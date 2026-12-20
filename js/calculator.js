/* מחשבון ריבית דריבית מונפש.
   הנחות: הפקדה בסוף כל חודש, ריבית חודשית אפקטיבית, דמי ניהול מנוכים מהתשואה השנתית.
   המחשבון להמחשה בלבד – אינו תחזית ואינו מבטיח תשואה. */
(function () {
  const $ = (id) => document.getElementById(id);
  const svg = $("calc-chart");
  if (!svg) return;
  const nf = new Intl.NumberFormat("he-IL", { maximumFractionDigits: 0 });
  const money = (v) => nf.format(Math.round(v)) + " ₪";
  const short = (v) => v >= 1e6 ? "₪" + (v / 1e6).toFixed(v >= 1e7 ? 0 : 1) + "M" : v >= 1e3 ? "₪" + Math.round(v / 1e3) + "K" : "₪" + Math.round(v);
  const still = () => document.documentElement.classList.contains("a11y-still") || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const W = 640, H = 320, L = 58, R = 12, T = 12, B = 30;
  let state = null, raf = 0, shown = { final: 0, dep: 0, gain: 0 };

  const clampNum = (el, lo, hi) => Math.min(hi, Math.max(lo, parseFloat(el.value) || 0));

  function simulate(p0, pm, rate, years) {
    const r = Math.pow(1 + rate / 100, 1 / 12) - 1;
    let bal = p0, dep = p0; const rows = [{ y: 0, dep, bal }];
    for (let m = 1; m <= years * 12; m++) {
      bal = bal * (1 + r) + pm; dep += pm;
      if (m % 12 === 0) rows.push({ y: m / 12, dep, bal });
    }
    return rows;
  }

  function read() {
    const p0 = clampNum($("calc-initial"), 0, 1e7), pm = clampNum($("calc-monthly"), 0, 1e6);
    const rate = parseFloat($("calc-rate").value), years = parseInt($("calc-years").value, 10), fee = parseFloat($("calc-fee").value);
    $("rate-out").textContent = rate.toFixed(1) + "%"; $("years-out").textContent = years + " שנים"; $("fee-out").textContent = fee.toFixed(1) + "%";
    const net = simulate(p0, pm, rate - fee, years);
    const gross = simulate(p0, pm, rate, years);
    return { rows: net, feeCost: gross[gross.length - 1].bal - net[net.length - 1].bal, fee, years };
  }

  function draw(progress) {
    const rows = state.rows, n = rows.length - 1, max = Math.max(rows[n].bal, 1) * 1.05;
    const X = (y) => L + (y / Math.max(n, 1)) * (W - L - R), Y = (v) => T + (1 - v / max) * (H - T - B);
    let g = "";
    for (let i = 0; i <= 4; i++) { const v = (max / 4) * i, y = Y(v); g += `<line class="grid-l" x1="${L}" x2="${W - R}" y1="${y}" y2="${y}"/><text x="${L - 8}" y="${y + 4}" text-anchor="end">${short(v)}</text>`; }
    const step = n > 20 ? 5 : n > 10 ? 2 : 1;
    for (let y = 0; y <= n; y += step) g += `<text x="${X(y)}" y="${H - 8}" text-anchor="middle">${y}</text>`;
    g += `<text x="${W - R}" y="${H - 8}" text-anchor="end" style="opacity:.0">.</text>`;
    const top = rows.map((r) => `${X(r.y)},${Y(r.bal)}`), mid = rows.map((r) => `${X(r.y)},${Y(r.dep)}`);
    const base = `${X(n)},${Y(0)} ${X(0)},${Y(0)}`;
    const areaDep = `<polygon fill="var(--c3)" opacity=".85" points="${mid.join(" ")} ${base}"/>`;
    const areaGain = `<polygon fill="var(--c1)" points="${top.join(" ")} ${mid.slice().reverse().join(" ")}"/>`;
    const line = `<polyline fill="none" stroke="#e7d3a4" stroke-width="2.5" stroke-linejoin="round" points="${top.join(" ")}"/>`;
    const dot = `<circle cx="${X(n)}" cy="${Y(rows[n].bal)}" r="5" fill="#e7d3a4"/>`;
    svg.innerHTML = `<defs><clipPath id="calc-clip"><rect x="0" y="0" width="${(W * progress).toFixed(1)}" height="${H}"/></clipPath></defs>` + g +
      `<g clip-path="url(#calc-clip)">${areaDep}${areaGain}${line}${progress >= 1 ? dot : ""}</g><line id="calc-cursor" class="grid-l" y1="${T}" y2="${H - B}" x1="-10" x2="-10" stroke="#fff"/>`;
    svg._X = X; svg._n = n;
  }

  function countTo(el, from, to, ms, key) {
    if (still() || ms === 0) { el.textContent = money(to); shown[key] = to; return; }
    const t0 = performance.now();
    (function tick(t) {
      const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3);
      el.textContent = money(from + (to - from) * e);
      if (k < 1) requestAnimationFrame(tick); else shown[key] = to;
    })(t0);
  }

  function table() {
    $("calc-table").innerHTML = state.rows.map((r) => `<tr><td>${r.y}</td><td>${money(r.dep)}</td><td>${money(r.bal - r.dep)}</td><td>${money(r.bal)}</td></tr>`).join("");
  }

  function summary(animate) {
    const last = state.rows[state.rows.length - 1], gain = last.bal - last.dep, ms = animate ? 700 : 0;
    countTo($("res-final"), shown.final, last.bal, ms, "final"); countTo($("res-dep"), shown.dep, last.dep, ms, "dep"); countTo($("res-gain"), shown.gain, gain, ms, "gain");
    $("res-fee").textContent = state.fee > 0
      ? `דמי ניהול של ${state.fee.toFixed(1)}% בשנה "אוכלים" כ-${money(state.feeCost)} לאורך ${state.years} השנים האלה. זו הסיבה שבודקים עמלות לפני שפותחים חשבון.`
      : "בלי דמי ניהול – כל התשואה (בהנחת המחשבון) נשארת אצלך.";
    $("calc-sum").textContent = `אחרי ${state.years} שנים: הפקדת ${money(last.dep)}, והצבירה בהמחשה היא ${money(last.bal)}, מזה ${money(gain)} מתשואה.`;
  }

  function play(animated) {
    cancelAnimationFrame(raf);
    if (!animated || still()) { draw(1); return; }
    const t0 = performance.now(), ms = 1800;
    (function frame(t) {
      const k = Math.min(1, (t - t0) / ms); draw(1 - Math.pow(1 - k, 3));
      if (k < 1) raf = requestAnimationFrame(frame);
    })(t0);
  }

  function update(animateChart, animateNumbers) { state = read(); table(); summary(animateNumbers); play(animateChart); }

  // קריאת ערכים מעל הגרף (עכבר/מגע)
  svg.addEventListener("pointermove", (e) => {
    if (!state || !svg._X) return;
    const box = svg.getBoundingClientRect(), x = ((e.clientX - box.left) / box.width) * W;
    const y = Math.round(((x - L) / (W - L - R)) * svg._n), r = state.rows[Math.min(svg._n, Math.max(0, y))];
    $("calc-cursor").setAttribute("x1", svg._X(r.y)); $("calc-cursor").setAttribute("x2", svg._X(r.y));
    $("calc-readout").textContent = `שנה ${r.y}: הפקדות ${money(r.dep)} · סה"כ ${money(r.bal)}`;
  });
  svg.addEventListener("pointerleave", () => { $("calc-cursor") && $("calc-cursor").setAttribute("x1", -10); $("calc-cursor") && $("calc-cursor").setAttribute("x2", -10); });

  ["calc-initial", "calc-monthly", "calc-rate", "calc-years", "calc-fee"].forEach((id) => {
    $(id).addEventListener("input", () => update(false, false));
    $(id).addEventListener("change", () => update(true, true));
  });
  $("calc-replay").addEventListener("click", () => update(true, true));

  /* שלב ראשון: מזינים נתונים. הגרף נפתח רק אחרי לחיצה על "חשב". */
  const go = $("calc-go"), box = $("calc-result");
  update(false, false); draw(0);
  go.addEventListener("click", () => {
    const first = box.hidden;
    box.hidden = false; go.setAttribute("aria-expanded", "true"); go.textContent = "חשב שוב";
    update(true, true);
    if (first) box.scrollIntoView({ behavior: still() ? "auto" : "smooth", block: "nearest" });
  });
})();
