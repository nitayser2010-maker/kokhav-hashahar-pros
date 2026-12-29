"use strict";
/* בעלי מקצוע כוכב השחר — גרסה עצמאית ל-Firebase Hosting (Spark, בלי Cloud Functions).
   בלי config אמיתי ב-firebase-config.js האתר רץ במצב demo מקומי (localStorage). */

/* ---------- כלים ---------- */
const $ = (sel, el) => (el || document).querySelector(sel);
const $$ = (sel, el) => Array.from((el || document).querySelectorAll(sel));
function esc(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function fmtPhone(p) {
  if (!p) return "";
  const d = String(p).replace(/\D/g, "");
  return d.length === 10 ? d.slice(0, 3) + "-" + d.slice(3) : d;
}
function waNumber(p) {
  const d = String(p || "").replace(/\D/g, "");
  return d.startsWith("0") ? "972" + d.slice(1) : d;
}
function fmtDate(ms) {
  if (!ms) return "";
  return new Date(ms).toLocaleDateString("he-IL", { day: "numeric", month: "numeric", year: "numeric" });
}
function uid(prefix) { return (prefix || "id") + "-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.hidden = false;
  clearTimeout(toast._h); toast._h = setTimeout(() => { t.hidden = true; }, 3400);
}
function lsGet(key, fallback) {
  try { const v = localStorage.getItem(key); return v == null ? fallback : JSON.parse(v); }
  catch (e) { return fallback; }
}
function lsSet(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} }
function normalize(s) {
  return String(s || "").toLowerCase().replace(/["'׳״`.,;:!?()\-–—/\\]/g, " ").replace(/\s+/g, " ").trim();
}
function levenshtein(a, b) {
  const m = a.length, n = b.length;
  if (Math.abs(m - n) > 2) return 99;
  const dp = Array.from({ length: m + 1 }, (_, i) => [i].concat(new Array(n).fill(0)));
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) {
    dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  }
  return dp[m][n];
}
function fuzzyWordMatch(queryWord, text) {
  const words = normalize(text).split(" ").filter(Boolean);
  for (const w of words) {
    if (w === queryWord || w.startsWith(queryWord) || queryWord.startsWith(w)) return true;
    const tol = queryWord.length >= 7 ? 2 : queryWord.length >= 4 ? 1 : 0;
    if (tol && levenshtein(queryWord, w) <= tol) return true;
  }
  return false;
}

/* ---------- סמלי תחומים (קו כחול) ---------- */
const ICON_PATHS = {
  bolt: '<path d="M13 2 4 14h6l-1 8 9-12h-6z"/>',
  snow: '<path d="M12 2v20M4 6l16 12M20 6L4 18M12 2l-2 3m2-3 2 3M12 22l-2-3m2 3 2-3"/>',
  flame: '<path d="M12 3c1 4-4 6-4 10a4.5 4.5 0 0 0 9 0c0-2-1-3.5-2-5-.3 1.2-1 2-2 2.5C13.5 7.5 13 5 12 3z"/>',
  plug: '<path d="M9 3v6M15 3v6M6 9h12v3a6 6 0 0 1-12 0zM12 18v3"/>',
  speaker: '<path d="M4 10v4h4l6 5V5l-6 5zM17 9a4 4 0 0 1 0 6M19.5 6.5a8 8 0 0 1 0 11"/>',
  wrench: '<path d="M14.5 6.5a4 4 0 0 1 5.6-3.7l-3 3 1.4 2.8 3.2-.7a4 4 0 0 1-5.2 4.6L7 21a2.1 2.1 0 0 1-3-3l8.5-9.5a4 4 0 0 1 2-2z"/>',
  grid: '<rect x="3" y="3" width="18" height="18"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>',
  home: '<path d="M3 11 12 3l9 8M5 10v10h14V10M10 20v-6h4v6"/>',
  ruler: '<path d="M3 17 17 3l4 4L7 21zM8 16l1.5 1.5M11 13l1.5 1.5M14 10l1.5 1.5"/>',
  leaf: '<path d="M5 19C5 10 12 4 20 4c0 9-5 15-13 15M5 19c3-6 7-9 11-11"/>',
  hammer: '<path d="M14 4l6 6M11 7l6 6-8.5 8.5a2.1 2.1 0 0 1-3-3zM13 3l8 8-2.5 2.5-8-8z"/>',
  weld: '<path d="M5 21 15 11M14 4l6 6-3 3-6-6zM18 3l1 2M21 6l-2 1M20 10l2 1"/>',
  tractor: '<circle cx="7" cy="17" r="4"/><circle cx="18" cy="19" r="2"/><path d="M7 13V6h6l3 7h4M13 6v4h5"/>',
  store: '<path d="M4 7l1.5-3h13L20 7M4 7h16v3a3 3 0 0 1-6 0 3 3 0 0 1-4 0 3 3 0 0 1-6 0zM5 13v8h14v-8M9 21v-5h6v5"/>',
  truck: '<path d="M2 6h12v11H2zM14 10h4l4 4v3h-8"/><circle cx="7" cy="19" r="2"/><circle cx="17" cy="19" r="2"/>',
  monitor: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M9 20h6M12 16v4"/>',
  shield: '<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/><path d="M9 12l2 2 4-4"/>',
  roller: '<rect x="3" y="3" width="14" height="6" rx="1"/><path d="M17 6h3v5h-8v3M10 14h4v7h-4z"/>',
  car: '<path d="M4 16l1.5-6A2 2 0 0 1 7.4 8.5h9.2a2 2 0 0 1 1.9 1.5L20 16M4 16h16M4 16v4h2.5M20 16v4h-2.5M7 13h.01M17 13h.01"/>',
  music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  heart: '<path d="M12 20.5S4 15.5 4 9.8A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 2.8c0 5.7-8 10.7-8 10.7z"/>',
  scissors: '<circle cx="6" cy="7" r="3"/><circle cx="6" cy="17" r="3"/><path d="M8.5 9 20 19M8.5 15 20 5"/>',
  book: '<path d="M5 3h13a1 1 0 0 1 1 1v17H6a1 1 0 0 1-1-1zM5 19a1 1 0 0 1 1-1h13"/>',
  scale: '<path d="M12 3v18M6 21h12M12 6H5m7 0h7M5 6l-2.5 6a3.5 3.5 0 0 0 5 0zM19 6l-2.5 6a3.5 3.5 0 0 0 5 0z"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="14" r="3.5"/>',
  drone: '<circle cx="5" cy="5" r="2.5"/><circle cx="19" cy="5" r="2.5"/><circle cx="5" cy="19" r="2.5"/><circle cx="19" cy="19" r="2.5"/><rect x="9" y="9" width="6" height="6" rx="1"/><path d="M7 7l2 2M17 7l-2 2M7 17l2-2M17 17l-2-2"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6L12 16.7l-5.4 2.9 1.1-6L3.2 9.4l6.1-.8z"/>',
  bike: '<circle cx="6" cy="17" r="4"/><circle cx="18" cy="17" r="4"/><path d="M6 17 10 8h5l3 9M10 8 8.5 5H6M15 8l-1.5-3h-2"/>',
  feather: '<path d="M20 4c-6 0-13 5-14.5 13.5L4 20l2.5-1.5C15 17 20 10 20 4zM4 20C7 14 11 10 16 7"/>',
  calc: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M9 6h6M9 11h.01M12 11h.01M15 11h.01M9 15h.01M12 15h.01M15 15h.01M9 19h.01M12 19h.01M15 19h.01"/>',
  briefcase: '<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M9 8V6a3 3 0 0 1 6 0v2M3 13h18"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 2-2s-.5-1.5.5-2.5S17 16 18.5 16A3.5 3.5 0 0 0 21 12.5C21 7 17 3 12 3z"/><circle cx="7.5" cy="10" r="1"/><circle cx="12" cy="7.5" r="1"/><circle cx="16.5" cy="10" r="1"/>',
  pen: '<path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19zM14.5 6.5l3 3"/>',
  paw: '<circle cx="7" cy="9" r="2"/><circle cx="12" cy="6.5" r="2"/><circle cx="17" cy="9" r="2"/><path d="M12 12c3.5 0 6 2.5 6 5 0 1.8-1.4 3-3.2 3-1 0-1.7-.4-2.8-.4s-1.8.4-2.8.4C7.4 20 6 18.8 6 17c0-2.5 2.5-5 6-5z"/>',
  code: '<path d="M8 6 3 12l5 6M16 6l5 6-5 6"/>',
  utensils: '<path d="M7 3v7M4.5 3v4a2.5 2.5 0 0 0 5 0V3M7 10v11M17 3c-2 0-3 2.5-3 5.5 0 2.5 1.2 4 3 4v8.5M17 3v9.5"/>',
  generic: '<circle cx="12" cy="12" r="9"/><path d="M12 8v.01M12 11v5"/>'
};
const CATEGORY_ICONS = {
  "חשמלאים": "bolt", "מיזוג אוויר": "snow", "טכנאי גז": "flame",
  "טכנאי מוצרי חשמל": "plug", "טכנאי הגברה ואלקטרוניקה": "speaker",
  "אינסטלטורים": "wrench", "רצפים": "grid", "בניה ושיפוצים": "home",
  "מהנדסים ועיצוב פנים": "ruler", "גינון": "leaf", "עבודות בעץ": "hammer",
  "מסגרות ורתכות": "weld", "נגרות": "hammer", "טרקטורים ותשתיות": "tractor",
  "חנויות וכלי עבודה": "store", "הובלות קטנות": "truck", "טכנאי מחשבים": "monitor",
  "הדברה": "shield", "הנדימן וצבע": "roller", "מכונאי רכב": "car",
  "הגברה וציוד לאירועים": "music", "קוסמטיקה ועיסוי": "heart", "תופרות": "scissors",
  "כורכי ספרים": "book", "עורכי דין": "scale", "צלמים": "camera",
  "צילומי רחפן": "drone", "מוהלים": "star", "תיקוני אופניים": "bike",
  "סופרי סת\"ם": "feather", "רו\"ח ויועצי מס": "calc", "ייעוץ עסקי": "briefcase",
  "סדנאות": "palette", "גרפיקה ועיצוב": "pen", "חיות מחמד": "paw",
  "חינוך והוראה": "book", "מספרות": "scissors",
  "בניית אתרים ואפליקציות": "code", "קייטרינג": "utensils"
};
function catIcon(cat) {
  const p = ICON_PATHS[CATEGORY_ICONS[cat] || "generic"];
  return '<svg class="cat-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + "</svg>";
}

/* ---------- חיפוש חכם לפי בעיה ---------- */
const PROBLEM_RULES = [
  { words: ["מזגן", "מיזוג"], cats: ["מיזוג אוויר"] },
  { words: ["נזילה", "סתימה", "צנרת", "ברז", "אסלה", "ביוב", "אינסטלטור", "מים", "דוד שמש"], cats: ["אינסטלטורים"] },
  { words: ["קצר", "חשמל", "שקע", "תאורה", "לוח חשמל", "חשמלאי"], cats: ["חשמלאים"] },
  { words: ["גז"], cats: ["טכנאי גז"] },
  { words: ["מקרר", "מכונת כביסה", "תנור", "מייבש", "מדיח"], cats: ["טכנאי מוצרי חשמל"] },
  { words: ["גינה", "גינון", "דשא", "עצים", "גיזום", "חירמוש"], cats: ["גינון"] },
  { words: ["צבע", "צביעה", "הנדימן", "תיקונים בבית", "רשתות"], cats: ["הנדימן וצבע"] },
  { words: ["ריצוף", "אריחים", "רצף"], cats: ["רצפים"] },
  { words: ["שיפוץ", "בניה", "בנייה", "שלד", "אבן", "זכוכית", "מקלחון"], cats: ["בניה ושיפוצים"] },
  { words: ["מטבח", "ארון", "נגר"], cats: ["נגרות"] },
  { words: ["פרגולה", "דק", "עץ", "רעפים"], cats: ["עבודות בעץ"] },
  { words: ["ריתוך", "מסגר", "שער ברזל", "גדר"], cats: ["מסגרות ורתכות"] },
  { words: ["הובלה", "הובלות", "העברת דירה"], cats: ["הובלות קטנות"] },
  { words: ["מחשב", "לפטופ"], cats: ["טכנאי מחשבים"] },
  { words: ["מזיקים", "נמלים", "גוקים", "הדברה", "עכברים"], cats: ["הדברה"] },
  { words: ["רכב", "אוטו", "מכונאי"], cats: ["מכונאי רכב"] },
  { words: ["תספורת", "ספר", "מספרה"], cats: ["מספרות"] },
  { words: ["כלב", "חתול", "חיות"], cats: ["חיות מחמד"] },
  { words: ["אתר", "אפליקציה"], cats: ["בניית אתרים ואפליקציות"] },
  { words: ["צילום", "צלם", "וידאו"], cats: ["צלמים"] },
  { words: ["רחפן"], cats: ["צילומי רחפן"] },
  { words: ["אופניים"], cats: ["תיקוני אופניים"] },
  { words: ["שמלה", "תפירה", "תופרת"], cats: ["תופרות"] },
  { words: ["עיסוי", "קוסמטיקה", "איפור", "גבות"], cats: ["קוסמטיקה ועיסוי"] },
  { words: ["הגברה", "דיגי", "אירוע", "קלידן"], cats: ["הגברה וציוד לאירועים"] },
  { words: ["קייטרינג", "אוכל לאירוע"], cats: ["קייטרינג"] },
  { words: ["עורך דין", "משפט"], cats: ["עורכי דין"] },
  { words: ["מס", "חשבונאות", "רואה חשבון"], cats: ["רו\"ח ויועצי מס"] },
  { words: ["מורה", "לימוד", "הוראה", "אבחון"], cats: ["חינוך והוראה"] },
  { words: ["טרקטור", "מחפרון", "תשתיות"], cats: ["טרקטורים ותשתיות"] },
  { words: ["עיצוב פנים", "מהנדס"], cats: ["מהנדסים ועיצוב פנים"] },
  { words: ["גרפיקה", "עיצוב גרפי"], cats: ["גרפיקה ועיצוב"] },
  { words: ["מוהל", "ברית"], cats: ["מוהלים"] }
];

/* ---------- מצב ---------- */
const state = {
  mode: "demo",            // 'demo' | 'firebase'
  catalog: [],             // מאגר מוטמע
  extraPros: [],           // בעלי מקצוע מ-Firestore / demo
  reviews: [],
  user: null,              // {uid,email,displayName,anonymous}
  favorites: [],
  orders: [],
  quoteSelection: [],
  sort: "name",
  adminUid: undefined,     // undefined=לא נבדק, null=אין מנהל, string=uid
  visitorId: lsGet("khp_visitorId", null)
};
if (!state.visitorId) { state.visitorId = uid("visitor"); lsSet("khp_visitorId", state.visitorId); }
function allPros() { return state.catalog.concat(state.extraPros); }
function proById(id) { return allPros().find(p => String(p.id) === String(id)); }
function categories() {
  const map = new Map();
  for (const p of allPros()) for (const c of p.categories) map.set(c, (map.get(c) || 0) + 1);
  return Array.from(map.entries()).map(([name, count]) => ({ name, count }))
    .sort((a, b) => a.name.localeCompare(b.name, "he"));
}
function visibleReviews(proId) {
  return state.reviews.filter(r => String(r.proId) === String(proId) && !r.hidden && !r.deleted)
    .sort((a, b) => b.createdAtMs - a.createdAtMs);
}
function ratingOf(proId) {
  const rs = visibleReviews(proId);
  if (!rs.length) return { avg: null, count: 0, top: null };
  const avg = rs.reduce((s, r) => s + r.rating, 0) / rs.length;
  const top = rs.slice().sort((a, b) => b.rating - a.rating || b.createdAtMs - a.createdAtMs)[0];
  return { avg, count: rs.length, top };
}
function isRealUser() { return !!(state.user && !state.user.anonymous); }
function storageKey() { return isRealUser() ? state.user.uid : "visitor"; }
function authorKey() { return state.user ? state.user.uid : state.visitorId; }

/* ---------- שכבת נתונים ---------- */
const DB = {
  fb: null, auth: null, fs: null,

  isConfigured() {
    const c = window.FIREBASE_CONFIG || {};
    return c.apiKey && !String(c.apiKey).startsWith("REPLACE") && typeof firebase !== "undefined";
  },

  async init() {
    const res = await fetch("data/catalog.json");
    const data = await res.json();
    state.catalog = data.professionals;
    if (this.isConfigured()) {
      state.mode = "firebase";
      this.fb = firebase.initializeApp(window.FIREBASE_CONFIG);
      this.auth = firebase.auth();
      this.fs = firebase.firestore();
      await new Promise(resolve => {
        let first = true;
        this.auth.onAuthStateChanged(async u => {
          state.user = u ? { uid: u.uid, email: u.email, displayName: u.displayName, anonymous: u.isAnonymous } : null;
          if (first) { first = false; resolve(); }
          else { await this.loadPersonal(); render(); }
        });
      });
      if (!state.user) { try { await this.auth.signInAnonymously(); } catch (e) { /* ממשיכים כמבקר */ } }
    } else {
      state.mode = "demo";
      const sess = lsGet("khp_demoSession", null);
      if (sess) state.user = sess;
    }
    await this.refreshPublic();
    await this.loadPersonal();
  },

  async refreshPublic() {
    if (state.mode === "firebase") {
      const [prosSnap, revSnap, adminDoc] = await Promise.all([
        this.fs.collection("professionals").get(),
        this.fs.collection("reviews").get(),
        this.fs.doc("config/admin").get()
      ]);
      state.extraPros = prosSnap.docs.map(d => Object.assign({ id: d.id }, d.data()));
      state.reviews = revSnap.docs.map(d => this.normReview(d.id, d.data()));
      state.adminUid = adminDoc.exists ? adminDoc.data().uid : null;
    } else {
      state.extraPros = lsGet("khp_demoExtraPros", []);
      state.reviews = lsGet("khp_demoReviews", []);
      state.adminUid = lsGet("khp_demoAdminUid", null);
    }
  },
  normReview(id, d) {
    return {
      id, proId: d.proId, rating: d.rating, text: d.text || "",
      displayName: d.displayName || "", authorKey: d.authorKey,
      orderedBadge: !!d.orderedBadge, hidden: !!d.hidden, deleted: !!d.deleted,
      createdAtMs: d.createdAt && d.createdAt.toMillis ? d.createdAt.toMillis() : (d.createdAtMs || 0)
    };
  },

  async loadPersonal() {
    if (state.mode === "firebase" && isRealUser()) {
      const doc = await this.fs.doc("users/" + state.user.uid).get();
      const d = doc.exists ? doc.data() : {};
      state.favorites = d.favorites || [];
      state.orders = d.orders || [];
    } else {
      state.favorites = lsGet("khp_fav_" + storageKey(), []);
      state.orders = lsGet("khp_orders_" + storageKey(), []);
    }
  },
  async savePersonal() {
    if (state.mode === "firebase" && isRealUser()) {
      await this.fs.doc("users/" + state.user.uid).set({
        favorites: state.favorites, orders: state.orders,
        displayName: state.user.displayName || "", email: state.user.email || ""
      }, { merge: true });
    } else {
      lsSet("khp_fav_" + storageKey(), state.favorites);
      lsSet("khp_orders_" + storageKey(), state.orders);
    }
  },
  async mergeVisitorIntoAccount() {
    const vFav = lsGet("khp_fav_visitor", []);
    const vOrders = lsGet("khp_orders_visitor", []);
    let changed = false;
    for (const f of vFav) if (!state.favorites.map(String).includes(String(f))) { state.favorites.push(f); changed = true; }
    const orderIds = new Set(state.orders.map(o => o.id));
    for (const o of vOrders) if (!orderIds.has(o.id)) { state.orders.push(o); changed = true; }
    if (changed) await this.savePersonal();
    lsSet("khp_fav_visitor", []); lsSet("khp_orders_visitor", []);
  },

  /* --- חשבון --- */
  demoUsers() { return lsGet("khp_demoUsers", {}); },
  demoHash(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return "h" + h; },
  async signUp(name, email, password) {
    if (state.mode === "firebase") {
      if (state.user && state.user.anonymous) {
        const cred = firebase.auth.EmailAuthProvider.credential(email, password);
        try { await this.auth.currentUser.linkWithCredential(cred); }
        catch (e) { await this.auth.createUserWithEmailAndPassword(email, password); }
      } else {
        await this.auth.createUserWithEmailAndPassword(email, password);
      }
      await this.auth.currentUser.updateProfile({ displayName: name });
      state.user = { uid: this.auth.currentUser.uid, email, displayName: name, anonymous: false };
    } else {
      const users = this.demoUsers();
      if (users[email]) throw new Error("כתובת המייל כבר רשומה. נסו להתחבר.");
      const user = { uid: uid("demo"), email, displayName: name, anonymous: false };
      users[email] = { uid: user.uid, displayName: name, passHash: this.demoHash(password) };
      lsSet("khp_demoUsers", users);
      state.user = user; lsSet("khp_demoSession", user);
    }
    await this.loadPersonal();
    await this.mergeVisitorIntoAccount();
  },
  async signIn(email, password) {
    if (state.mode === "firebase") {
      await this.auth.signInWithEmailAndPassword(email, password);
      const u = this.auth.currentUser;
      state.user = { uid: u.uid, email: u.email, displayName: u.displayName, anonymous: false };
    } else {
      const rec = this.demoUsers()[email];
      if (!rec || rec.passHash !== this.demoHash(password)) throw new Error("מייל או סיסמה שגויים.");
      state.user = { uid: rec.uid, email, displayName: rec.displayName, anonymous: false };
      lsSet("khp_demoSession", state.user);
    }
    await this.loadPersonal();
    await this.mergeVisitorIntoAccount();
  },
  async signOut() {
    if (state.mode === "firebase") {
      await this.auth.signOut();
      try { await this.auth.signInAnonymously(); } catch (e) { state.user = null; }
    } else { state.user = null; lsSet("khp_demoSession", null); }
    await this.loadPersonal();
  },
  async resetPassword(email) {
    if (state.mode === "firebase") { await this.auth.sendPasswordResetEmail(email); return; }
    throw new Error("במצב demo אין שליחת מייל. אחרי חיבור Firebase יישלח קישור איפוס למייל.");
  },
  async deleteAccount() {
    if (state.mode === "firebase") {
      await this.fs.doc("users/" + state.user.uid).delete().catch(() => {});
      await this.auth.currentUser.delete();
      try { await this.auth.signInAnonymously(); } catch (e) { state.user = null; }
    } else {
      const users = this.demoUsers(); delete users[state.user.email];
      lsSet("khp_demoUsers", users);
      lsSet("khp_fav_" + state.user.uid, []); lsSet("khp_orders_" + state.user.uid, []);
      state.user = null; lsSet("khp_demoSession", null);
    }
    await this.loadPersonal();
  },

  /* --- דירוגים --- */
  reviewLog() { return lsGet("khp_reviewLog", []); },
  checkReviewLimit(proId) {
    const since = Date.now() - 48 * 3600 * 1000;
    const mine = state.reviews.filter(r => r.authorKey === authorKey() && r.createdAtMs > since);
    const log = this.reviewLog().filter(e => e.at > since);
    const all = mine.map(r => ({ proId: String(r.proId), at: r.createdAtMs }))
      .concat(log.filter(e => !mine.some(r => String(r.proId) === String(e.proId) && Math.abs(r.createdAtMs - e.at) < 5000)));
    const same = all.find(e => String(e.proId) === String(proId));
    if (same) return { ok: false, msg: "כבר דירגתם את בעל המקצוע הזה. אפשר לדרג שוב בעוד " + hoursLeft(same.at) + "." };
    if (all.length >= 5) {
      const oldest = Math.min.apply(null, all.map(e => e.at));
      return { ok: false, msg: "הגעתם למגבלת 5 דירוגים ב-48 שעות. אפשר שוב בעוד " + hoursLeft(oldest) + "." };
    }
    return { ok: true };
  },
  async addReview(proId, rating, text, displayName) {
    const limit = this.checkReviewLimit(proId);
    if (!limit.ok) throw new Error(limit.msg);
    const orderedBadge = state.orders.some(o => String(o.proId) === String(proId));
    const base = {
      proId: String(proId), rating, text: text || "", displayName: displayName || "",
      authorKey: authorKey(), orderedBadge, hidden: false, deleted: false
    };
    if (state.mode === "firebase") {
      const ref = await this.fs.collection("reviews").add(Object.assign({}, base, {
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      }));
      state.reviews.push(Object.assign({ id: ref.id, createdAtMs: Date.now() }, base));
    } else {
      const rev = Object.assign({ id: uid("rev"), createdAtMs: Date.now() }, base);
      state.reviews.push(rev);
      lsSet("khp_demoReviews", state.reviews);
    }
    const log = this.reviewLog(); log.push({ proId: String(proId), at: Date.now() });
    lsSet("khp_reviewLog", log.slice(-50));
  },
  async softDeleteReview(review) {
    if (state.mode === "firebase") await this.fs.doc("reviews/" + review.id).update({ deleted: true });
    review.deleted = true;
    if (state.mode === "demo") lsSet("khp_demoReviews", state.reviews);
  },
  async reportReview(review, reason) {
    if (state.mode === "firebase") {
      await this.fs.collection("reviewReports").add({
        reviewId: review.id, proId: String(review.proId), reason: reason || "",
        reporterKey: authorKey(), status: "open",
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    } else {
      const reports = lsGet("khp_demoReports", []);
      reports.push({ id: uid("rep"), reviewId: review.id, proId: String(review.proId),
        reason: reason || "", reporterKey: authorKey(), status: "open", createdAtMs: Date.now() });
      lsSet("khp_demoReports", reports);
    }
  },

  /* --- הצעות והוספה --- */
  phoneExists(phone) {
    const d = String(phone).replace(/\D/g, "");
    return allPros().some(p => p.phone && String(p.phone).replace(/\D/g, "") === d);
  },
  async submitSuggestion(s) {
    if (this.phoneExists(s.phone)) throw new Error("מספר הטלפון הזה כבר קיים במאגר.");
    if (state.mode === "firebase") {
      await this.fs.collection("suggestions").add(Object.assign({}, s, {
        status: "pending", createdAt: firebase.firestore.FieldValue.serverTimestamp()
      }));
    } else {
      const list = lsGet("khp_demoSuggestions", []);
      if (list.some(x => x.status === "pending" && String(x.phone).replace(/\D/g, "") === String(s.phone).replace(/\D/g, "")))
        throw new Error("כבר קיימת הצעה ממתינה עם המספר הזה.");
      list.push(Object.assign({ id: uid("sug"), status: "pending", createdAtMs: Date.now() }, s));
      lsSet("khp_demoSuggestions", list);
    }
  },

  /* --- מנהל --- */
  isAdmin() { return !!(state.user && state.adminUid && state.user.uid === state.adminUid); },
  async claimAdmin() {
    if (!isRealUser()) throw new Error("קודם התחברו עם חשבון המשתמש שלכם.");
    if (state.mode === "firebase") {
      await this.fs.doc("config/admin").set({
        uid: state.user.uid, email: state.user.email || "",
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    } else lsSet("khp_demoAdminUid", state.user.uid);
    state.adminUid = state.user.uid;
  },
  async adminSuggestions() {
    if (state.mode === "firebase") {
      const snap = await this.fs.collection("suggestions").get();
      return snap.docs.map(d => Object.assign({ id: d.id }, d.data(),
        { createdAtMs: d.data().createdAt && d.data().createdAt.toMillis ? d.data().createdAt.toMillis() : 0 }))
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
    }
    return lsGet("khp_demoSuggestions", []).slice().sort((a, b) => b.createdAtMs - a.createdAtMs);
  },
  async adminReports() {
    if (state.mode === "firebase") {
      const snap = await this.fs.collection("reviewReports").get();
      return snap.docs.map(d => Object.assign({ id: d.id }, d.data(),
        { createdAtMs: d.data().createdAt && d.data().createdAt.toMillis ? d.data().createdAt.toMillis() : 0 }))
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
    }
    return lsGet("khp_demoReports", []).slice().sort((a, b) => b.createdAtMs - a.createdAtMs);
  },
  async addProfessionalDirect(p) {
    if (this.phoneExists(p.phone)) throw new Error("מספר הטלפון הזה כבר קיים במאגר.");
    const pro = { name: p.name, phone: p.phone, categories: [p.category], services: p.services || "", location: p.location || "" };
    if (state.mode === "firebase") {
      const ref = await this.fs.collection("professionals").add(pro);
      state.extraPros.push(Object.assign({ id: ref.id }, pro));
    } else {
      const withId = Object.assign({ id: uid("pro") }, pro);
      state.extraPros.push(withId);
      lsSet("khp_demoExtraPros", state.extraPros);
    }
  },
  async handleSuggestion(sug, action) {
    if (action === "approve") {
      await this.addProfessionalDirect({ name: sug.name, phone: sug.phone, category: sug.category, services: sug.services });
      action = "approved";
    }
    if (state.mode === "firebase") {
      if (action === "delete") await this.fs.doc("suggestions/" + sug.id).delete();
      else await this.fs.doc("suggestions/" + sug.id).update({ status: action === "approved" ? "approved" : "handled" });
    } else {
      let list = lsGet("khp_demoSuggestions", []);
      if (action === "delete") list = list.filter(x => x.id !== sug.id);
      else list = list.map(x => x.id === sug.id ? Object.assign({}, x, { status: action === "approved" ? "approved" : "handled" }) : x);
      lsSet("khp_demoSuggestions", list);
    }
  },
  async handleReport(report, action) {
    const review = state.reviews.find(r => r.id === report.reviewId);
    if (review && action !== "dismiss") {
      if (action === "hide") review.hidden = true;
      if (action === "restore") review.hidden = false;
      if (action === "delete") { review.deleted = true; review.hidden = true; }
      if (state.mode === "firebase") {
        if (action === "delete") await this.fs.doc("reviews/" + review.id).delete();
        else await this.fs.doc("reviews/" + review.id).update({ hidden: review.hidden });
      } else lsSet("khp_demoReviews", state.reviews);
    }
    if (state.mode === "firebase") await this.fs.doc("reviewReports/" + report.id).update({ status: "handled" });
    else {
      const list = lsGet("khp_demoReports", []).map(x => x.id === report.id ? Object.assign({}, x, { status: "handled" }) : x);
      lsSet("khp_demoReports", list);
    }
  }
};
function hoursLeft(atMs) {
  const ms = atMs + 48 * 3600 * 1000 - Date.now();
  const h = Math.ceil(ms / 3600000);
  return h <= 1 ? "פחות משעה" : h + " שעות";
}
function friendlyAuthError(e) {
  const code = e && e.code || "";
  const map = {
    "auth/email-already-in-use": "כתובת המייל כבר רשומה. נסו להתחבר.",
    "auth/invalid-email": "כתובת מייל לא תקינה.",
    "auth/weak-password": "הסיסמה חלשה מדי — לפחות 6 תווים.",
    "auth/user-not-found": "מייל או סיסמה שגויים.",
    "auth/wrong-password": "מייל או סיסמה שגויים.",
    "auth/invalid-credential": "מייל או סיסמה שגויים.",
    "auth/requires-recent-login": "מטעמי אבטחה צריך להתחבר מחדש ואז לנסות שוב.",
    "auth/credential-already-in-use": "כתובת המייל כבר רשומה. נסו להתחבר."
  };
  return map[code] || (e && e.message) || "אירעה שגיאה. נסו שוב.";
}

/* ---------- חיפוש ---------- */
function searchPros(query) {
  const q = normalize(query);
  if (!q) return { pros: [], reason: "" };
  const qDigits = q.replace(/\D/g, "");
  // כללי בעיה
  const matchedCats = new Set();
  const qWords = q.split(" ").filter(Boolean);
  for (const rule of PROBLEM_RULES) {
    const hit = rule.words.some(w => {
      const rw = normalize(w);
      if (q.includes(rw)) return true;
      return qWords.some(qw => {
        const tol = rw.length >= 7 ? 2 : rw.length >= 4 ? 1 : 0;
        return tol && levenshtein(qw, rw) <= tol;
      });
    });
    if (hit) rule.cats.forEach(c => matchedCats.add(c));
  }
  const results = [];
  for (const p of allPros()) {
    let reason = "";
    if (matchedCats.size && p.categories.some(c => matchedCats.has(c))) {
      reason = "מתאים לבעיה שחיפשתם — " + p.categories.filter(c => matchedCats.has(c)).join(", ");
    } else if (qDigits.length >= 4 && p.phone && p.phone.replace(/\D/g, "").includes(qDigits)) {
      reason = "מספר הטלפון תואם לחיפוש";
    } else if (normalize(p.name).includes(q) || q.split(" ").every(w => fuzzyWordMatch(w, p.name))) {
      reason = "השם תואם לחיפוש";
    } else if (p.categories.some(c => normalize(c).includes(q) || q.split(" ").every(w => fuzzyWordMatch(w, c)))) {
      reason = "התחום תואם לחיפוש";
    } else if (p.services && q.split(" ").every(w => fuzzyWordMatch(w, p.services))) {
      reason = "השירות תואם לחיפוש";
    } else if (p.location && normalize(p.location).includes(q)) {
      reason = "המיקום תואם לחיפוש";
    }
    if (reason) results.push({ pro: p, reason });
  }
  // אם נמצאה בעיה מוכרת, מציגים רק את התחום הרלוונטי
  const problemOnly = matchedCats.size ? results.filter(r => r.reason.startsWith("מתאים לבעיה")) : results;
  return { pros: problemOnly, reason: matchedCats.size ? Array.from(matchedCats).join(", ") : "" };
}
function sortPros(list) {
  const arr = list.slice();
  if (state.sort === "rating") {
    arr.sort((a, b) => {
      const ra = ratingOf(a.pro ? a.pro.id : a.id), rb = ratingOf(b.pro ? b.pro.id : b.id);
      return (rb.avg || 0) - (ra.avg || 0) || rb.count - ra.count ||
        (a.pro ? a.pro.name : a.name).localeCompare(b.pro ? b.pro.name : b.name, "he");
    });
  } else {
    arr.sort((a, b) => (a.pro ? a.pro.name : a.name).localeCompare(b.pro ? b.pro.name : b.name, "he"));
  }
  return arr;
}

/* ---------- רינדור כללי ---------- */
function starsHtml(avg) {
  const full = Math.round(avg || 0);
  let s = "";
  for (let i = 1; i <= 5; i++) s += '<span class="' + (i <= full ? "" : "off") + '">★</span>';
  return '<span class="stars" aria-label="דירוג ' + (avg ? avg.toFixed(1) : 0) + ' מתוך 5">' + s + "</span>";
}
function initials(name) {
  const parts = String(name).trim().split(/\s+/);
  return esc((parts[0] || "")[0] + (parts[1] ? parts[1][0] : ""));
}
function renderNav() {
  const authPart = isRealUser()
    ? '<a href="#/account">' + esc(state.user.displayName || "החשבון שלי") + '</a><button data-act="signout">יציאה</button>'
    : '<button data-act="auth">התחברות</button>';
  const links =
    '<a href="#/">בית</a><a href="#/favorites">מועדפים</a><a href="#/orders">ההזמנות שלי</a>' +
    '<button data-act="add-pro">הוספת בעל מקצוע</button>' + authPart;
  $("#mainNav").innerHTML = links;
  $("#mobileMenu").innerHTML = links;
}
function renderFooter() {
  const cats = categories();
  $("#footerInner").innerHTML =
    '<div class="footer-grid"><div>' +
    '<a class="logo" href="#/"><span class="logo-mark">★</span><span class="logo-text">בעלי מקצוע <strong>כוכב השחר</strong></span></a>' +
    '<p style="color:var(--muted)">מאגר בעלי המקצוע של כוכב השחר והסביבה — מוצאים, מחייגים ומזמינים עד הבית, בלי מתווכים.</p></div>' +
    '<div><h4>תחומים</h4><div class="footer-cats">' +
    cats.map(c => '<a href="#/category/' + encodeURIComponent(c.name) + '">' + esc(c.name) + "</a>").join("") +
    "</div></div></div>" +
    '<div class="footer-bottom"><span>בעלי מקצוע כוכב השחר</span>' +
    '<span>' + allPros().length + ' בעלי מקצוע · ' + cats.length + ' תחומים</span></div>';
}
function demoNote() {
  return state.mode === "demo"
    ? '<div class="demo-note">מצב הדגמה מקומי — הנתונים נשמרים בדפדפן הזה בלבד. אחרי חיבור Firebase הכול יישמר בענן ויהיה משותף לכולם.</div>'
    : "";
}

function proCard(p, reason) {
  const r = ratingOf(p.id);
  const isFav = state.favorites.map(String).includes(String(p.id));
  const inQuote = state.quoteSelection.map(String).includes(String(p.id));
  const ratingBlock = r.count
    ? '<div class="rating-row"><div><div class="rating-big">' + r.avg.toFixed(2) + "</div>" + starsHtml(r.avg) +
      '</div><div><div class="rating-big">' + r.count + '</div><div class="rating-label">חוות דעת</div></div></div>'
    : '<div class="no-rating">טרם דורג</div>';
  const topReview = r.top && r.top.text
    ? '<div class="top-review">' + starsHtml(r.top.rating) + ' <q>' + esc(r.top.text) + "</q>" +
      (r.top.displayName ? ' <span style="color:var(--muted)">— ' + esc(r.top.displayName) + "</span>" : "") + "</div>"
    : "";
  const phoneBtn = p.phone
    ? '<a class="phone-btn" href="tel:' + esc(p.phone) + '">☎ <span dir="ltr">' + esc(fmtPhone(p.phone)) + "</span></a>"
    : "";
  const actions = [];
  if (p.phone) {
    actions.push('<button class="btn btn-small" data-act="book" data-id="' + esc(p.id) + '">הזמנה עד הבית</button>');
    actions.push('<a class="btn btn-small" target="_blank" rel="noopener" href="https://wa.me/' + waNumber(p.phone) + '">WhatsApp</a>');
    actions.push('<button class="btn btn-small" data-act="quote-toggle" data-id="' + esc(p.id) + '">' +
      (inQuote ? "✓ בבקשת ההצעות" : "הוסף לבקשת הצעות מחיר") + "</button>");
  }
  actions.push('<button class="btn btn-small fav-btn' + (isFav ? " active" : "") + '" data-act="fav" data-id="' + esc(p.id) + '">' +
    (isFav ? "♥ במועדפים" : "♡ מועדף") + "</button>");
  actions.push('<button class="btn btn-small" data-act="share" data-id="' + esc(p.id) + '">שיתוף</button>');
  actions.push('<button class="btn btn-small" data-act="reviews" data-id="' + esc(p.id) + '">חוות דעת (' + r.count + ")</button>");
  return '<article class="pro-card" data-pro="' + esc(p.id) + '">' +
    '<div class="pro-top"><div class="avatar" aria-hidden="true">' + initials(p.name) + "</div>" +
    '<div class="pro-main"><h3 class="pro-name">' + esc(p.name) + "</h3>" +
    '<div class="pro-meta">' + esc(p.categories.join(" · ")) + (p.location ? " · " + esc(p.location) : "") + "</div>" +
    ratingBlock + "</div>" + phoneBtn + "</div>" +
    (p.services ? '<p class="pro-services">' + esc(p.services) + "</p>" : "") +
    topReview +
    (reason ? '<p class="match-note" style="margin-top:10px">' + esc(reason) + "</p>" : "") +
    '<div class="pro-actions">' + actions.join("") + "</div>" +
    '<div class="reviews-slot"></div></article>';
}

function resultsView(title, subtitle, items, opts) {
  opts = opts || {};
  const sorted = sortPros(items);
  const cards = sorted.length
    ? sorted.map(it => proCard(it.pro || it, it.reason || "")).join("")
    : '<div class="empty-state"><p>לא נמצאו תוצאות.</p>' +
      '<button class="btn btn-primary" data-act="add-pro">הוספת בעל מקצוע למאגר</button></div>';
  return '<nav class="breadcrumbs"><a href="#/">בית</a> ← ' + esc(opts.crumb || title) + "</nav>" +
    '<h1 class="page-title">' + (opts.iconCat ? catIcon(opts.iconCat) : "") + esc(title) +
    ' <span class="count">(' + items.length + ")</span></h1>" +
    (subtitle ? '<p class="match-note">' + esc(subtitle) + "</p>" : "") +
    '<div class="results-head"><span></span><div class="sort-row">מיון:' +
    '<button data-act="sort" data-sort="name" class="' + (state.sort === "name" ? "active" : "") + '">לפי שם</button>' +
    '<button data-act="sort" data-sort="rating" class="' + (state.sort === "rating" ? "active" : "") + '">לפי דירוג</button>' +
    "</div></div>" + cards;
}

function homeView() {
  const cats = categories();
  const recent = state.reviews.filter(r => !r.hidden && !r.deleted && r.text)
    .sort((a, b) => b.createdAtMs - a.createdAtMs).slice(0, 3);
  const recentHtml = recent.length
    ? '<section class="block"><h2>חוות דעת אחרונות</h2><div class="trust-grid card-box">' +
      recent.map(r => {
        const p = proById(r.proId);
        return "<div>" + starsHtml(r.rating) +
          '<p style="color:#444;margin-top:8px">״' + esc(r.text) + '״</p>' +
          '<p>' + esc(r.displayName || "תושב/ת") + (p ? " · על " + esc(p.name) : "") + " · " + fmtDate(r.createdAtMs) + "</p></div>";
      }).join("") + "</div></section>"
    : "";
  return demoNote() +
    '<section class="hero"><h1>בעלי מקצוע <span class="accent">בכוכב השחר</span></h1>' +
    '<p class="lead">מה צריך לתקן בבית? חפשו לפי בעיה, שם או תחום — וחייגו או הזמינו עד הבית.</p>' +
    '<form class="hero-search" id="heroSearchForm" role="search">' +
    '<input type="search" id="heroSearchInput" placeholder="למשל: נזילה, קצר בחשמל, מזגן מטפטף…" aria-label="חיפוש בעל מקצוע">' +
    '<button type="submit">חיפוש</button></form>' +
    '<div class="popular">חיפושים נפוצים: ' +
    ["נזילה", "קצר", "מזגן מטפטף", "הובלה", "תספורת"].map(q =>
      '<a href="#/search?q=' + encodeURIComponent(q) + '">' + q + "</a>").join("") + "</div>" +
    '<div class="hero-stats"><strong>' + allPros().length + "</strong> בעלי מקצוע · <strong>" +
    cats.length + "</strong> תחומים · הזמנה ישירה בוואטסאפ</div></section>" +

    '<section class="block"><h2>תחומים</h2><div class="card-box">' +
    '<input class="cat-filter" id="catFilter" type="search" placeholder="חיפוש תחום בכתיבה…" aria-label="סינון תחומים">' +
    '<div class="cat-columns" id="catColumns">' +
    cats.map(c => '<a href="#/category/' + encodeURIComponent(c.name) + '" data-cat="' + esc(normalize(c.name)) + '">' +
      catIcon(c.name) + "<span>" + esc(c.name) + '</span><span class="count">' + c.count + "</span></a>").join("") +
    "</div></div></section>" +

    '<section class="block"><div class="card-box add-pro-cta"><div>' +
    '<h2 style="color:var(--blue-dark);margin:0 0 4px;font-size:1.25rem">מכירים בעל מקצוע שחסר במאגר?</h2>' +
    "<p>הוסיפו אותו — הוא יופיע במאגר אחרי אישור.</p></div>" +
    '<button class="btn btn-primary" data-act="add-pro">＋ הוספת בעל מקצוע</button></div></section>' +

    '<section class="block"><h2>למה דרך המאגר?</h2><div class="trust-grid card-box">' +
    "<div>" + catIcon("חנויות וכלי עבודה").replace("cat-icon", "trust-icon") +
    "<h3>מאגר ישובי</h3><p>בעלי מקצוע מכוכב השחר והסביבה, במאגר אחד מסודר לפי תחומים.</p></div>" +
    "<div>" + '<svg class="trust-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + ICON_PATHS.star + "</svg>" +
    "<h3>דירוגים מתושבים</h3><p>חוות דעת ודירוגים אמיתיים מהשכנים, בלי דירוגים מומצאים.</p></div>" +
    "<div>" + '<svg class="trust-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + ICON_PATHS.shield + "</svg>" +
    "<h3>הזמנה ישירה</h3><p>חיוג או הודעת וואטסאפ מנוסחת ישירות לבעל המקצוע, בלי מתווכים.</p></div>" +
    "</div></section>" + recentHtml;
}

/* ---------- חלונות וטפסים ---------- */
function openModal(html) {
  $("#modalBox").innerHTML = '<button class="modal-close" data-act="close-modal" aria-label="סגירה">✕</button>' + html;
  $("#modalBackdrop").hidden = false;
}
function closeModal() { $("#modalBackdrop").hidden = true; $("#modalBox").innerHTML = ""; }
function field(label, inner, hint) {
  return '<div class="field"><label>' + label + "</label>" + inner +
    (hint ? '<div class="hint">' + hint + "</div>" : "") + "</div>";
}

function bookingModal(proIds, isQuote) {
  const pros = proIds.map(proById).filter(Boolean);
  const title = isQuote ? "בקשת הצעות מחיר" : "הזמנה עד הבית — " + pros[0].name;
  const sent = {};
  openModal("<h2>" + esc(title) + "</h2>" +
    (isQuote ? '<p style="color:var(--muted)">הבקשה תישלח בוואטסאפ לכל אחד מהנבחרים בנפרד: ' +
      pros.map(p => esc(p.name)).join(", ") + "</p>" : "") +
    '<form id="bookingForm">' +
    field("השם שלכם *", '<input name="name" required value="' + esc(isRealUser() ? (state.user.displayName || "") : "") + '">') +
    field("כתובת / שכונה *", '<input name="address" required placeholder="למשל: קול דודי, רחוב…">') +
    field(isQuote ? "מה צריך לעשות? *" : "תיאור העבודה *", '<textarea name="desc" required rows="3"></textarea>') +
    field("דחיפות", '<select name="urgency"><option>רגיל</option><option>דחוף — היום</option><option>גמיש, לא דחוף</option></select>') +
    field("תאריך מועדף", '<input name="date" type="date">') +
    field("שעה מועדפת", '<input name="time" type="time">') +
    field("הערות", '<textarea name="notes" rows="2"></textarea>') +
    '<p style="color:var(--muted);font-size:.9rem">ההזמנה מתאשרת מול בעל המקצוע בוואטסאפ.</p>' +
    '<div class="form-error" id="bookingError"></div>' +
    '<div id="bookingSendArea"><button class="btn btn-primary" type="submit" style="width:100%">' +
    (isQuote ? "הכנת הודעות וואטסאפ" : "שליחה בוואטסאפ") + "</button></div></form>");
  $("#bookingForm").addEventListener("submit", async e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const data = {
      name: fd.get("name").trim(), address: fd.get("address").trim(), desc: fd.get("desc").trim(),
      urgency: fd.get("urgency"), date: fd.get("date"), time: fd.get("time"), notes: fd.get("notes").trim()
    };
    const compose = p =>
      "שלום " + p.name + ", כאן " + data.name + " מכוכב השחר.\n" +
      (isQuote ? "אשמח להצעת מחיר: " : "אשמח להזמין עד הבית: ") + data.desc + "\n" +
      "כתובת: " + data.address + "\nדחיפות: " + data.urgency +
      (data.date ? "\nתאריך מועדף: " + data.date + (data.time ? " בשעה " + data.time : "") : "") +
      (data.notes ? "\nהערות: " + data.notes : "");
    for (const p of pros) {
      state.orders.unshift({
        id: uid("ord"), proId: String(p.id), proName: p.name, phone: p.phone,
        desc: data.desc, address: data.address, urgency: data.urgency,
        date: data.date, time: data.time, notes: data.notes,
        kind: isQuote ? "quote" : "booking", createdAtMs: Date.now()
      });
    }
    await DB.savePersonal();
    if (!isQuote) {
      window.open("https://wa.me/" + waNumber(pros[0].phone) + "?text=" + encodeURIComponent(compose(pros[0])), "_blank");
      closeModal(); toast("ההזמנה נשמרה בהיסטוריה ונפתחה בוואטסאפ");
      return;
    }
    $("#bookingSendArea").innerHTML = pros.map(p =>
      '<a class="btn btn-primary" style="display:block;text-align:center;margin-bottom:8px" target="_blank" rel="noopener" ' +
      'href="https://wa.me/' + waNumber(p.phone) + "?text=" + encodeURIComponent(compose(p)) + '" data-sent="' + esc(p.id) + '">' +
      "שליחה ל" + esc(p.name) + "</a>").join("") +
      '<button class="btn" style="width:100%" data-act="close-modal">סיום</button>';
    $$("#bookingSendArea a[data-sent]").forEach(a => a.addEventListener("click", () => {
      sent[a.dataset.sent] = true;
      a.textContent = "✓ נשלח — " + a.textContent.replace("שליחה ל", "");
      a.classList.remove("btn-primary");
    }));
    state.quoteSelection = []; renderQuoteBar();
    toast("הבקשה נשמרה בהיסטוריה");
  });
}

function shareModal(p) {
  const text = p.name + " — " + p.categories.join(", ") +
    (p.services ? "\n" + p.services : "") +
    (p.location ? "\nמיקום: " + p.location : "") +
    (p.phone ? "\nטלפון: " + fmtPhone(p.phone) : "") +
    "\nמתוך מאגר בעלי מקצוע כוכב השחר";
  openModal("<h2>שיתוף פרטי איש קשר</h2>" +
    field("פרטי " + esc(p.name), '<textarea id="shareText" rows="5" readonly>' + esc(text) + "</textarea>") +
    '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
    '<button class="btn btn-primary" id="copyShareBtn">העתקה</button>' +
    '<a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(text) + '">שיתוף בוואטסאפ</a></div>' +
    '<div class="form-ok" id="copyMsg"></div>');
  const ta = $("#shareText"); ta.focus(); ta.select();
  $("#copyShareBtn").addEventListener("click", async () => {
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch (e) {}
    if (!ok) { ta.focus(); ta.select(); try { ok = document.execCommand("copy"); } catch (e) {} }
    $("#copyMsg").textContent = ok ? "הועתק ✓" : "ההעתקה האוטומטית נכשלה — הטקסט מסומן, העתיקו ידנית (Ctrl+C).";
  });
}

function categoryPickerHtml(idPrefix) {
  return '<div class="cat-picker"><input id="' + idPrefix + 'CatInput" autocomplete="off" ' +
    'placeholder="חיפוש תחום בכתיבה…" required>' +
    '<div class="cat-picker-list" id="' + idPrefix + 'CatList" hidden></div></div>' +
    '<div class="field" id="' + idPrefix + 'OtherWrap" hidden><label>שם התחום החדש *</label>' +
    '<input id="' + idPrefix + 'OtherInput" placeholder="למשל: מנעולנות"></div>';
}
function wireCategoryPicker(idPrefix) {
  const input = $("#" + idPrefix + "CatInput"), list = $("#" + idPrefix + "CatList");
  const otherWrap = $("#" + idPrefix + "OtherWrap"), otherInput = $("#" + idPrefix + "OtherInput");
  function show() {
    const q = normalize(input.value);
    const names = categories().map(c => c.name).filter(n => !q || normalize(n).includes(q) || fuzzyWordMatch(q, n));
    list.innerHTML = names.map(n => '<button type="button" data-cat="' + esc(n) + '">' + esc(n) + "</button>").join("") +
      '<button type="button" data-cat="אחר"><strong>אחר</strong> — תחום חדש</button>';
    list.hidden = false;
    $$("button", list).forEach(b => b.addEventListener("click", () => {
      input.value = b.dataset.cat; list.hidden = true;
      otherWrap.hidden = b.dataset.cat !== "אחר";
      if (!otherWrap.hidden) otherInput.focus();
    }));
  }
  input.addEventListener("focus", show);
  input.addEventListener("input", () => { otherWrap.hidden = input.value !== "אחר"; show(); });
  document.addEventListener("click", function hide(e) {
    if (!list.contains(e.target) && e.target !== input) list.hidden = true;
  });
  return function getCategory() {
    const v = input.value.trim();
    if (v === "אחר") {
      const other = otherInput.value.trim();
      if (!other) throw new Error("כתבו את שם התחום החדש.");
      return other;
    }
    if (!v) throw new Error("בחרו תחום.");
    return v;
  };
}

function addProModal(direct) {
  openModal("<h2>" + (direct ? "הוספה ישירה למאגר" : "הוספת בעל מקצוע") + "</h2>" +
    (direct ? "" : '<p style="color:var(--muted)">הפרטים ייכנסו כהצעה ממתינה ויופיעו במאגר אחרי אישור.</p>') +
    '<form id="addProForm">' +
    field("שם בעל המקצוע *", '<input name="name" required>') +
    field("טלפון *", '<input name="phone" required inputmode="tel" placeholder="05X-XXXXXXX">') +
    field("תחום *", categoryPickerHtml("add")) +
    field("שירות / פרטים", '<textarea name="services" rows="2"></textarea>') +
    '<div class="form-error" id="addProError"></div>' +
    '<button class="btn btn-primary" type="submit" style="width:100%">' +
    (direct ? "הוספה למאגר" : "שליחה לאישור") + "</button></form>");
  const getCategory = wireCategoryPicker("add");
  $("#addProForm").addEventListener("submit", async e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const phone = fd.get("phone").replace(/\D/g, "");
    try {
      if (phone.length < 9) throw new Error("מספר טלפון לא תקין.");
      const payload = { name: fd.get("name").trim(), phone, category: getCategory(), services: fd.get("services").trim() };
      if (direct) { await DB.addProfessionalDirect(payload); toast("בעל המקצוע נוסף למאגר ✓"); }
      else { await DB.submitSuggestion(payload); toast("ההצעה נשלחה ותופיע במאגר אחרי אישור ✓"); }
      closeModal(); render();
    } catch (err) { $("#addProError").textContent = err.message; }
  });
}

function authModal(tab) {
  tab = tab || "login";
  const tabs = '<div class="tabs">' +
    '<button data-tab="login" class="' + (tab === "login" ? "active" : "") + '">התחברות</button>' +
    '<button data-tab="register" class="' + (tab === "register" ? "active" : "") + '">הרשמה</button></div>';
  let body = "";
  if (tab === "login") {
    body = '<form id="authForm">' +
      field("מייל", '<input name="email" type="email" required autocomplete="email">') +
      field("סיסמה", '<input name="password" type="password" required autocomplete="current-password">') +
      '<div class="form-error" id="authError"></div><div class="form-ok" id="authOk"></div>' +
      '<button class="btn btn-primary" type="submit" style="width:100%">התחברות</button>' +
      '<p style="text-align:center;margin-top:14px"><button type="button" id="resetBtn" style="background:none;border:0;color:var(--blue)">שכחתי סיסמה</button></p></form>';
  } else {
    body = '<form id="authForm">' +
      field("שם תצוגה", '<input name="name" required autocomplete="name">') +
      field("מייל", '<input name="email" type="email" required autocomplete="email">') +
      field("סיסמה", '<input name="password" type="password" required minlength="6" autocomplete="new-password">', "לפחות 6 תווים") +
      '<div class="form-error" id="authError"></div>' +
      '<button class="btn btn-primary" type="submit" style="width:100%">הרשמה</button>' +
      '<p style="color:var(--muted);font-size:.9rem">המועדפים וההזמנות שכבר שמרתם במכשיר הזה יעברו לחשבון.</p></form>';
  }
  openModal("<h2>חשבון משתמש</h2>" + tabs + body +
    (state.mode === "demo" ? '<p class="demo-note">מצב demo: החשבון נשמר בדפדפן הזה בלבד.</p>' : ""));
  $$("#modalBox .tabs button").forEach(b => b.addEventListener("click", () => authModal(b.dataset.tab)));
  $("#authForm").addEventListener("submit", async e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      if (tab === "login") await DB.signIn(fd.get("email").trim(), fd.get("password"));
      else await DB.signUp(fd.get("name").trim(), fd.get("email").trim(), fd.get("password"));
      closeModal(); toast(tab === "login" ? "התחברתם ✓" : "החשבון נוצר ✓"); render();
    } catch (err) { $("#authError").textContent = friendlyAuthError(err); }
  });
  const resetBtn = $("#resetBtn");
  if (resetBtn) resetBtn.addEventListener("click", async () => {
    const email = $("#authForm input[name=email]").value.trim();
    if (!email) { $("#authError").textContent = "כתבו קודם את כתובת המייל."; return; }
    try {
      await DB.resetPassword(email);
      $("#authOk").textContent = "נשלח קישור לאיפוס סיסמה למייל ✓";
      $("#authError").textContent = "";
    } catch (err) { $("#authError").textContent = friendlyAuthError(err); }
  });
}

function reviewsPanel(p) {
  const rs = visibleReviews(p.id);
  const list = rs.length ? rs.map(r =>
    '<div class="review-item">' + starsHtml(r.rating) +
    (r.orderedBadge ? '<span class="badge">הזמין דרך האפליקציה</span>' : "") +
    (r.text ? '<div style="margin-top:4px">' + esc(r.text) + "</div>" : "") +
    '<div class="meta">' + esc(r.displayName || "תושב/ת") + " · " + fmtDate(r.createdAtMs) + "</div>" +
    '<div class="review-actions">' +
    (r.authorKey === authorKey()
      ? '<button data-act="delete-review" data-id="' + esc(r.id) + '">מחיקת התגובה שלי</button>'
      : '<button data-act="report-review" data-id="' + esc(r.id) + '">דיווח על תגובה</button>') +
    "</div></div>").join("")
    : '<p style="color:var(--muted)">אין עדיין חוות דעת. היו הראשונים לדרג.</p>';
  return '<div class="reviews-panel"><h4 style="margin:0 0 8px;color:var(--blue-dark)">חוות דעת על ' + esc(p.name) + "</h4>" +
    list +
    '<form class="review-form" data-pro="' + esc(p.id) + '" style="margin-top:16px">' +
    '<div class="field"><label>הדירוג שלכם *</label><div class="star-input" role="radiogroup" aria-label="דירוג">' +
    [1, 2, 3, 4, 5].map(n => '<button type="button" data-star="' + n + '" aria-label="' + n + ' כוכבים">★</button>').join("") +
    "</div></div>" +
    field("חוות דעת", '<textarea name="text" rows="2" maxlength="1000"></textarea>') +
    field("שם לתצוגה (לא חובה)", '<input name="displayName" maxlength="60" value="' +
      esc(isRealUser() ? (state.user.displayName || "") : "") + '">') +
    '<div class="form-error"></div>' +
    '<button class="btn btn-primary btn-small" type="submit">פרסום דירוג</button></form></div>';
}
function wireReviewForm(scope) {
  const form = $(".review-form", scope);
  if (!form) return;
  let rating = 0;
  $$(".star-input button", form).forEach(b => b.addEventListener("click", () => {
    rating = Number(b.dataset.star);
    $$(".star-input button", form).forEach(x => x.classList.toggle("on", Number(x.dataset.star) <= rating));
  }));
  form.addEventListener("submit", async e => {
    e.preventDefault();
    const errEl = $(".form-error", form);
    if (!rating) { errEl.textContent = "בחרו דירוג בכוכבים."; return; }
    const fd = new FormData(form);
    try {
      await DB.addReview(form.dataset.pro, rating, fd.get("text").trim(), fd.get("displayName").trim());
      toast("הדירוג פורסם ✓"); render();
    } catch (err) { errEl.textContent = err.message; }
  });
}

/* ---------- מסכים נוספים ---------- */
function favoritesView() {
  const favs = state.favorites.map(proById).filter(Boolean);
  return '<nav class="breadcrumbs"><a href="#/">בית</a> ← מועדפים</nav>' +
    '<h1 class="page-title">המועדפים שלי <span class="count">(' + favs.length + ")</span></h1>" +
    (isRealUser() ? "" : '<p class="match-note">המועדפים נשמרים במכשיר הזה. התחברו עם חשבון כדי לשמור אותם בין מכשירים.</p>') +
    (favs.length ? sortPros(favs).map(p => proCard(p)).join("")
      : '<div class="empty-state">אין עדיין מועדפים. לחצו ♡ על בעל מקצוע כדי לשמור אותו כאן.</div>');
}
function ordersView() {
  const orders = state.orders.slice().sort((a, b) => b.createdAtMs - a.createdAtMs);
  return '<nav class="breadcrumbs"><a href="#/">בית</a> ← ההזמנות שלי</nav>' +
    '<h1 class="page-title">ההזמנות שלי <span class="count">(' + orders.length + ")</span></h1>" +
    (isRealUser() ? "" : '<p class="match-note">ההיסטוריה נשמרת במכשיר הזה. התחברו עם חשבון כדי לשמור אותה בין מכשירים.</p>') +
    (orders.length ? orders.map(o =>
      '<div class="list-item"><h3>' + esc(o.proName) +
      (o.kind === "quote" ? '<span class="badge">בקשת הצעת מחיר</span>' : "") + "</h3>" +
      '<div class="meta">' + fmtDate(o.createdAtMs) + " · " + esc(o.desc || "") +
      (o.address ? " · " + esc(o.address) : "") + (o.urgency ? " · " + esc(o.urgency) : "") + "</div>" +
      '<div class="row-actions">' +
      (o.phone ? '<a class="btn btn-small" href="tel:' + esc(o.phone) + '">חיוג</a>' +
        '<button class="btn btn-small" data-act="book" data-id="' + esc(o.proId) + '">הזמנה חוזרת</button>' : "") +
      '<button class="btn btn-small btn-danger" data-act="delete-order" data-id="' + esc(o.id) + '">מחיקה מההיסטוריה</button>' +
      "</div></div>").join("")
      : '<div class="empty-state">אין עדיין הזמנות. הזמנה עד הבית תישמר כאן.</div>');
}
function accountView() {
  if (!isRealUser()) {
    return '<h1 class="page-title">החשבון שלי</h1>' +
      '<div class="empty-state"><p>התחברו כדי לשמור מועדפים והזמנות בין מכשירים.</p>' +
      '<button class="btn btn-primary" data-act="auth">התחברות / הרשמה</button></div>';
  }
  return '<h1 class="page-title">החשבון שלי</h1><div class="card-box">' +
    "<p><strong>שם:</strong> " + esc(state.user.displayName || "—") + "</p>" +
    "<p><strong>מייל:</strong> " + esc(state.user.email || "—") + "</p>" +
    "<p><strong>מועדפים:</strong> " + state.favorites.length + " · <strong>הזמנות:</strong> " + state.orders.length + "</p>" +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:16px">' +
    '<a class="btn" href="#/favorites">המועדפים שלי</a><a class="btn" href="#/orders">ההזמנות שלי</a>' +
    '<button class="btn" data-act="signout">יציאה</button>' +
    '<button class="btn btn-danger" data-act="delete-account">מחיקת חשבון</button></div></div>';
}

let adminTab = "suggestions";
async function adminView() {
  if (!isRealUser()) {
    return '<h1 class="page-title">אזור מנהל</h1>' +
      '<div class="empty-state"><p>התחברו עם חשבון המשתמש של המנהל.</p>' +
      '<button class="btn btn-primary" data-act="auth">התחברות</button></div>';
  }
  if (state.adminUid == null) {
    return '<h1 class="page-title">אזור מנהל</h1><div class="card-box">' +
      "<p>עדיין לא נקבע מנהל לאתר. המשתמש המחובר הראשון שיקבע את עצמו יהפוך למנהל היחיד — עשו זאת מיד אחרי הפריסה.</p>" +
      '<p>מחוברים כעת כ: <strong>' + esc(state.user.email || "") + "</strong></p>" +
      '<button class="btn btn-primary" data-act="claim-admin">קביעת החשבון שלי כמנהל</button></div>';
  }
  if (!DB.isAdmin()) {
    return '<h1 class="page-title">אזור מנהל</h1>' +
      '<div class="empty-state">החשבון הזה אינו חשבון המנהל.</div>';
  }
  const [suggestions, reports] = await Promise.all([DB.adminSuggestions(), DB.adminReports()]);
  const pending = suggestions.filter(s => s.status === "pending");
  const openReports = reports.filter(r => r.status === "open");
  let body = "";
  if (adminTab === "suggestions") {
    body = pending.length ? pending.map(s =>
      '<div class="list-item"><h3>' + esc(s.name) + "</h3>" +
      '<div class="meta">' + esc(s.category) + ' · <span dir="ltr">' + esc(fmtPhone(s.phone)) + "</span> · " + fmtDate(s.createdAtMs) + "</div>" +
      (s.services ? "<p>" + esc(s.services) + "</p>" : "") +
      '<div class="row-actions">' +
      '<button class="btn btn-small btn-primary" data-act="sug-approve" data-id="' + esc(s.id) + '">אישור והוספה למאגר</button>' +
      '<button class="btn btn-small" data-act="sug-handled" data-id="' + esc(s.id) + '">סימון כטופלה</button>' +
      '<button class="btn btn-small btn-danger" data-act="sug-delete" data-id="' + esc(s.id) + '">מחיקה</button></div></div>').join("")
      : '<div class="empty-state">אין הצעות ממתינות.</div>';
    const done = suggestions.filter(s => s.status !== "pending");
    if (done.length) body += '<h3 style="color:var(--muted)">טופלו (' + done.length + ")</h3>" + done.map(s =>
      '<div class="list-item"><h3>' + esc(s.name) + '</h3><div class="meta">' + esc(s.category) + " · " +
      (s.status === "approved" ? "אושרה ונוספה" : "טופלה") + " · " + fmtDate(s.createdAtMs) + "</div></div>").join("");
  } else if (adminTab === "reports") {
    body = openReports.length ? openReports.map(r => {
      const review = state.reviews.find(x => x.id === r.reviewId);
      const p = review ? proById(review.proId) : null;
      return '<div class="list-item"><h3>תגובה על ' + esc(p ? p.name : "בעל מקצוע") + "</h3>" +
        (review ? starsHtml(review.rating) + "<p>" + esc(review.text || "(בלי טקסט)") + "</p>" +
          '<div class="meta">' + esc(review.displayName || "תושב/ת") + " · " + fmtDate(review.createdAtMs) +
          (review.hidden ? " · מוסתרת כרגע" : "") + "</div>"
          : '<p style="color:var(--muted)">התגובה כבר לא קיימת.</p>') +
        (r.reason ? '<p>סיבת הדיווח: ' + esc(r.reason) + "</p>" : "") +
        '<div class="row-actions">' +
        (review && !review.hidden ? '<button class="btn btn-small" data-act="rep-hide" data-id="' + esc(r.id) + '">הסתרת התגובה</button>' : "") +
        (review && review.hidden ? '<button class="btn btn-small" data-act="rep-restore" data-id="' + esc(r.id) + '">שחזור התגובה</button>' : "") +
        (review ? '<button class="btn btn-small btn-danger" data-act="rep-delete" data-id="' + esc(r.id) + '">מחיקת התגובה</button>' : "") +
        '<button class="btn btn-small" data-act="rep-dismiss" data-id="' + esc(r.id) + '">סגירת הדיווח</button></div></div>';
    }).join("") : '<div class="empty-state">אין דיווחים פתוחים.</div>';
  } else {
    body = '<div class="card-box"><p style="color:var(--muted)">הוספה ישירה למאגר, בלי שלב אישור.</p>' +
      '<button class="btn btn-primary" data-act="add-pro-direct">＋ הוספת בעל מקצוע למאגר</button></div>';
  }
  return '<h1 class="page-title">אזור מנהל</h1>' + demoNote() +
    '<div class="admin-tabs tabs" style="border:0">' +
    '<button data-act="admin-tab" data-tab="suggestions" class="' + (adminTab === "suggestions" ? "active" : "") + '">הצעות (' + pending.length + ")</button>" +
    '<button data-act="admin-tab" data-tab="reports" class="' + (adminTab === "reports" ? "active" : "") + '">תגובות מדווחות (' + openReports.length + ")</button>" +
    '<button data-act="admin-tab" data-tab="add" class="' + (adminTab === "add" ? "active" : "") + '">הוספה ישירה</button></div>' + body;
}

/* ---------- סרגל בקשת הצעות ---------- */
function renderQuoteBar() {
  const bar = $("#quoteBar");
  const pros = state.quoteSelection.map(proById).filter(Boolean);
  if (!pros.length) { bar.hidden = true; document.body.classList.remove("has-quote-bar"); return; }
  bar.hidden = false; document.body.classList.add("has-quote-bar");
  bar.innerHTML = '<div class="quote-bar-inner"><div class="names">בקשת הצעות מחיר (' +
    pros.length + " מתוך 3): " + pros.map(p => esc(p.name)).join(", ") + "</div>" +
    '<button data-act="quote-open">שליחת בקשה</button>' +
    '<button class="clear" data-act="quote-clear">ניקוי</button></div>';
}
function toggleQuote(id) {
  const p = proById(id);
  const idx = state.quoteSelection.map(String).indexOf(String(id));
  if (idx >= 0) { state.quoteSelection.splice(idx, 1); renderQuoteBar(); render(); return; }
  if (state.quoteSelection.length >= 3) { toast("אפשר לבקש הצעות מעד 3 בעלי מקצוע."); return; }
  if (state.quoteSelection.length) {
    const selected = state.quoteSelection.map(proById).filter(Boolean);
    const common = selected.reduce((acc, x) => acc.filter(c => x.categories.includes(c)), selected[0].categories.slice());
    if (!p.categories.some(c => common.includes(c))) {
      toast("אפשר לבקש הצעות רק מבעלי מקצוע מאותו תחום (" + common.join(", ") + ").");
      return;
    }
  }
  state.quoteSelection.push(id);
  renderQuoteBar(); render();
}

/* ---------- פעולות ---------- */
document.addEventListener("click", async e => {
  const el = e.target.closest("[data-act]");
  if (e.target.id === "modalBackdrop") { closeModal(); return; }
  if (!el) return;
  const act = el.dataset.act, id = el.dataset.id;
  try {
    if (act === "close-modal") closeModal();
    else if (act === "auth") { $("#mobileMenu").hidden = true; authModal("login"); }
    else if (act === "signout") { await DB.signOut(); toast("יצאתם מהחשבון"); render(); }
    else if (act === "add-pro") { $("#mobileMenu").hidden = true; addProModal(false); }
    else if (act === "add-pro-direct") addProModal(true);
    else if (act === "book") bookingModal([id], false);
    else if (act === "share") shareModal(proById(id));
    else if (act === "fav") {
      const favs = state.favorites.map(String);
      if (favs.includes(String(id))) state.favorites = state.favorites.filter(f => String(f) !== String(id));
      else state.favorites.push(id);
      await DB.savePersonal(); render();
    }
    else if (act === "quote-toggle") toggleQuote(id);
    else if (act === "quote-clear") { state.quoteSelection = []; renderQuoteBar(); render(); }
    else if (act === "quote-open") bookingModal(state.quoteSelection.slice(), true);
    else if (act === "sort") { state.sort = el.dataset.sort; render(); }
    else if (act === "reviews") {
      const card = el.closest(".pro-card"), slot = $(".reviews-slot", card);
      if (slot.innerHTML) { slot.innerHTML = ""; return; }
      slot.innerHTML = reviewsPanel(proById(id));
      wireReviewForm(slot);
    }
    else if (act === "delete-review") {
      if (!confirm("למחוק את התגובה שלכם?")) return;
      const review = state.reviews.find(r => r.id === id);
      await DB.softDeleteReview(review);
      toast("התגובה נמחקה"); render();
    }
    else if (act === "report-review") {
      const reason = prompt("למה אתם מדווחים על התגובה? (לא חובה)");
      if (reason === null) return;
      const review = state.reviews.find(r => r.id === id);
      await DB.reportReview(review, reason.trim());
      toast("הדיווח נשלח למנהל ✓");
    }
    else if (act === "delete-order") {
      state.orders = state.orders.filter(o => o.id !== id);
      await DB.savePersonal(); render();
    }
    else if (act === "delete-account") {
      if (!confirm("למחוק את החשבון לצמיתות? המועדפים וההזמנות יימחקו.")) return;
      await DB.deleteAccount();
      toast("החשבון נמחק"); location.hash = "#/"; render();
    }
    else if (act === "claim-admin") {
      if (!confirm("לקבוע את החשבון הזה כמנהל היחיד של האתר?")) return;
      await DB.claimAdmin(); toast("נקבעתם כמנהל ✓"); render();
    }
    else if (act === "admin-tab") { adminTab = el.dataset.tab; render(); }
    else if (act.startsWith("sug-") || act.startsWith("rep-")) {
      const [suggestions, reports] = await Promise.all([DB.adminSuggestions(), DB.adminReports()]);
      if (act === "sug-approve") await DB.handleSuggestion(suggestions.find(s => s.id === id), "approve");
      else if (act === "sug-handled") await DB.handleSuggestion(suggestions.find(s => s.id === id), "handled");
      else if (act === "sug-delete") { if (confirm("למחוק את ההצעה?")) await DB.handleSuggestion(suggestions.find(s => s.id === id), "delete"); }
      else if (act === "rep-hide") await DB.handleReport(reports.find(r => r.id === id), "hide");
      else if (act === "rep-restore") await DB.handleReport(reports.find(r => r.id === id), "restore");
      else if (act === "rep-delete") { if (confirm("למחוק את התגובה לצמיתות?")) await DB.handleReport(reports.find(r => r.id === id), "delete"); }
      else if (act === "rep-dismiss") await DB.handleReport(reports.find(r => r.id === id), "dismiss");
      toast("בוצע ✓"); render();
    }
  } catch (err) {
    toast(friendlyAuthError(err));
  }
});
$("#hamburgerBtn").addEventListener("click", () => {
  const menu = $("#mobileMenu");
  menu.hidden = !menu.hidden;
  $("#hamburgerBtn").setAttribute("aria-expanded", String(!menu.hidden));
});
$("#headerSearchForm").addEventListener("submit", e => {
  e.preventDefault();
  const q = $("#headerSearchInput").value.trim();
  if (q) location.hash = "#/search?q=" + encodeURIComponent(q);
});

/* ---------- ניווט ---------- */
async function render() {
  renderNav(); renderFooter(); renderQuoteBar();
  const hash = location.hash || "#/";
  const app = $("#app");
  window.scrollTo(0, 0);
  if (hash === "#admin") { app.innerHTML = await adminView(); return; }
  if (hash === "#/" || hash === "#" || hash === "") {
    app.innerHTML = homeView();
    const heroForm = $("#heroSearchForm");
    if (heroForm) heroForm.addEventListener("submit", e => {
      e.preventDefault();
      const q = $("#heroSearchInput").value.trim();
      if (q) location.hash = "#/search?q=" + encodeURIComponent(q);
    });
    const catFilter = $("#catFilter");
    if (catFilter) catFilter.addEventListener("input", () => {
      const q = normalize(catFilter.value);
      $$("#catColumns a").forEach(a => {
        a.style.display = !q || a.dataset.cat.includes(q) || fuzzyWordMatch(q, a.dataset.cat) ? "" : "none";
      });
    });
    return;
  }
  if (hash.startsWith("#/category/")) {
    const cat = decodeURIComponent(hash.slice("#/category/".length));
    const pros = allPros().filter(p => p.categories.includes(cat));
    app.innerHTML = resultsView(cat, "", pros, { iconCat: cat });
    return;
  }
  if (hash.startsWith("#/search")) {
    const q = new URLSearchParams(hash.split("?")[1] || "").get("q") || "";
    const { pros, reason } = searchPros(q);
    app.innerHTML = resultsView('תוצאות עבור "' + q + '"',
      reason ? "הצגנו בעלי מקצוע בתחום: " + reason : "", pros, { crumb: "חיפוש" });
    return;
  }
  if (hash === "#/favorites") { app.innerHTML = favoritesView(); return; }
  if (hash === "#/orders") { app.innerHTML = ordersView(); return; }
  if (hash === "#/account") { app.innerHTML = accountView(); return; }
  app.innerHTML = homeView();
}
window.addEventListener("hashchange", render);

(async function init() {
  try {
    await DB.init();
  } catch (e) {
    $("#app").innerHTML = '<div class="empty-state">אירעה שגיאה בטעינת האתר. נסו לרענן.</div>';
    console.error(e);
    return;
  }
  render();
})();
