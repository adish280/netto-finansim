/* מילוי פרטי קשר בעמודי המשפט מתוך config.js */
(function () {
  const C = window.NETTO || {}, A = C.accessibility || {};
  document.querySelectorAll("[data-email]").forEach((a) => { a.textContent = C.contactEmail; a.href = "mailto:" + C.contactEmail; });
  document.querySelectorAll("[data-a11y-email]").forEach((a) => { a.textContent = A.email; a.href = "mailto:" + A.email; });
  document.querySelectorAll("[data-a11y-name]").forEach((s) => { s.textContent = A.name || "רכז/ת הנגישות של נטו פיננסים"; });
  document.querySelectorAll("[data-a11y-phone]").forEach((s) => { if (A.phone) s.textContent = A.phone; else if (s.parentElement) s.parentElement.hidden = true; });
  document.querySelectorAll("[data-a11y-updated]").forEach((s) => { try { s.textContent = new Date(A.updated + "T12:00:00").toLocaleDateString("he-IL", { day: "numeric", month: "long", year: "numeric" }); } catch (e) { s.textContent = A.updated; } });
  document.querySelectorAll("[data-year]").forEach((s) => (s.textContent = new Date().getFullYear()));
})();
