/* רקע הגיבור: קווי שוק שנמשכים לאורך המסך. קנבס בלבד, בלי ספריות.
   נעצר מחוץ למסך, בלשונית רקע, בהעדפת "הפחתת תנועה" ובמצב "עצירת אנימציות" (ואז מוצג פריים סטטי). */
(function () {
  const host = document.querySelector(".hero");
  if (!host || !host.getContext && !host.querySelector) return;
  const cv = document.createElement("canvas");
  cv.className = "hero-canvas"; cv.setAttribute("aria-hidden", "true");
  host.prepend(cv);
  const ctx = cv.getContext("2d"); if (!ctx) return;
  const root = document.documentElement;
  const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches || root.classList.contains("a11y-still");
  const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) * 1.15;
  const LAYERS = [
    { vol: .035, speed: 14, alpha: .10, w: 1, base: .62, fill: false },
    { vol: .05, speed: 24, alpha: .17, w: 1.4, base: .52, fill: false },
    { vol: .07, speed: 40, alpha: .42, w: 2.2, base: .44, fill: true },
  ];
  const STEP = 14;
  let W = 0, H = 0, dpr = 1, running = false, visible = true, last = 0, raf = 0;
  function init() {
    const r = host.getBoundingClientRect();
    W = Math.max(1, r.width); H = Math.max(1, r.height); dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    LAYERS.forEach((L) => {
      L.pts = []; L.off = 0; let y = L.base;
      const n = Math.ceil(W / STEP) + 4;
      for (let i = 0; i < n; i++) { y += (L.base - y) * .03 + gauss() * L.vol * .5 + .0012; L.pts.push(y); }
    });
  }
  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(143,213,172,.06)"; ctx.lineWidth = 1;
    for (let i = 1; i < 5; i++) { const y = Math.round(H * i / 5) + .5; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    LAYERS.forEach((L) => {
      const p = L.pts;
      ctx.beginPath();
      p.forEach((v, i) => { const x = i * STEP - L.off, y = v * H; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
      ctx.lineJoin = "round"; ctx.lineWidth = L.w; ctx.strokeStyle = `rgba(143,213,172,${L.alpha})`; ctx.stroke();
      if (L.fill) {
        ctx.lineTo((p.length - 1) * STEP - L.off, H); ctx.lineTo(-L.off, H); ctx.closePath();
        const g = ctx.createLinearGradient(0, H * .3, 0, H); g.addColorStop(0, "rgba(143,213,172,.16)"); g.addColorStop(1, "rgba(143,213,172,0)");
        ctx.fillStyle = g; ctx.fill();
        const i = p.length - 3, x = i * STEP - L.off, y = p[i] * H;
        ctx.beginPath(); ctx.arc(x, y, 3.2, 0, 6.3); ctx.fillStyle = "#e6c15a"; ctx.fill();
        ctx.beginPath(); ctx.arc(x, y, 8, 0, 6.3); ctx.strokeStyle = "rgba(230,193,90,.35)"; ctx.lineWidth = 1.5; ctx.stroke();
      }
    });
  }
  function tick(t) {
    raf = 0; if (!running) return;
    raf = requestAnimationFrame(tick);
    if (t - last < 33) return;
    const dt = Math.min((t - last) / 1000, .1); last = t;
    LAYERS.forEach((L) => {
      L.off += L.speed * dt;
      while (L.off >= STEP) { L.off -= STEP; L.pts.shift(); const y = L.pts[L.pts.length - 1]; L.pts.push(Math.min(.85, Math.max(.12, y + (L.base - y) * .03 + gauss() * L.vol * .5 + .0012))); }
    });
    draw();
  }
  function update() {
    const go = visible && !document.hidden && !still();
    if (go && !running) { running = true; last = performance.now(); raf = requestAnimationFrame(tick); }
    else if (!go) { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; draw(); }
  }
  init(); draw();
  new IntersectionObserver((e) => { visible = e[0].isIntersecting; update(); }).observe(host);
  document.addEventListener("visibilitychange", update);
  new MutationObserver(update).observe(root, { attributes: true, attributeFilter: ["class"] });
  let rt; window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { init(); draw(); }, 200); });
  update();
})();
