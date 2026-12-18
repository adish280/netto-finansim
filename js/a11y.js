/* פתיחת דף: בלי קישור פנימי מהאתר, תמיד מתחילים מראש הדף ומנקים עוגן ישן (#account וכד') מהכתובת */
(function () {
  try { history.scrollRestoration = "manual"; } catch (e) {}
  var h = location.hash;
  if (!h || h === "#" || /^#\/a\//.test(h)) return;
  var internal = false;
  try { internal = !!document.referrer && new URL(document.referrer).origin === location.origin; } catch (e) {}
  var nav = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
  if (!(internal && (!nav || nav.type === "navigate"))) { try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {} }
})();
/* תפריט נגישות: גודל טקסט, ניגודיות, עיוורון צבעים, הדגשות, ביטול תנועה, גופן קריא.
   ההגדרות נשמרות בדפדפן (localStorage, אם זמין). נטען ב-<head> כדי למנוע הבהוב. */
(function () {
  const KEY = "netto-a11y", root = document.documentElement;
  const FS = ["100%", "115%", "130%", "145%"];
  const DEF = { fs: 0, contrast: "none", cb: "none", links: false, heads: false, font: false, still: false };
  let panel, opener;
  let st = Object.assign({}, DEF);
  try { Object.assign(st, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) {}

  function apply() {
    root.style.setProperty("--fs", FS[st.fs] || FS[0]);
    const c = root.classList;
    ["a11y-contrast-hi", "a11y-dark", "a11y-cb-rg", "a11y-cb-by", "a11y-cb-mono"].forEach((k) => c.remove(k));
    if (st.contrast === "hi") c.add("a11y-contrast-hi"); if (st.contrast === "dark") c.add("a11y-dark");
    if (st.cb !== "none") c.add("a11y-cb-" + st.cb);
    c.toggle("a11y-links", !!st.links); c.toggle("a11y-heads", !!st.heads); c.toggle("a11y-font", !!st.font); c.toggle("a11y-still", !!st.still);
    try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {}
    syncButtons();
  }
  apply();

  function syncButtons() {
    if (!panel) return;
    panel.querySelectorAll("[data-k]").forEach((b) => {
      const k = b.dataset.k, v = b.dataset.v;
      const on = k === "fs" ? st.fs === +v : (k === "contrast" || k === "cb") ? st[k] === v : !!st[k];
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    panel.querySelector("[data-fs-now]").textContent = FS[st.fs];
  }

  function build() {
    panel = document.createElement("div");
    panel.className = "a11y-panel"; panel.id = "a11y-panel"; panel.setAttribute("role", "dialog"); panel.setAttribute("aria-modal", "false"); panel.setAttribute("aria-labelledby", "a11y-title"); panel.hidden = false;
    const btn = (k, v, t) => `<button type="button" data-k="${k}" ${v !== undefined ? `data-v="${v}"` : ""} aria-pressed="false">${t}</button>`;
    panel.innerHTML = `
      <h2 id="a11y-title">תפריט נגישות <button type="button" class="a11y-close" aria-label="סגירת תפריט הנגישות">✕</button></h2>
      <fieldset class="a11y-group"><legend>גודל טקסט (<span data-fs-now>100%</span>)</legend><div class="a11y-row">
        ${btn("fs", 0, "100%")}${btn("fs", 1, "115%")}${btn("fs", 2, "130%")}${btn("fs", 3, "145%")}</div></fieldset>
      <fieldset class="a11y-group"><legend>ניגודיות</legend><div class="a11y-row">
        ${btn("contrast", "none", "רגיל")}${btn("contrast", "hi", "בהיר מוגבר")}${btn("contrast", "dark", "כהה מוגבר")}</div></fieldset>
      <fieldset class="a11y-group"><legend>התאמה לעיוורון צבעים</legend><div class="a11y-row">
        ${btn("cb", "none", "ללא")}${btn("cb", "rg", "אדום-ירוק")}${btn("cb", "by", "כחול-צהוב")}${btn("cb", "mono", "גווני אפור")}</div>
        <p class="a11y-note">במצבים אלה הקישורים מסומנים בקו תחתון, ושגיאות מסומנות גם במילים.</p></fieldset>
      <fieldset class="a11y-group"><legend>תצוגה</legend><div class="a11y-row">
        ${btn("links", undefined, "הדגשת קישורים")}${btn("heads", undefined, "הדגשת כותרות")}${btn("font", undefined, "גופן קריא")}${btn("still", undefined, "עצירת אנימציות")}</div></fieldset>
      <button type="button" class="a11y-reset">איפוס כל ההגדרות</button>
      <p class="a11y-note"><a href="accessibility.html">הצהרת הנגישות</a></p>`;
    document.body.appendChild(panel);
    panel.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.classList.contains("a11y-close")) return close();
      if (b.classList.contains("a11y-reset")) { st = Object.assign({}, DEF); return apply(); }
      const k = b.dataset.k, v = b.dataset.v; if (!k) return;
      if (k === "fs") st.fs = +v; else if (k === "contrast" || k === "cb") st[k] = v; else st[k] = !st[k];
      apply();
    });
    panel.addEventListener("keydown", (e) => {
      if (e.key === "Escape") return close();
      if (e.key !== "Tab") return;
      const f = [...panel.querySelectorAll("button, a")].filter((x) => !x.disabled), first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    syncButtons();
  }
  function open(from) { opener = from; panel.classList.add("open"); document.querySelectorAll("[data-a11y-open]").forEach((b) => b.setAttribute("aria-expanded", "true")); panel.querySelector("button[data-k]").focus(); }
  function close() { panel.classList.remove("open"); document.querySelectorAll("[data-a11y-open]").forEach((b) => b.setAttribute("aria-expanded", "false")); if (opener) opener.focus(); }

  document.addEventListener("DOMContentLoaded", () => {
    build();
    document.querySelectorAll("[data-a11y-open]").forEach((b) => b.addEventListener("click", () => (panel.classList.contains("open") ? close() : open(b))));
  });
})();
