#!/usr/bin/env python3
"""
נטו פיננסים – יצירת כתבות יומיות.

שלב 1 (מחקר): Claude + כלי חיפוש ברשת אוספים 5-8 עובדות מהימנות מהיממה האחרונה.
שלב 2 (כתיבה): Claude כותב 2 כתבות בעברית פשוטה, אך ורק מתוך העובדות והמקורות משלב 1.
שלב 3 (בדיקות): ולידציה אוטומטית. כתבה שלא עוברת אינה מתפרסמת.
שלב 4: כתיבת data/articles/<slug>.json ועדכון data/index.json (ה-workflow עושה commit).

שימוש:
  ANTHROPIC_API_KEY=... python scripts/generate_daily.py
  python scripts/generate_daily.py --mock     # בדיקה בלי API
  python scripts/generate_daily.py --dry      # בלי כתיבת קבצים
  python scripts/generate_daily.py --force    # דריסת כתבות של היום

משתני סביבה: NETTO_MODEL (ברירת מחדל claude-sonnet-5-5), NETTO_SEARCH_TOOL (web_search_20250305).
"""
import argparse, datetime, json, os, pathlib, re, sys, time, urllib.error, urllib.request
from zoneinfo import ZoneInfo

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
MODEL = os.environ.get("NETTO_MODEL") or "claude-sonnet-5-5"
SEARCH_TOOL = os.environ.get("NETTO_SEARCH_TOOL") or "web_search_20250305"
API = "https://api.anthropic.com/v1/messages"
ART_KEYS = ["candles", "line", "index", "seed", "shield", "compass"]
SLOTS = [("market", "שוק היום"), ("concept", "מושגים")]
WEEKDAYS = ["שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת", "ראשון"]

# ביטויים שאסור שיופיעו בכתבה שמתפרסמת אוטומטית (המלצות, הבטחות, לחץ)
BANNED = [
    r"כדאי(?: לך| לכם)? (?:לקנות|למכור|להחזיק|להשקיע ב)", r"מומלץ(?: לכם| לך)? (?:לקנות|למכור|להחזיק|להשקיע ב)",
    r"\b(?:קנו|מכרו|החזיקו)\b", r"יעד מחיר", r"(?:רווח|תשואה) מובטח", r"מובטח ש", r"הזדמנות (?:של פעם בחיים|פז|זהב)",
    r"בטוח ש(?:תרוויח|יעלה|תרד|ירד)", r"תתעשר|להתעשר|תרוויחו", r"מניה (?:חמה|מומלצת)", r"ללא סיכון כלל|בלי סיכון כלל", r"חייבים (?:לקנות|למכור)",
]
MAX_RETRIES = 2


def log(*a):
    print(*a, file=sys.stderr, flush=True)


# ------------------------------------------------------------------ API
def call_api(system, user, tools=None, max_tokens=8000):
    key = os.environ.get("ANTHROPIC_API_KEY")
    if not key:
        sys.exit("חסר ANTHROPIC_API_KEY (הגדירו ב-GitHub: Settings → Secrets and variables → Actions).")
    messages = [{"role": "user", "content": user}]
    urls = {}
    text_out = []
    for _ in range(6):  # pause_turn = הכלי עדיין עובד, ממשיכים באותה שיחה
        body = {"model": MODEL, "max_tokens": max_tokens, "system": system, "messages": messages}
        if tools:
            body["tools"] = tools
        req = urllib.request.Request(API, data=json.dumps(body).encode(), method="POST", headers={
            "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json"})
        data = None
        for attempt in range(4):
            try:
                with urllib.request.urlopen(req, timeout=300) as r:
                    data = json.load(r); break
            except urllib.error.HTTPError as e:
                msg = e.read().decode("utf-8", "replace")[:400]
                if e.code in (429, 500, 502, 503, 529) and attempt < 3:
                    log(f"API {e.code}, retry {attempt + 1}"); time.sleep(8 * (attempt + 1)); continue
                sys.exit(f"API error {e.code}: {msg}")
            except urllib.error.URLError as e:
                if attempt < 3: time.sleep(5); continue
                sys.exit(f"Network error: {e}")
        for b in data.get("content", []):
            if b.get("type") == "text":
                text_out.append(b["text"])
            elif b.get("type") == "web_search_tool_result" and isinstance(b.get("content"), list):
                for it in b["content"]:
                    if it.get("type") == "web_search_result" and str(it.get("url", "")).startswith("https://"):
                        urls[it["url"]] = it.get("title") or it["url"]
        if data.get("stop_reason") == "pause_turn":
            messages.append({"role": "assistant", "content": data["content"]}); continue
        break
    return "\n".join(text_out), urls


