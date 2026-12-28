// Eldo — fond d'écran verrouillé (Scriptable). Décor animé figé du jour + chiffres.
// Décor : 7 thèmes (un par jour) x 3 niveaux selon le bénéfice : normal, objectif atteint (or), 2x l'objectif (rayons d'or).
// Entrée du raccourci (facultatif) : 1 = hier, 2 = avant-hier… (jusqu'à 6), ou un nom de thème (« feu »).
const BASE = "https://raw.githubusercontent.com/Benjilab1/eldo-stats/main/";
const fm = FileManager.local(), dir = fm.documentsDirectory();
const NAMES = ["GLACE", "NEON", "OCEAN", "MATRIX", "FEU", "ROYAL", "SUNSET"];
const JOLI = ["GLACE", "NÉON", "OCÉAN", "MATRIX", "FEU", "ROYAL", "SUNSET"];
const ACC = ["#7fe7ff", "#ff5fc4", "#3df0d8", "#39ff7a", "#ff8a3a", "#c9a2ff", "#ffb07a"];
const JR = ["DIM.", "LUN.", "MAR.", "MER.", "JEU.", "VEN.", "SAM."];
const GOLD = "#ffd36a";

const inp = String((typeof args !== "undefined" && (args.shortcutParameter || (args.plainTexts && args.plainTexts[0]))) || "").trim();
// Sans entrée : un chiffre à la fin du nom du script choisit le jour (« EldoWallpaper 1 » = hier)
const nomJour = (Script.name().match(/(\d)\s*$/) || [])[1];
const OFF = Math.max(0, Math.min(6, parseInt(inp || nomJour, 10) || 0));
const force = NAMES.indexOf(inp.toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""));

let d = null;
try {
  const r = new Request(BASE + "stats.json?t=" + Date.now()); r.timeoutInterval = 10;
  d = await r.loadJSON(); Keychain.set("eldo_cache", JSON.stringify(d));
} catch (e) { if (Keychain.contains("eldo_cache")) d = JSON.parse(Keychain.get("eldo_cache")); }
if (!d) throw new Error("Eldo : pas de connexion");

const iso = (x) => x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0");
const day = (o) => { const x = new Date(); x.setHours(12, 0, 0, 0); x.setDate(x.getDate() - o); return x; };
const fmt = (n) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
const V = {}; (d.jours7 || []).forEach((x) => { V[x.d] = x.v; });
V[iso(day(0))] = d.date === iso(day(0)) ? d.jour : 0;
const D = day(OFF), key = iso(D), val = V[key], obj = d.objectifJour || d.objectif || 115;
const v = val === undefined ? 0 : val, pct = v / obj;
const niv = pct >= 2 ? 2 : pct >= 1 ? 1 : 0;
const record = OFF === 0 && d.bestDay && v > d.bestDay.v;
const th = force >= 0 ? force : D.getDay(), A = niv ? GOLD : ACC[th];

// Décor : téléchargé une fois puis gardé sur le téléphone
async function decor() {
  const n = "fond_" + NAMES[th] + "_" + niv + ".jpg", p = fm.joinPath(dir, "eldo1_" + n);
  if (!fm.fileExists(p)) {
    const r = new Request(BASE + "widget/img/" + n); r.timeoutInterval = 20;
    const b = await r.load();
    if (r.response && r.response.statusCode && r.response.statusCode !== 200) throw new Error("décor");
    fm.write(p, b);
  }
  return fm.readImage(p);
}

const S = Device.screenSize(), k = S.width / 393, W = 393, H = S.height / k;
const c = new DrawContext(); c.size = S; c.opaque = true; c.respectScreenScale = true;
const R = (x, y, w, h) => new Rect(x * k, y * k, w * k, h * k);
const col = (h, a) => new Color(h, a === undefined ? 1 : a);
try {
  const im = await decor(), q = Math.max(W / im.size.width, H / im.size.height), w = im.size.width * q, h = im.size.height * q;
  c.drawImageInRect(im, R((W - w) / 2, (H - h) * 0.4, w, h));
} catch (e) { c.setFillColor(col("#0b0420")); c.fillRect(R(0, 0, W, H)); }

