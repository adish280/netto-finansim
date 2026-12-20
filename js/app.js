/* פתיחה תמיד מראש הדף, אלא אם הקישור מכוון במפורש למקום */
try { history.scrollRestoration = "manual"; } catch (e) {}
if (!location.hash || location.hash === "#") { window.scrollTo(0, 0); window.addEventListener("load", () => { if (!location.hash) window.scrollTo(0, 0); }); }
/* ניווט בתוך הדף: גלילה חלקה בלי להשאיר עוגן בכתובת, כדי שפתיחה חוזרת לא תקפוץ לאמצע */
document.addEventListener("click", (e) => {
  const a = e.target.closest && e.target.closest('a[href^="#"]');
  if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey) return;
  const id = a.getAttribute("href").slice(1);
  if (!id || id.startsWith("/")) return;
  const t = document.getElementById(id); if (!t) return;
  e.preventDefault();
  t.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  if (!t.hasAttribute("tabindex")) t.setAttribute("tabindex", "-1");
  t.focus({ preventScroll: true });
});
/* הגעה מדף אחר עם עוגן (index.html#guidance): מיישרים את הגלילה אחרי שהתוכן נטען, כדי שלא תיעצר באמצע */
(function () {
  const h = location.hash; if (!h || h.startsWith("#/")) return;
  const go = () => { const t = document.getElementById(decodeURIComponent(h.slice(1))); if (t) t.scrollIntoView({ behavior: "instant", block: "start" }); };
  window.addEventListener("load", () => { go(); setTimeout(go, 400); setTimeout(go, 1200); });
})();
/* נטו פיננסים – מגזין, קורא כתבות, טופס, שותפות, ניווט */
(function () {
  const CFG = window.NETTO || {};
  const $ = (s, r) => (r || document).querySelector(s);
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const fmtDate = (d) => { try { return new Date(d + "T12:00:00").toLocaleDateString("he-IL", { day: "numeric", month: "long", year: "numeric" }); } catch (e) { return d; } };
  const safeUrl = (u) => /^https:\/\//i.test(u || "");
  const json = (p) => fetch(p, { cache: "no-cache" }).then((r) => { if (!r.ok) throw new Error(p + " " + r.status); return r.json(); });
  let all = [], activeTag = "הכל", opener = null;

  document.documentElement.classList.remove("no-js");

  /* ---------- ניווט נייד ---------- */
  const menuBtn = $("#menu-btn"), menu = $("#menu-panel");
  if (menuBtn) {
    menuBtn.addEventListener("click", () => { const o = menu.classList.toggle("open"); menuBtn.setAttribute("aria-expanded", o); });
    menu.addEventListener("click", (e) => { if (e.target.closest("a")) { menu.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); } });
  }

  /* ---------- Hero ---------- */
  const heroArt = $("#hero-art");
  if (heroArt && window.NettoArt) { heroArt.innerHTML = NettoArt.hero(); }
  const gArt = $("#guide-art"); if (gArt && window.NettoArt) gArt.innerHTML = NettoArt.person();
  if (window.NettoArt) NettoArt.observe(document);

  /* ---------- מגזין ---------- */
  function artBox(key) { const d = el("div", "art"); d.innerHTML = NettoArt.get(key); return d; }
  function metaRow(a) {
    const m = el("div", "meta"); m.appendChild(el("span", "tag", a.tag));
    m.appendChild(el("span", null, a.readMinutes + " דקות קריאה"));
    if (a.kind === "daily") m.appendChild(el("span", null, fmtDate(a.date)));
    return m;
  }
  function titleBtn(a, level) {
    const h = el(level); const b = el("button", null, a.title); b.type = "button"; b.addEventListener("click", () => openArticle(a.slug, b)); h.appendChild(b); return h;
  }
  const norm = (s) => String(s || "").toLowerCase().replace(/[\u0591-\u05C7"'״׳\-–]/g, "").replace(/\s+/g, " ").trim();
  let query = "";
  function fitList() {
    const box = $("#mag-list"); if (!box) return;
    const items = box.querySelectorAll(".row");
    if (items.length <= 3) { box.style.maxHeight = ""; box.classList.remove("scrolls"); return; }
    const third = items[2];
    box.style.maxHeight = (third.offsetTop + third.offsetHeight + 2) + "px";
    box.classList.add("scrolls");
  }
  function renderMag() {
    const q = norm(query);
    const list = all.filter((a) => (activeTag === "הכל" || a.tag === activeTag) &&
      (!q || q.split(" ").every((w) => norm(a.title + " " + a.excerpt + " " + a.tag).includes(w))));
    const box = $("#mag-list"), count = $("#mag-count");
    if (!box || !count) return;
    box.replaceChildren(); box.scrollTop = 0;
    if (!list.length) {
      box.appendChild(el("p", "empty", q ? "לא מצאנו כתבות שמתאימות לחיפוש. נסו מילה אחרת." : "אין עדיין כתבות בנושא הזה."));
      count.textContent = ""; fitList(); return;
    }
    list.forEach((a) => {
      const p = el("article", "row");
      const th = artBox(a.art); th.classList.add("thumb"); p.appendChild(th);
      const t = el("div", "row-text"); t.appendChild(metaRow(a)); t.appendChild(titleBtn(a, "h3")); t.appendChild(el("p", null, a.excerpt));
      p.appendChild(t); box.appendChild(p);
    });
    count.textContent = list.length > 3 ? list.length + " כתבות · גללו ברשימה לעוד" : list.length === 1 ? "כתבה אחת" : list.length + " כתבות";
    NettoArt.observe(document);
    requestAnimationFrame(fitList);
  }
  function renderChips() {
    const tags = ["הכל"].concat([...new Set(all.map((a) => a.tag))]), box = $("#mag-chips"); box.replaceChildren();
    tags.forEach((t) => {
      const c = el("button", "chip", t); c.type = "button"; c.setAttribute("aria-pressed", t === activeTag);
      c.addEventListener("click", () => { activeTag = t; renderChips(); renderMag(); }); box.appendChild(c);
    });
  }
  let qTimer;
  const qInput = $("#mag-q");
  if (qInput) qInput.addEventListener("input", (e) => { clearTimeout(qTimer); qTimer = setTimeout(() => { query = e.target.value; renderMag(); }, 150); });
  window.addEventListener("resize", () => requestAnimationFrame(fitList));

  /* ---------- קורא כתבות ---------- */
  const dlg = $("#reader"), body = $("#reader-body");
  function inline(text) {
    const frag = document.createDocumentFragment();
    String(text).split("**").forEach((part, i) => { if (!part) return; frag.appendChild(i % 2 ? el("strong", null, part) : document.createTextNode(part)); });
    return frag;
  }
  function renderArticle(a) {
    body.replaceChildren();
    body.appendChild(metaRow(a)); body.appendChild(Object.assign(el("h2", null, a.title), { id: "reader-title" }));
    body.appendChild(el("p", "lead", a.excerpt)); body.appendChild(artBox(a.art));
    (a.blocks || []).forEach((b) => {
      if (b.type === "h") body.appendChild(el("h3", null, b.text));
      else if (b.type === "p") { const p = el("p"); p.appendChild(inline(b.text)); body.appendChild(p); }
      else if (b.type === "ul" || b.type === "ol") { const l = el(b.type); b.items.forEach((i) => { const li = el("li"); li.appendChild(inline(i)); l.appendChild(li); }); body.appendChild(l); }
    });
    const srcs = (a.sources || []).filter((s) => safeUrl(s.url));
    if (srcs.length) {
      const s = el("div", "sources"); s.appendChild(el("h4", null, "מקורות לעובדות בכתבה"));
      const ul = el("ul"); srcs.forEach((x) => { const li = el("li"), l = el("a", null, x.title || x.url); l.href = x.url; l.target = "_blank"; l.rel = "noopener noreferrer nofollow"; li.appendChild(l); ul.appendChild(li); });
      s.appendChild(ul); body.appendChild(s);
    }
    if (a.kind === "daily") body.appendChild(el("p", "disc", "כתבה זו נכתבה בסיוע בינה מלאכותית על בסיס מקורות ציבוריים המפורטים למעלה, ועברה בדיקות איכות אוטומטיות. ייתכנו אי-דיוקים, ולכן כדאי לבדוק עובדות חשובות במקור."));
    const n = el("div", "next"); n.appendChild(el("h4", null, "ומה עכשיו? בלי למהר."));
    n.appendChild(el("p", null, "אפשר להמשיך לקרוא, לשאול שאלה, או לעבור לשלב הבא כשזה מרגיש ברור."));
    const act = el("div", "actions");
    const b1 = el("a", "btn", "קביעת שיחת הכוונה קצרה"); b1.href = "#guidance";
    const b2 = el("a", "btn ghost", "עיון במסלול פתיחת חשבון"); b2.href = "#account";
    [b1, b2].forEach((b) => b.addEventListener("click", () => closeReader(true))); act.append(b1, b2); n.appendChild(act); body.appendChild(n);
    body.appendChild(el("p", "disc", "התוכן באתר הוא מידע כללי וחינוך פיננסי בסיסי בלבד. אין בו ייעוץ השקעות, שיווק השקעות או ייעוץ מס המותאם לנסיבותיך האישיות, והוא אינו המלצה לקנות או למכור נייר ערך כלשהו. כל השקעה כרוכה בסיכון, כולל אובדן חלק מההון או כולו."));
    NettoArt.observe(body);
  }
  function openArticle(slug, from) {
    opener = from || null;
    json("data/articles/" + encodeURIComponent(slug) + ".json").then((a) => {
      renderArticle(a); if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0;
      document.title = a.title + " | " + (CFG.brand || "");
      if (location.hash !== "#/a/" + slug) history.pushState(null, "", "#/a/" + slug);
      $("#reader-close").focus();
    }).catch(() => { body.replaceChildren(el("p", null, "לא הצלחנו לטעון את הכתבה כרגע. אפשר לנסות שוב בעוד רגע.")); if (!dlg.open) dlg.showModal(); });
  }
  function closeReader(skipFocus) {
    if (dlg.open) dlg.close();
    document.title = document.documentElement.dataset.title || document.title;
    if (location.hash.startsWith("#/a/")) history.replaceState(null, "", location.pathname + location.search);
    if (!skipFocus && opener) opener.focus();
  }
  $("#reader-close").addEventListener("click", () => closeReader());
  dlg.addEventListener("click", (e) => { if (e.target === dlg) closeReader(); });
  dlg.addEventListener("cancel", (e) => { e.preventDefault(); closeReader(); });
  window.addEventListener("popstate", () => { const m = location.hash.match(/^#\/a\/(.+)$/); if (m) openArticle(decodeURIComponent(m[1])); else if (dlg.open) dlg.close(); });

  json("data/index.json").then((d) => {
    all = d.articles; renderChips(); renderMag();
    const m = location.hash.match(/^#\/a\/(.+)$/); if (m) openArticle(decodeURIComponent(m[1]));
  }).catch(() => { $("#mag-list").appendChild(el("p", "empty", "המגזין נטען משרת האתר. אם אתם רואים הודעה זו בעת בדיקה מקומית, הריצו שרת מקומי (ראו README).")); });

  /* ---------- שותפות / ברוקרים ---------- */
  json("data/brokers.json").then((d) => {
    const box = $("#brokers"); let affiliate = false;
    d.brokers.forEach((b) => {
      const c = el("div", "broker"); if (/^#[0-9a-f]{6}$/i.test(b.color || "")) c.style.setProperty("--bk", b.color);
      const top = el("div", "bk-top");
      if (/^assets\/[\w.-]+$/.test(b.logo || "")) { const im = el("img", "bk-logo"); im.src = b.logo; im.alt = b.name; im.height = 36; top.appendChild(im); } else top.appendChild(el("span", "bk-word", b.name));
      if (b.verified) top.appendChild(el("span", "when", "נבדק: " + b.verified)); c.appendChild(top);
      const body = el("div", "bk-body");
      if (b.summary) body.appendChild(el("p", "bk-sum", b.summary));
      if (safeUrl(b.url)) { const a = el("a", "btn bk-btn", b.cta || "מעבר לאתר " + b.name); a.href = b.url; a.target = "_blank"; a.rel = "noopener noreferrer sponsored"; body.appendChild(a); }
      if (b.affiliate) body.appendChild(el("p", "bk-aff", "קישור שותפים, פרטים בגילוי נאות למטה"));
      const det = el("details", "bk-more"); det.appendChild(el("summary", null, "פרטים נוספים"));
      const ul = el("ul"); b.points.forEach((p) => ul.appendChild(el("li", null, p))); det.appendChild(ul);
      if (b.note) det.appendChild(el("p", "fine", b.note));
      if (b.affiliate) { const dp = el("p", "bk-disc"); dp.appendChild(el("strong", null, "גילוי נאות: ")); dp.appendChild(document.createTextNode("נטו פיננסים משתפת פעולה עם הגופים המופיעים כאן, ועשויה לקבל תגמול על פתיחת חשבון דרך הקישורים, ללא עלות נוספת עבורך. התוכן באתר הוא מידע כללי בלבד, ואינו ייעוץ השקעות או שיווק השקעות. ")); const ta = el("a", null, "לפרטים נוספים"); ta.href = "terms.html"; dp.appendChild(ta); dp.appendChild(document.createTextNode(".")); det.appendChild(dp); }
      body.appendChild(det); c.appendChild(body); box.appendChild(c); if (b.affiliate) affiliate = true;
    });
  }).catch(() => {});

  /* ---------- טופס שיחת הכוונה ---------- */
  const form = $("#guide-form");
  const setErr = (id, msg) => { const e = $("#" + id + "-err"); e.textContent = msg || ""; e.hidden = !msg; };
  form.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const fd = new FormData(form); let bad = null;
    const name = (fd.get("name") || "").trim(), phone = (fd.get("phone") || "").trim(), email = (fd.get("email") || "").trim();
    setErr("stage"); setErr("name"); setErr("phone"); setErr("email"); setErr("consent");
    if (!fd.get("stage")) { setErr("stage", "נא לבחור איפה אתם נמצאים כרגע."); bad = bad || form.querySelector("input[name=stage]"); }
    if (name.length < 2) { setErr("name", "נא למלא שם."); bad = bad || form.name; }
    if (!/^[0-9+\-\s()]{9,15}$/.test(phone) || phone.replace(/\D/g, "").length < 9) { setErr("phone", "נא למלא מספר טלפון תקין."); bad = bad || form.phone; }
    if (email && !/^\S+@\S+\.\S+$/.test(email)) { setErr("email", "כתובת המייל אינה תקינה."); bad = bad || form.email; }
    if (!fd.get("consent")) { setErr("consent", "כדי לתאם שיחה צריך לאשר את יצירת הקשר."); bad = bad || form.consent; }
    if (bad) { bad.focus(); return; }
    if (fd.get("_honey")) return; // בוט
    const btn = form.querySelector("button[type=submit]"); btn.disabled = true; btn.textContent = "שולח...";
    const payload = { "שם": name, "טלפון": phone, "מייל": email || "לא צוין", "שלב": fd.get("stage"), "הערה": (fd.get("note") || "").trim() || "—", "אישור יצירת קשר": "כן", "עמוד": location.href.split("#")[0], _subject: "ליד חדש מנטו פיננסים – שיחת הכוונה", _template: "table", _captcha: "false", _honey: "" };
    try {
      const r = await fetch(CFG.formEndpoint, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(payload) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || String(j.success) === "false") throw new Error("send");
      form.hidden = true; const ok = $("#guide-ok"); ok.hidden = false; ok.focus();
    } catch (e) {
      btn.disabled = false; btn.textContent = "שליחת הפרטים";
      const m = $("#form-fail"); m.hidden = false; m.querySelector("a").href = "mailto:" + CFG.contactEmail + "?subject=" + encodeURIComponent("שיחת הכוונה – נטו פיננסים") + "&body=" + encodeURIComponent("שם: " + name + "\nטלפון: " + phone); m.focus();
    }
  });
  document.querySelectorAll("[data-email]").forEach((a) => { a.textContent = CFG.contactEmail; a.href = "mailto:" + CFG.contactEmail; });
  document.querySelectorAll("[data-year]").forEach((s) => (s.textContent = new Date().getFullYear()));

})();