def extract_json(text):
    m = re.search(r"```(?:json)?\s*(\{.*\})\s*```", text, re.S)
    raw = m.group(1) if m else text[text.find("{"): text.rfind("}") + 1]
    return json.loads(raw)


# ------------------------------------------------------------------ prompts
RESEARCH_SYSTEM = """You are a careful financial-news researcher for an Israeli beginner-investor education site.
Use web search to find what actually happened in the last 24-48 hours that a first-time investor in Israel would find useful to understand:
Tel Aviv Stock Exchange (TA-35 / TA-125), US indices (S&P 500, Nasdaq), USD/ILS, Bank of Israel and Fed rate news, inflation or jobs data, major company or ETF news with broad relevance.
Rules: prefer reputable outlets and official sources (Bank of Israel, TASE, Fed, major business press). Only report what the sources actually say; copy numbers exactly as published and never compute or invent figures.
Summarize in your own words (never copy more than 8 consecutive words from a source). If markets are closed today (weekend/holiday), cover the week that ended and what is scheduled next.
Return ONLY a JSON object: {"facts":[{"headline":"...","summary":"1-2 sentences in English","source_title":"...","source_url":"https://..."}], "mood":"one neutral sentence"} with 5-8 facts. Every source_url must be a page you actually found."""

WRITE_SYSTEM = """אתה עורך תוכן של "נטו פיננסים" – אתר חינוך פיננסי בעברית למי שחושש מהצעד הראשון בשוק ההון.
כתוב בעברית פשוטה, רגועה ומדויקת. בלי כותרות צעקניות, בלי לחץ ובלי הבטחות.
כללי ברזל:
1. השתמש אך ורק בעובדות ובמספרים שמופיעים בחומר המחקר שקיבלת. אל תמציא נתונים ואל תחשב מספרים חדשים.
2. אסור: המלצה לקנות/למכור/להחזיק נייר ערך ספציפי, יעדי מחיר, תחזיות כאילו הן ודאות, הבטחת רווח, ביטויים כמו "הזדמנות של פעם בחיים".
3. מותר ורצוי: להסביר מה קרה, למה זה מעניין, ומה המושג שמאחורי זה, ולהזכיר שהתוכן כללי ואינו ייעוץ.
4. נסח במילים שלך. ציטוט מקורות – עד 8 מילים ברצף.
5. אל תכלול קישורים בגוף הטקסט. המקורות יוצגו בנפרד.
6. הכתבה לא מתיימרת להיות כתובה על ידי אדם ולא מציגה "ניסיון אישי".
פלט: JSON בלבד, בלי טקסט נוסף:
{"articles":[{"title":"...","tag":"שוק היום","readMinutes":3,"excerpt":"2-3 משפטים","art":"candles|line|index|seed|shield|compass","blocks":[{"type":"p","text":"..."},{"type":"h","text":"..."},{"type":"ul","items":["..."]}],"source_urls":["https://..."]}, {...}]}
סוגי בלוקים: p (פסקה), h (כותרת משנה), ul, ol. הדגשה ב-**טקסט** במשורה."""


def write_prompt(today, wd, facts, mood, recent):
    return f"""תאריך היום: {today} (יום {wd}).
חומר המחקר (JSON):
{json.dumps({"facts": facts, "mood": mood}, ensure_ascii=False, indent=1)}

כתבות אחרונות שכבר פורסמו (אל תחזור על הנושאים והכותרות):
{chr(10).join('- ' + t for t in recent) or '(אין)'}

כתוב בדיוק 2 כתבות:
1. tag="שוק היום": מה קרה בשוק, בשפה פשוטה למתחיל, ומה זה אומר באופן חינוכי (לא כהמלצה). 380-600 מילים. מבנה: פתיח קצר, 2-3 כותרות משנה, סיום רגוע ("מה כדאי לזכור").
2. tag="מושגים": בחר מושג אחד מהחומר (למשל ריבית בנק ישראל וחיסכון, שער הדולר, מדד, אינפלציה, תנודתיות) והסבר אותו מההתחלה בדוגמה יומיומית, וקשר בעדינות לאירוע של היום. 320-520 מילים.
בכל כתבה: readMinutes לפי אורך (200 מילים בדקה), art מתאים לנושא, ו-source_urls רק מתוך הכתובות שבחומר המחקר."""