const T = (s, x, y, w, size, f, color, al) => {
  c.setFont(Font[f || "boldRoundedSystemFont"](size * k)); c.setTextColor(color || Color.white());
  if (al === "r") c.setTextAlignedRight(); else if (al === "l") c.setTextAlignedLeft(); else c.setTextAlignedCenter();
  c.drawTextInRect(s, R(x, y, w, size * 1.3));
};
const card = (x, y, w, h, r, fill, line) => {
  const p = new Path(); p.addRoundedRect(R(x, y, w, h), r * k, r * k);
  c.addPath(p); c.setFillColor(fill); c.fillPath();
  if (line) { const p2 = new Path(); p2.addRoundedRect(R(x, y, w, h), r * k, r * k); c.addPath(p2); c.setStrokeColor(line); c.setLineWidth(1 * k); c.strokePath(); }
};
const arc = (cx, cy, r, f, lw, color) => {
  const p = new Path(), n = Math.max(2, Math.round(140 * f));
  for (let i = 0; i <= n; i++) {
    const a = -Math.PI / 2 + (i / n) * f * 2 * Math.PI, pt = new Point((cx + r * Math.cos(a)) * k, (cy + r * Math.sin(a)) * k);
    i ? p.addLine(pt) : p.move(pt);
  }
  c.addPath(p); c.setStrokeColor(color); c.setLineWidth(lw * k); c.strokePath();
};
const INK = col("#05030f", 0.5), EDGE = col("#ffffff", 0.16), SOFT = col("#ffffff", 0.78);

// Anneau du jour
const cx = W / 2, cy = 326, r = 94;
c.setFillColor(col("#05030f", 0.68)); c.fillEllipse(R(cx - r, cy - r, 2 * r, 2 * r));
arc(cx, cy, r, 1, 9, col("#ffffff", 0.2));
if (pct > 0) {
  const f = Math.min(1, pct);
  for (let i = 3; i > 0; i--) arc(cx, cy, r, f, 9 + i * 5, col(A, 0.1));
  arc(cx, cy, r, f, 9, col(A));
  const e = -Math.PI / 2 + f * 2 * Math.PI, ex = cx + r * Math.cos(e), ey = cy + r * Math.sin(e);
  c.setFillColor(Color.white()); c.fillEllipse(R(ex - 5.5, ey - 5.5, 11, 11));
}
const titre = OFF === 0 ? (record ? "RECORD 👑" : "AUJOURD'HUI") : OFF === 1 ? "HIER" : OFF === 2 ? "AVANT-HIER" : "IL Y A " + OFF + " JOURS";
T(titre, cx - 80, cy - 52, 160, 13, "boldRoundedSystemFont", col(A));
const s = val === undefined ? "—" : fmt(v) + " $";
T(s, cx - 90, cy - 34, 180, s.length > 7 ? 36 : 46, "heavyRoundedSystemFont");
const lo = d.log || [], lg = lo.length && lo[0].t.slice(0, 10) < key ? lo.filter((x) => x.t.slice(0, 10) === key).length : 0; // rien si la liste ne couvre pas tout le jour
T((niv === 2 ? "×" + (pct >= 10 ? Math.floor(pct) : pct.toFixed(1)) + " l'objectif" : niv ? "objectif atteint ✓" : Math.round(100 * pct) + " % de " + obj + " $"), cx - 80, cy + 21, 160, 13, "semiboldRoundedSystemFont", SOFT);
if (lg) T(lg + " ventes", cx - 60, cy + 40, 120, 13, "semiboldRoundedSystemFont", SOFT);

