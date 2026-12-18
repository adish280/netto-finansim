/* איורי שוק ההון (SVG מוטבע). קישוט בלבד – הטקסט שלידם נושא את המידע, ולכן aria-hidden. */
(function () {
  const wrap = (inner, vb) => `<svg viewBox="${vb || "0 0 240 160"}" aria-hidden="true" focusable="false">${inner}</svg>`;
  const candle = (x, wt, wb, bt, bh, up, i) =>
    `<g class="rise" style="--i:${i}"><line class="s" x1="${x}" x2="${x}" y1="${wt}" y2="${wb}"/>` +
    `<rect class="${up ? "f1" : "f3"}" x="${x - 9}" y="${bt}" width="18" height="${bh}" rx="2"/></g>`;

  const ART = {
    candles: () => wrap(
      `<line class="s dash" x1="14" x2="226" y1="140" y2="140"/>` +
      candle(34, 92, 132, 100, 26, false, 0) + candle(66, 80, 124, 88, 28, true, 1) +
      candle(98, 70, 112, 84, 20, false, 2) + candle(130, 52, 106, 60, 34, true, 3) +
      candle(162, 40, 82, 48, 24, true, 4) + candle(194, 24, 66, 30, 28, true, 5)),
    line: () => wrap(
      `<path class="s" d="M24 20V134H224"/><path class="s dash" d="M24 100H224"/>` +
      `<path class="g draw" pathLength="1" d="M30 118 L68 96 L96 108 L134 70 L162 80 L200 36"/>` +
      `<circle class="f2 pop" style="--i:0" cx="200" cy="36" r="7"/>`),
    index: () => {
      let c = ""; let i = 0;
      for (let r = 0; r < 3; r++) for (let q = 0; q < 4; q++) {
        c += `<circle class="${(r + q) % 3 === 0 ? "f2" : "f1"} pop" style="--i:${i++ * .3}" cx="${72 + q * 32}" cy="${42 + r * 32}" r="11"/>`;
      }
      return wrap(`<rect class="s" x="48" y="20" width="144" height="110" rx="14"/>` + c + `<path class="s" d="M48 140 H192"/>`);
    },
    seed: () => wrap(
      `<path class="s" d="M60 140 H180"/>` +
      `<path class="g draw" pathLength="1" d="M120 140 C120 110 118 90 122 60"/>` +
      `<path class="f1 rise" style="--i:3" d="M122 78 C150 74 164 58 166 40 C140 40 124 56 122 78Z"/>` +
      `<path class="f2 rise" style="--i:4" d="M120 98 C92 96 78 82 76 66 C102 66 118 80 120 98Z"/>` +
      `<g class="rise" style="--i:5"><rect class="f3" x="150" y="122" width="34" height="8" rx="4"/><rect class="f3" x="150" y="112" width="34" height="8" rx="4"/></g>`),
    shield: () => wrap(
      `<path class="s draw" pathLength="1" d="M120 18 L180 38 V82 C180 112 154 132 120 144 C86 132 60 112 60 82 V38Z"/>` +
      `<path class="g draw" pathLength="1" d="M94 82 L114 102 L148 62"/>`),
    compass: () => wrap(
      `<path class="s" d="M20 140H220"/>` +
      `<g class="rise" style="--i:0"><rect class="f3" x="30" y="112" width="34" height="28"/></g>` +
      `<g class="rise" style="--i:1"><rect class="f3" x="64" y="90" width="34" height="50"/></g>` +
      `<g class="rise" style="--i:2"><rect class="f3" x="98" y="68" width="34" height="72"/></g>` +
      `<g class="rise" style="--i:3"><rect class="f3" x="132" y="46" width="34" height="94"/></g>` +
      `<g class="rise" style="--i:4"><rect class="f1" x="166" y="24" width="34" height="116"/></g>` +
      `<path class="g draw" pathLength="1" d="M38 100 L82 78 L116 56 L150 34 L184 14"/>`)
  };

  // איור הגיבור: נרות שעולים ונושמים, וקו מגמה שנמשך שוב ושוב עם נקודה שרצה עליו
  function hero() {
    const mid = [250, 262, 238, 226, 232, 202, 186, 192, 160, 140, 148, 112];
    const up = [1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1];
    const trend = "M44 270 C110 262 150 232 200 214 S290 186 330 156 S410 84 448 54";
    let c = "";
    mid.forEach((m, i) => {
      const x = 52 + i * 34, h = 22 + (i % 3) * 8;
      c += `<g class="rise" style="--i:${i}"><g class="live" style="--d:${(i * 370) % 2600}ms"><line class="s" x1="${x}" x2="${x}" y1="${m - h - 14}" y2="${m + h + 14}"/>` +
        `<rect class="${up[i] ? "f1" : "f3"}" x="${x - 11}" y="${m - h}" width="22" height="${h * 2}" rx="2"/></g></g>`;
    });
    return `<svg viewBox="0 0 480 340" role="img" aria-label="איור: נרות מסחר שעולים בהדרגה לאורך זמן, וקו מגמה שנמשך לאט כלפי מעלה">` +
      `<line class="s dash" x1="24" x2="470" y1="300" y2="300"/><line class="s dash" x1="24" x2="470" y1="220" y2="220"/><line class="s dash" x1="24" x2="470" y1="140" y2="140"/><line class="s dash" x1="24" x2="470" y1="60" y2="60"/>` +
      `<path class="s" d="M24 20V312H470"/>` + c +
      `<path class="g draw heroline" pathLength="1" style="stroke-width:4" d="${trend}"/>` +
      `<g class="runner" style="offset-path:path('${trend}')"><circle class="ring" r="10"/><circle class="f2" r="8"/></g>` +
      `</svg>`;
  }

  // איור שיחת הכוונה: אדם מרים טלפון
  function person() {
    return `<svg viewBox="0 0 262 270" role="img" aria-label="איור: אדם מרים טלפון נייד, ועל המסך מופיעה הודעה עם סימון וי">` +
      `<ellipse class="f3" cx="110" cy="262" rx="70" ry="6" style="stroke:none;opacity:.5"/>` +
      `<g class="bodybob">` +
      `<path class="f3" d="M62 266 V176 Q62 130 108 130 Q154 130 154 176 V266 Z"/>` +
      `<path class="f1" d="M62 266 V176 Q62 130 108 130 Q154 130 154 176 V266 Z" style="stroke:var(--ink);stroke-width:2.2"/>` +
      `<path class="s" d="M92 130 Q108 150 124 130"/>` +
      `<rect class="f3" x="97" y="104" width="22" height="30" rx="8"/>` +
      `<circle class="f3" cx="108" cy="76" r="30"/>` +
      `<path class="f2" d="M78 72 Q80 40 110 40 Q140 42 138 74 Q124 56 100 58 Q86 60 78 72 Z" style="stroke:var(--ink);stroke-width:2"/>` +
      `<circle cx="98" cy="82" r="2.6" fill="var(--ink)"/><circle cx="120" cy="82" r="2.6" fill="var(--ink)"/>` +
      `<path class="s" d="M99 94 Q109 102 119 94"/>` +
      `<path class="s" d="M70 150 Q60 190 76 214" style="opacity:.6"/>` +
      `<g class="arm">` +
      `<path class="s" d="M146 150 Q172 150 176 108" style="stroke-width:16;stroke:var(--ink)"/>` +
      `<path class="s" d="M146 150 Q172 150 176 108" style="stroke-width:12;stroke:var(--c1)"/>` +
      `<g class="phone"><rect class="f3" x="164" y="44" width="44" height="72" rx="9"/>` +
      `<rect x="169" y="52" width="34" height="54" rx="4" fill="#fff" stroke="var(--ink)" stroke-width="1.4"/>` +
      `<g class="pop" style="--i:0"><rect class="f1" x="174" y="58" width="24" height="14" rx="5" style="stroke:none"/><path class="s" d="M178 65 H194" style="stroke:#fff;stroke-width:2"/></g>` +
      `<g class="pop" style="--i:1"><circle class="f2" cx="186" cy="90" r="9" style="stroke:none"/><path class="s" d="M181.5 90 L185 93.5 L191 86.5" style="stroke:#fff;stroke-width:2.4"/></g>` +
      `<circle class="f3" cx="176" cy="116" r="8" style="stroke:var(--ink)"/></g></g>` +
      `<path class="s wave" d="M216 52 Q230 74 216 96" style="--w:0"/><path class="s wave" d="M224 40 Q246 74 224 108" style="--w:1"/>` +
      `</g></svg>`;
  }

  window.NettoArt = { get: (k) => (ART[k] || ART.candles)(), hero, person, keys: Object.keys(ART) };

  // הפעלת אנימציות כשהאיור נכנס למסך
  window.NettoArt.observe = function (root) {
    const els = (root || document).querySelectorAll(".art:not(.in), .hero-art:not(.in)");
    if (!("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("in")); return; }
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: .25 });
    els.forEach((e) => io.observe(e));
  };
})();
