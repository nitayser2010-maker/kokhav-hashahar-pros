# בעלי מקצוע כוכב השחר — גרסה עצמאית ל-Firebase

אתר סטטי (HTML/CSS/JS, בלי build) + Firebase Auth + Firestore.
רץ בתוכנית **Spark החינמית**, בלי Cloud Functions.
כל עוד לא הוחלף ה-config, האתר רץ במצב **demo מקומי** (הנתונים ב-localStorage של הדפדפן) — אפשר לבדוק הכול לפני החיבור.

## מבנה

```
public/
  index.html
  css/styles.css
  js/app.js              כל הלוגיקה
  js/firebase-config.js  כאן מדביקים את הגדרות הפרויקט
  data/catalog.json      המאגר הבסיסי (136 בעלי מקצוע, 39 תחומים)
firebase.json            Hosting + rewrites
firestore.rules          חוקי אבטחה
.firebaserc              מזהה הפרויקט
```

בעלי מקצוע שנוספים/מאושרים דרך אזור המנהל נשמרים ב-Firestore (אוסף `professionals`)
ומתמזגים עם המאגר המוטמע. דירוגים ב-`reviews`, הצעות ב-`suggestions`,
דיווחים ב-`reviewReports`, מועדפים/הזמנות ב-`users/{uid}`, מנהל ב-`config/admin`.

## שלבי פריסה (פעם אחת)

1. **יצירת פרויקט**: ב-[Firebase Console](https://console.firebase.google.com) ← Add project.
   שם לדוגמה: `kokhav-hashahar-pros`. לא חובה Google Analytics. התוכנית נשארת **Spark (חינם)**.
2. **הוספת Web app**: בעמוד הפרויקט ← סמל `</>` ← רישום אפליקציה ← העתקת אובייקט ה-`firebaseConfig`.
3. **הדבקת config**: להחליף את הערכים ב-`public/js/firebase-config.js` בערכים שהועתקו,
   ולהחליף את `REPLACE_WITH_PROJECT_ID` ב-`.firebaserc` במזהה הפרויקט.
   (ה-config של Firebase אינו סוד — האבטחה היא ב-rules.)
4. **הפעלת Auth**: Console ← Authentication ← Get started ← Sign-in method:
   להפעיל **Email/Password** וגם **Anonymous** (אנונימי נותן לכל מבקר זהות
   כדי שדירוגים/הצעות יהיו מאובטחים ב-rules בלי לחייב הרשמה).
5. **יצירת Firestore**: Console ← Firestore Database ← Create database ←
   **Production mode** ← אזור קרוב (למשל `eur3` / europe-west).
6. **פריסה**: מהתיקייה הזו, עם Firebase CLI (`npm i -g firebase-tools`, `firebase login`):
   ```
   firebase deploy --only hosting,firestore:rules
   ```
   או ב-Cloud Shell של Google (שם ה-CLI כבר מותקן): להעלות את התיקייה ולהריץ אותה פקודה.
   בסיום מתקבל קישור `https://<project-id>.web.app` — זה הקישור לשיתוף ביישוב.
7. **קביעת מנהל — מיד אחרי הפריסה!** לפתוח את הקישור עם `#admin` בסוף
   (`https://<project-id>.web.app/#admin`), להירשם/להתחבר עם החשבון של בעל האתר,
   וללחוץ "קביעת החשבון שלי כמנהל". המנהל הראשון שנקבע הוא היחיד —
   לכן חשוב לעשות זאת לפני שמפרסמים את הקישור.
8. **בדיקה**: חיפוש "נזילה", הזמנה, דירוג, הוספת בעל מקצוע ואישורה ב-`#admin`.

עדכונים בהמשך: עורכים קבצים ומריצים שוב `firebase deploy --only hosting`
(ואם שונו rules — גם `firestore:rules`).

## אבטחה ואכיפה — מה נאכף איפה

- **firestore.rules**: קריאת מאגר/דירוגים ציבורית; כתיבת בעלי מקצוע והגדרות — מנהל בלבד;
  יצירת דירוג רק למשתמש מחובר (כולל אנונימי) עם ולידציה (דירוג 1–5, אורך טקסט,
  `authorKey` = ה-uid, חותמת זמן שרת); מחיקת תגובה רכה רק למחבר או למנהל,
  בלי אפשרות לשנות תוכן; הצעות — יצירה למחוברים, קריאה/עדכון למנהל בלבד;
  נתוני משתמש — רק הבעלים. כל השאר חסום.
- **מגבלת דירוגים** (אחד לאותו בעל מקצוע, עד 5 ב-48 שעות): נאכפת בקוד הלקוח
  מול הדירוגים הקיימים של אותו משתמש + רישום מקומי במכשיר (מחיקת תגובה לא מאפסת).
  בלי Cloud Functions אי אפשר לאכוף ספירה ב-rules, אז משתמש טכני עוקף יכול לעקוף
  את המגבלה — המנהל יכול להסתיר/למחוק תגובות מדווחות.
- **תג "הזמין דרך האפליקציה"**: מחושב בלקוח מהיסטוריית ההזמנות של המדרג.
- **XSS**: כל טקסט משתמש עובר escape לפני רינדור.
- **bootstrap מנהל**: מסמך `config/admin` נוצר רק אם לא קיים ורק עם ה-uid של היוצר;
  אחר כך רק אותו uid מנהל (שינוי רק מהקונסול).

## פערים מול גרסת Muse

- מגבלת הדירוגים ותג ההזמנה נאכפים בלקוח ולא בשרת (אין Cloud Functions ב-Spark).
- שחזור סיסמה הוא במייל של Firebase (אין קוד שחזור חד-פעמי כמו בגרסת Muse).
- הנתונים לא מסונכרנים עם גרסת Muse — דירוגים/הצעות/חשבונות מתחילים כאן מ-0,
  והמאגר הבסיסי הוא צילום של 136 הרשומות בזמן הבנייה.
- אין נעילה אחרי ניסיונות התחברות כושלים מעבר למה ש-Firebase Auth עושה בעצמו.

## בדיקה מקומית

```
cd public && python3 -m http.server 8080
```
ואז לפתוח `http://localhost:8080` (מצב demo) ו-`http://localhost:8080/#admin`.
