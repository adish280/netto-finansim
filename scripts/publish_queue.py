#!/usr/bin/env python3
"""מפרסם כתבה אחת מהתור (queue/) לאתר: מעביר ל-data/articles, מוסיף לראש data/index.json עם תאריך היום.
ללא מפתח API. בטוח להרצה חוזרת: אם כבר פורסם היום, לא עושה כלום (אלא עם --force)."""
import json, os, sys, shutil, datetime, zoneinfo
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
Q = os.path.join(ROOT, "queue"); IDX = os.path.join(ROOT, "data", "index.json")
def load(p): return json.load(open(p, encoding="utf-8"))
def save(p, o): json.dump(o, open(p, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
def main():
    today = os.environ.get("NETTO_TODAY") or datetime.datetime.now(zoneinfo.ZoneInfo("Asia/Jerusalem")).strftime("%Y-%m-%d")
    qp = os.path.join(Q, "queue.json")
    if not os.path.exists(qp): print("אין תור"); return
    q = load(qp); idx = load(IDX)
    if "--force" not in sys.argv and any(a.get("kind") == "edu" and a.get("date") == today and a.get("queued") for a in idx["articles"]):
        print("כבר פורסמה כתבה מהתור היום"); return
    while q["order"]:
        slug = q["order"].pop(0)
        src = os.path.join(Q, "articles", slug + ".json")
        if not os.path.exists(src): continue
        a = load(src)
        if any(x["slug"] == slug for x in idx["articles"]): os.remove(src); continue
        a["date"] = today
        meta = {k: v for k, v in a.items() if k != "blocks"}; meta["queued"] = True
        save(os.path.join(ROOT, "data", "articles", slug + ".json"), a)
        idx["articles"].insert(0, meta)
        os.remove(src); save(qp, q); save(IDX, idx)
        print("פורסם:", slug, "| נשארו בתור:", len(q["order"])); return
    save(qp, q); print("התור ריק")
main()