# ------------------------------------------------------------------ validation
def words(blocks):
    t = []
    for b in blocks:
        t.append(b.get("text", "")); t.extend(b.get("items", []) or [])
    return " ".join(t)


def validate(a, tag, allowed_urls):
    errs = []
    if not isinstance(a, dict): return ["not an object"]
    if a.get("tag") != tag: errs.append(f"tag must be {tag}")
    t = a.get("title", "")
    if not (12 <= len(t) <= 110): errs.append("title length")
    ex = a.get("excerpt", "")
    if not (60 <= len(ex) <= 340): errs.append("excerpt length")
    if a.get("art") not in ART_KEYS: errs.append("art key")
    if not isinstance(a.get("readMinutes"), int) or not (1 <= a["readMinutes"] <= 12): errs.append("readMinutes")
    bl = a.get("blocks")
    if not isinstance(bl, list) or len(bl) < 5: return errs + ["too few blocks"]
    for b in bl:
        ty = b.get("type")
        if ty in ("p", "h"):
            if not isinstance(b.get("text"), str) or not b["text"].strip(): errs.append("empty text block")
        elif ty in ("ul", "ol"):
            if not isinstance(b.get("items"), list) or not b["items"] or not all(isinstance(i, str) and i.strip() for i in b["items"]): errs.append("bad list")
        else: errs.append(f"bad block type {ty}")
    body = words(bl) if not errs else ""
    full = " ".join([t, ex, body])
    n = len(re.findall(r"\S+", body))
    if body and not (250 <= n <= 1100): errs.append(f"word count {n}")
    letters = re.findall(r"[A-Za-z\u0590-\u05FF]", full)
    if letters and sum(1 for c in letters if "\u0590" <= c <= "\u05FF") / len(letters) < 0.7: errs.append("not mostly Hebrew")
    if re.search(r"https?://|<[a-zA-Z/]", full): errs.append("link or html in text")
    for pat in BANNED:
        m = re.search(pat, full)
        if m: errs.append(f"banned phrase: {m.group(0)}")
    su = a.get("source_urls")
    if not isinstance(su, list) or not su: errs.append("no sources")
    else:
        bad = [u for u in su if u not in allowed_urls]
        if bad: errs.append(f"source not from research: {bad[0]}")
    return errs


# ------------------------------------------------------------------ mock (בדיקה בלי API)
def mock_research():
    facts = [{"headline": "מדד דוגמה", "summary": "עובדת דוגמה לבדיקה בלבד.", "source_title": "מקור לדוגמה", "source_url": "https://example.com/news"}]
    return facts, "שוק רגוע (דוגמה)", {"https://example.com/news": "מקור לדוגמה"}


def mock_articles():
    filler = "זהו משפט דוגמה בעברית פשוטה שנועד לבדיקת המערכת בלבד ואינו מכיל מידע אמיתי על השוק. " * 6
    def mk(tag, title):
        return {"title": title, "tag": tag, "readMinutes": 3, "excerpt": "כתבת בדיקה שנוצרה כדי לוודא שהצינור כולו עובד, מהכתיבה ועד התצוגה באתר, בלי קשר לשוק האמיתי.", "art": "line",
                "blocks": [{"type": "p", "text": filler}, {"type": "h", "text": "כותרת משנה לדוגמה"}, {"type": "p", "text": filler}, {"type": "ul", "items": ["נקודה ראשונה לדוגמה", "נקודה שנייה לדוגמה"]}, {"type": "p", "text": filler}, {"type": "p", "text": filler}],
                "source_urls": ["https://example.com/news"]}
    return {"articles": [mk("שוק היום", "כתבת בדיקה: מה קרה היום בשוק"), mk("מושגים", "כתבת בדיקה: מושג של היום בפשטות")]}


