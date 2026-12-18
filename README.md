# נטו פיננסים – האתר

אתר סטטי בעברית (RTL), מוכן ל-GitHub Pages. בלי שלב בנייה.

## הפעלה ב-GitHub
1. העלו את כל התיקייה ל-repo חדש.
2. **Settings → Pages → Deploy from a branch → main / (root)**.
3. **טופס לידים (FormSubmit):** אחרי שהאתר באוויר, שלחו טופס בדיקה. יגיע מייל אישור ל-`adish280@gmail.com` – לחצו עליו פעם אחת. אחר כך FormSubmit נותן כתובת אקראית: החליפו אותה ב-`js/config.js` (`formEndpoint`) כדי שהמייל לא יופיע בקוד.
4. **קישור שותפים:** ב-`data/brokers.json` שדה `url` מצביע כרגע לעמוד הציבורי של מיטב טרייד. החליפו אותו בקישור השותפים האישי שלכם.
5. **פרטי נגישות:** ב-`js/config.js` מלאו שם ורכז נגישות וטלפון (אם רוצים). תאריך העדכון גם שם.

## כתבות יומיות אוטומטיות
`.github/workflows/daily-articles.yml` רץ כל בוקר, סורק את השוק, כותב שתי כתבות ומפרסם.
1. צרו מפתח API באתר Anthropic (platform.claude.com) והוסיפו אותו ב-**Settings → Secrets and variables → Actions → New repository secret** בשם `ANTHROPIC_API_KEY`.
2. **Settings → Actions → General → Workflow permissions → Read and write**.
3. בדיקה ראשונה: לשונית **Actions → כתבות יומיות → Run workflow**.
4. משתנים אופציונליים (Variables): `PUBLISH_MODE=pr` (כל יום נפתח Pull Request ואתם מאשרים לפני פרסום), `NETTO_MODEL` (מודל אחר).

בדיקות אוטומטיות לפני פרסום: מקורות רק מתוך החיפוש בפועל, בלי קישורים בגוף הטקסט, בלי ביטויי המלצה/הבטחה, אורך ושפה תקינים. כתבה שנפסלת אינה מתפרסמת, וההרצה מציגה אזהרה.

## בדיקה מקומית
```
python3 -m http.server 8000     # ואז http://localhost:8000
python3 scripts/generate_daily.py --mock --dry   # בדיקת הצינור בלי API
```

## הוספת כתבה ידנית
צרו `data/articles/<slug>.json` (ראו כתבה קיימת) והוסיפו שורה ב-`data/index.json`.

## הערה משפטית
נוסחי הנגישות, הפרטיות ותנאי השימוש הם נוסח בסיס. לפני פרסום מומלץ בדיקה מעשית של נגישות ואישור עורך דין, במיוחד לגבי שיתוף הפעולה עם הברוקרים והגדרת "שיווק השקעות".