// Hier / avant-hier
const J = [OFF + 1, OFF + 2].map((o) => { const x = day(o); return { l: OFF === 0 ? (o === 1 ? "HIER" : "AVANT-HIER") : JR[x.getDay()] + " " + x.getDate(), v: V[iso(x)] }; });
J.forEach((x, i) => {
  const X = 20 + i * 181, ok = x.v >= obj;
  card(X, 446, 172, 56, 18, INK, ok ? col(GOLD, 0.55) : EDGE);
  T(x.l, X + 14, 453, 144, 12, "boldRoundedSystemFont", SOFT, "l");
  T(x.v === undefined ? "—" : fmt(x.v) + " $", X + 14, 468, 144, 23, "heavyRoundedSystemFont", ok ? col("#ffe39a") : Color.white(), "l");
});

// Semaine : 7 barres
card(20, 511, 353, 130, 20, INK, EDGE);
const B = []; for (let i = 6; i >= 0; i--) { const x = day(i); B.push({ i, l: JR[x.getDay()].slice(0, 1), v: V[iso(x)] || 0 }); }
const mx = Math.max(obj, ...B.map((b) => b.v)), bh = (x) => Math.max(4, 66 * Math.sqrt(x / mx)); // racine : un jour énorme n'écrase pas les autres
B.forEach((b, i) => {
  const X = 34 + i * 47.5, h = bh(b.v), on = b.i === OFF, ok = b.v >= obj;
  const p = new Path(); p.addRoundedRect(R(X, 616 - h, 40, h), Math.min(7, h / 2) * k, Math.min(7, h / 2) * k);
  c.addPath(p); c.setFillColor(on ? Color.white() : ok ? col(A, 0.95) : col("#ffffff", 0.32)); c.fillPath();
  T(fmt(b.v), X - 5, 616 - h - 16, 50, 11, "boldRoundedSystemFont", on ? Color.white() : SOFT);
  T(b.l, X, 620, 40, 12, on ? "heavyRoundedSystemFont" : "semiboldRoundedSystemFont", on ? Color.white() : SOFT);
});

// Chiffres
card(20, 650, 353, 54, 18, INK, EDGE);
const mond = (x) => { const m = new Date(x); m.setHours(0, 0, 0, 0); m.setDate(m.getDate() - ((m.getDay() + 6) % 7)); return m.getTime(); };
const last = new Date(d.date + "T12:00:00"), now = new Date();
[["SEMAINE", fmt(mond(now) === mond(last) ? d.semaine : 0) + " $"], [now.getMonth() === last.getMonth() ? (d.moisNom || "MOIS").toUpperCase() : "MOIS", fmt(now.getMonth() === last.getMonth() ? d.mois : 0) + " $"], ["STOCK", fmt(d.stock)], ["SÉRIE", "🔥 " + (d.streak || 0)]].forEach((a, i) => {
  T(a[0], 24 + i * 86.5, 658, 86, 11, "boldRoundedSystemFont", SOFT);
  T(a[1], 24 + i * 86.5, 673, 86, 17, "heavyRoundedSystemFont");
});
T(JOLI[th] + "  ·  " + JR[D.getDay()] + " " + D.getDate() + "  ·  MAJ " + (d.maj || "").slice(11, 16), 20, 711, 353, 11, "semiboldRoundedSystemFont", SOFT);

if (record) {
  let z = D.getDate() * 97 + 7; const q = () => { z = (z * 16807) % 2147483647; return z / 2147483647; };
  const cf = ["#ff3fb4", "#3ff0ff", "#ffd23f", "#39ff7a", "#b38bff"];
  for (let i = 0; i < 90; i++) { c.setFillColor(col(cf[i % 5], 0.9)); c.fillRect(R(q() * W, 200 + q() * 250, 3 + q() * 5, 2 + q() * 3)); }
}

const img = c.getImage();
if (config.runsInApp && !inp && !config.runsWithSiri) await QuickLook.present(img, true);
Script.setShortcutOutput(Data.fromPNG(img).toBase64String()); // le raccourci décode ce texte en image
Script.complete();