# ------------------------------------------------------------------ main
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--mock", action="store_true"); ap.add_argument("--dry", action="store_true"); ap.add_argument("--force", action="store_true")
    args = ap.parse_args()
    now = datetime.datetime.now(ZoneInfo("Asia/Jerusalem")); today = now.date().isoformat(); wd = WEEKDAYS[now.weekday()]
    idx_path = DATA / "index.json"
    index = json.loads(idx_path.read_text(encoding="utf-8")) if idx_path.exists() else {"articles": []}
    have = {a["slug"] for a in index["articles"]}
    todo = [(s, tag) for s, tag in SLOTS if args.force or f"{today}-{s}" not in have]
    if not todo:
        log("כתבות היום כבר קיימות. (--force לדריסה)"); return 0

    if args.mock:
        facts, mood, urls = mock_research()
    else:
        log("שלב 1: מחקר שוק...")
        text, urls = call_api(RESEARCH_SYSTEM, f"Today is {today} ({now.strftime('%A')}). Research now.",
                              tools=[{"type": SEARCH_TOOL, "name": "web_search", "max_uses": 8, "user_location": {"type": "approximate", "country": "IL", "timezone": "Asia/Jerusalem"}}], max_tokens=6000)
        r = extract_json(text); facts, mood = r.get("facts", []), r.get("mood", "")
        urls = {u: t for u, t in urls.items()}  # רק כתובות שהחיפוש באמת החזיר
        facts = [f for f in facts if f.get("source_url") in urls]
        if len(facts) < 3:
            sys.exit(f"נמצאו רק {len(facts)} עובדות מאומתות – לא מפרסם היום.")
    recent = [a["title"] for a in index["articles"][:14]]

    ok, feedback = {}, ""
    for attempt in range(MAX_RETRIES + 1):
        log(f"שלב 2: כתיבה (ניסיון {attempt + 1})...")
        if args.mock: out = mock_articles()
        else:
            txt, _ = call_api(WRITE_SYSTEM, write_prompt(today, wd, facts, mood, recent) + feedback, max_tokens=9000)
            try: out = extract_json(txt)
            except Exception as e: feedback = f"\nהפלט הקודם לא היה JSON תקין ({e}). החזר JSON בלבד."; continue
        arts = out.get("articles", []); problems = []
        for (slot, tag), a in zip(SLOTS, arts):
            if slot in ok: continue
            errs = validate(a, tag, set(urls))
            if errs: problems.append(f"[{tag}] " + "; ".join(errs))
            else: ok[slot] = a
        if len(ok) == len(SLOTS): break
        feedback = "\n\nהניסיון הקודם נפסל בבדיקות האוטומטיות. תקן וכתוב מחדש את שתי הכתבות:\n" + "\n".join(problems)
        log("נפסל:", problems)

    published = []
    for slot, tag in todo:
        a = ok.get(slot)
        if not a: log(f"::warning::הכתבה '{tag}' לא עברה בדיקות ולא תפורסם היום"); continue
        slug = f"{today}-{slot}"
        art = {"slug": slug, "title": a["title"].strip(), "tag": tag, "readMinutes": a["readMinutes"], "date": today, "excerpt": a["excerpt"].strip(),
               "art": a["art"], "kind": "daily", "blocks": a["blocks"], "sources": [{"title": urls.get(u, u), "url": u} for u in dict.fromkeys(a["source_urls"])]}
        published.append(art)
    if not published:
        sys.exit("אף כתבה לא עברה את הבדיקות – לא מפרסם.")
    if args.dry:
        print(json.dumps(published, ensure_ascii=False, indent=2)); return 0

    (DATA / "articles").mkdir(parents=True, exist_ok=True)
    meta = lambda a: {k: a[k] for k in ("slug", "title", "tag", "readMinutes", "date", "excerpt", "art", "kind")}
    index["articles"] = [x for x in index["articles"] if x["slug"] not in {p["slug"] for p in published}]
    for art in published:
        (DATA / "articles" / f"{art['slug']}.json").write_text(json.dumps(art, ensure_ascii=False, indent=2), encoding="utf-8")
        index["articles"].append(meta(art))
    order = {"market": 0, "concept": 1}
    index["articles"].sort(key=lambda x: (x["date"], -order.get(x["slug"].rsplit("-", 1)[-1], 2)), reverse=True)
    idx_path.write_text(json.dumps(index, ensure_ascii=False, indent=2), encoding="utf-8")
    log("פורסמו:", [p["slug"] for p in published])
    return 0


if __name__ == "__main__":
    sys.exit(main())
