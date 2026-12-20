/* רקע הגיבור: נרות יפניים שעולים וזזים, ירוק לעלייה ואדום לירידה.
   קנבס בלבד, בלי ספריות. נעצר מחוץ למסך, בלשונית רקע, בהעדפת "הפחתת תנועה"
   ובמצב "עצירת אנימציות" (ואז מוצג פריים סטטי). */
(function () {
  const host = document.querySelector(".hero");
  if (!host) return;
  const cv = document.createElement("canvas");
  cv.className = "hero-canvas"; cv.setAttribute("aria-hidden", "true");
  host.prepend(cv);
  const ctx = cv.getContext("2d"); if (!ctx) return;
  const root = document.documentElement;
  const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches || root.classList.contains("a11y-still");
  const rnd = () => Math.random();
  const gauss = () => (rnd() + rnd() + rnd() - 1.5) * 1.15;
  const UP = "63,214,138", DOWN = "255,107,107";
  const LAYERS = [
    { step: 11, body: 6, speed: 12, alpha: .10, vol: 1, win: 0 },
    { step: 20, body: 12, speed: 26, alpha: .34, vol: 1, win: 0 },
  ];
  let W = 0, H = 0, dpr = 1, running = false, visible = true, last = 0, raf = 0;

  function Gen() { this.p = 100; this.regime = 1; this.left = 30; }
  Gen.prototype.next = function () {
    if (--this.left <= 0) { this.regime = this.regime > 0 ? -1 : 1; this.left = this.regime > 0 ? 22 + rnd() * 30 : 4 + rnd() * 9; }
    const o = this.p, c = o + this.regime * .55 + gauss() * 1.6;
    const h = Math.max(o, c) + rnd() * 1.4, l = Math.min(o, c) - rnd() * 1.4;
    this.p = c; return { o, c, h, l };
  };
  function init() {
    const r = host.getBoundingClientRect();
    W = Math.max(1, r.width); H = Math.max(1, r.height); dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    LAYERS.forEach((L) => {
      L.gen = new Gen(); L.off = 0; L.c = [];
      const n = Math.ceil(W / L.step) + 3;
      for (let i = 0; i < n; i++) L.c.push(L.gen.next());
      L.lo = Math.min(...L.c.map((k) => k.l)); L.hi = Math.max(...L.c.map((k) => k.h));
    });
  }
  function scaleOf(L) {
    let lo = Infinity, hi = -Infinity;
    L.c.forEach((k) => { if (k.l < lo) lo = k.l; if (k.h > hi) hi = k.h; });
    L.lo += (lo - L.lo) * .06; L.hi += (hi - L.hi) * .06;
  }
  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(143,213,172,.06)"; ctx.lineWidth = 1;
    for (let i = 1; i < 5; i++) { const y = Math.round(H * i / 5) + .5; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    LAYERS.forEach((L, li) => {
      const top = H * (li ? .16 : .1), bot = H * (li ? .9 : .94), span = Math.max(1, L.hi - L.lo);
      const Y = (v) => bot - ((v - L.lo) / span) * (bot - top);
      const prog = Math.min(1, L.off / L.step), n = L.c.length;
      for (let i = 0; i < n; i++) {
        let k = L.c[i];
        if (i === n - 1) { const c = k.o + (k.c - k.o) * prog; k = { o: k.o, c, h: Math.max(k.o, c) + (k.h - Math.max(k.o, k.c)) * prog, l: Math.min(k.o, c) - (Math.min(k.o, k.c) - k.l) * prog }; }
        const x = i * L.step - L.off + L.step / 2, up = k.c >= k.o, col = up ? UP : DOWN;
        ctx.strokeStyle = `rgba(${col},${L.alpha})`; ctx.fillStyle = `rgba(${col},${L.alpha})`; ctx.lineWidth = li ? 2 : 1;
        ctx.beginPath(); ctx.moveTo(x, Y(k.h)); ctx.lineTo(x, Y(k.l)); ctx.stroke();
        const y1 = Y(Math.max(k.o, k.c)), y2 = Y(Math.min(k.o, k.c));
        ctx.fillRect(x - L.body / 2, y1, L.body, Math.max(2, y2 - y1));
      }
      if (li) {
        const k = L.c[n - 1], c = k.o + (k.c - k.o) * prog, y = Y(c), x = (n - 1) * L.step - L.off + L.step / 2;
        ctx.setLineDash([4, 6]); ctx.strokeStyle = "rgba(230,193,90,.38)"; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(x, y); ctx.stroke(); ctx.setLineDash([]);
        ctx.beginPath(); ctx.arc(x, y, 3.5, 0, 6.3); ctx.fillStyle = "#e6c15a"; ctx.fill();
        ctx.beginPath(); ctx.arc(x, y, 9, 0, 6.3); ctx.strokeStyle = "rgba(230,193,90,.35)"; ctx.lineWidth = 1.5; ctx.stroke();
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
      while (L.off >= L.step) { L.off -= L.step; L.c.shift(); L.c.push(L.gen.next()); }
      scaleOf(L);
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
