// Eldo Widget — Scriptable (iOS) — version « thèmes vivants »
// Le fond change selon : 1) le jour de la semaine (7 thèmes), 2) l'heure (matin, journée, soir, nuit),
// 3) tes résultats (objectif atteint = doré, série = flammes, record = couronne + confettis).
// Écran verrouillé : rectangulaire (jour + barre objectif), rond (stock), ligne.
const URL = "https://raw.githubusercontent.com/Benjilab1/eldo-stats/main/stats.json";

async function load() {
  try {
    const r = new Request(URL + "?t=" + Date.now());
    r.timeoutInterval = 10;
    const d = await r.loadJSON();
    Keychain.set("eldo_cache", JSON.stringify(d));
    return d;
  } catch (e) {
    return Keychain.contains("eldo_cache") ? JSON.parse(Keychain.get("eldo_cache")) : null;
  }
}

// ---------------------------------------------------------------- Jours passés
// Paramètre du widget : vide = aujourd'hui, 1 = hier, 2 = avant-hier, etc.
const OFF = Math.max(0, Math.min(365, parseInt((typeof args !== "undefined" && args.widgetParameter) || "0", 10) || 0));
// Monde du moment : un au lever du soleil, un au coucher. Un jour passé garde son monde de la journée.
// Lever / coucher du soleil à Collombey (heure en ms) — un monde clair au lever, un monde de nuit au coucher
const soleil = (j) => { const d = new Date(j); d.setHours(12, 0, 0, 0); const r = Math.PI / 180, n = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5), b = 2 * Math.PI * (n - 81) / 364, eq = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b), de = -23.44 * r * Math.cos(2 * Math.PI * (n + 10) / 365), la = 46.27 * r, h = Math.acos((Math.sin(-0.833 * r) - Math.sin(la) * Math.sin(de)) / (Math.cos(la) * Math.cos(de))) / r * 4, midi = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) + (720 - 4 * 6.95 - eq) * 6e4; return [midi - h * 6e4, midi + h * 6e4]; };
const choixMonde = (off, nuits) => { const now = Date.now(), k = Math.floor((now - new Date().getTimezoneOffset() * 6e4) / 864e5), s = soleil(now), L = (v) => nuits.map((x, i) => [x ? 1 : 0, i]).filter((x) => x[0] === v).map((x) => x[1]), J = L(0), N = L(1); return off > 0 ? J[(k - off) % J.length] : now < s[0] ? N[(k - 1) % N.length] : now < s[1] ? J[k % J.length] : N[k % N.length]; };
const fz = FileManager.local(), dz = fz.documentsDirectory(), MB = "https://raw.githubusercontent.com/Benjilab1/eldo-stats/main/widget/";
let nM = 0;
let LM = null;
try {
  const pm = fz.joinPath(dz, "eldo_mondes3.json");
  if (fz.fileExists(pm)) LM = JSON.parse(fz.readString(pm));
  else { const r = new Request(MB + "mondes.json"); r.timeoutInterval = 10; LM = await r.loadJSON(); fz.writeString(pm, JSON.stringify(LM)); }
  nM = choixMonde(OFF, LM.map((m) => m[2]));
} catch (e) {}
async function imgMonde(n) {
  const p = fz.joinPath(dz, "eldo2_" + n);
  if (!fz.fileExists(p)) {
    const r = new Request(MB + "img/" + n); r.timeoutInterval = 20;
    const b = await r.load();
    if (r.response && r.response.statusCode && r.response.statusCode !== 200) throw new Error("décor");
    try { // ménage : on garde peu d'images sur le téléphone
      const v = fz.listContents(dz).filter((f) => /^eldo1_|^eldo2_m/.test(f));
      if (v.length > 20) v.forEach((f) => { try { fz.remove(fz.joinPath(dz, f)); } catch (e) {} });
    } catch (e) {}
    fz.write(p, b);
  }
  const im = fz.readImage(p); if (!im) throw new Error("décor");
  return im;
}
const isoD = (x) => x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0");
async function pastDay(cur, off) {
  const D = new Date(); D.setHours(12, 0, 0, 0); D.setDate(D.getDate() - off);
  const k = isoD(D), key = "eldo_jour_" + k;
  let s = null;
  try {
    if (Keychain.contains(key)) s = JSON.parse(Keychain.get(key));
    else {
      const end = new Date(D); end.setHours(0, 0, 0, 0); end.setDate(end.getDate() + 1);
      const r = new Request("https://api.github.com/repos/Benjilab1/eldo-stats/commits?path=stats.json&per_page=1&until=" + encodeURIComponent(end.toISOString()));
      r.timeoutInterval = 10;
      const c = await r.loadJSON();
      const q = new Request("https://raw.githubusercontent.com/Benjilab1/eldo-stats/" + c[0].sha + "/stats.json");
      q.timeoutInterval = 10;
      const j = await q.loadJSON();
      const L = (j.log || []).filter((x) => x.t.slice(0, 10) === k);
      s = { v: j.date === k ? j.jour : 0, obj: j.objectifJour || j.objectif, j7: j.jours7 || [],
            sp: L.filter((x) => x.g === "spotify").length, pr: L.filter((x) => /premium/i.test(x.r)).length, n: L.length };
      Keychain.set(key, JSON.stringify(s));
    }
  } catch (e) {}
  const fix = (cur.jours7 || []).find((x) => x.d === k); // chiffre corrigé (annulations retirées)
  if (!s && !fix) return null;
  const v = fix ? fix.v : s.v;
  const log = cur.log || [];
  if (log.length && log[0].t.slice(0, 10) < k) {
    const L = log.filter((x) => x.t.slice(0, 10) === k);
    s = Object.assign(s || { j7: cur.jours7 }, { sp: L.filter((x) => x.g === "spotify").length, pr: L.filter((x) => /premium/i.test(x.r)).length, n: L.length });
  }
  const names = ["DIM.", "LUN.", "MAR.", "MER.", "JEU.", "VEN.", "SAM."];
  return { v, k, date: D, obj: (s && s.obj) || cur.objectifJour || 115, j7: (s && s.j7) || [], n: s ? s.n : null, sp: s ? s.sp : null, pr: s ? s.pr : null,
           label: off === 1 ? "Hier" : off === 2 ? "Avant-hier" : "Il y a " + off + " jours", court: names[D.getDay()] + " " + D.getDate() };
}

const fmt = (n) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
let d = await load();
const now = new Date();
const P = d && OFF > 0 ? await pastDay(d, OFF) : null;
if (OFF > 0) {
  if (P) d = Object.assign({}, d, { jour: P.v, comptes: P.n || 0, objectifJour: P.obj, jours7: P.j7, streak: 0, bestDay: null, ajour: true });
  else d = null;
}

// Remise à zéro automatique quand on change de jour / semaine / mois
if (d && !P) {
  const iso = (x) => x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0");
  const monday = (x) => { const m = new Date(x); m.setHours(0, 0, 0, 0); m.setDate(m.getDate() - ((m.getDay() + 6) % 7)); return m; };
  const last = new Date(d.date + "T12:00:00");
  d.ajour = iso(now) === d.date;
  if (!d.ajour) { d.jour = 0; d.comptes = 0; }
  if (monday(now).getTime() !== monday(last).getTime()) d.semaine = 0;
  if (now.getMonth() !== last.getMonth() || now.getFullYear() !== last.getFullYear()) {
    d.mois = 0; d.moisNom = ["Janv.","Févr.","Mars","Avr.","Mai","Juin","Juil.","Août","Sept.","Oct.","Nov.","Déc."][now.getMonth()];
  }
  d.objectifJour = d.objectifJour || d.objectif || 115;
}

// ---------------------------------------------------------------- Thèmes
// 7 thèmes, un par jour (0 = dimanche). top/bot = ciel de nuit, a = accent, b = 2e accent.
const THEMES = [
  { n: "GLACE",  top: "#06121f", bot: "#0d2a45", a: "#7fe7ff", b: "#e8fbff" }, // dimanche
  { n: "NÉON",   top: "#0b0420", bot: "#2a0a45", a: "#ff3fb4", b: "#3ff0ff" }, // lundi
  { n: "OCÉAN",  top: "#021018", bot: "#033a4a", a: "#2fe0c8", b: "#5aa8ff" }, // mardi
  { n: "MATRIX", top: "#010a04", bot: "#03200d", a: "#39ff7a", b: "#b6ff3f" }, // mercredi
  { n: "FEU",    top: "#140303", bot: "#3a0b05", a: "#ff6a2a", b: "#ffd23f" }, // jeudi
  { n: "ROYAL",  top: "#0c0620", bot: "#2b1450", a: "#b38bff", b: "#ffc861" }, // vendredi
  { n: "SUNSET", top: "#160620", bot: "#4a1030", a: "#ff8a5c", b: "#ff4f8b" }, // samedi
];
const T = THEMES[(P ? P.date : now).getDay()];

// Moment de la journée : teinte qu'on mélange au thème (k = force du mélange)
const H = now.getHours() + now.getMinutes() / 60;
const MOMENT =
  H >= 6 && H < 10  ? { n: "matin", top: "#3a5a9a", bot: "#ff9a5a", k: 0.42, sun: true,  stars: 0.15 } :
  H >= 10 && H < 17 ? { n: "jour",  top: "#2f6fc0", bot: "#79b8ff", k: 0.35, sun: true,  stars: 0 } :
  H >= 17 && H < 21 ? { n: "soir",  top: "#3a1a5a", bot: "#ff6a6a", k: 0.4,  sun: true,  stars: 0.4 } :
                      { n: "nuit",  top: "#000000", bot: "#000000", k: 0.2,  sun: false, stars: 1 };

// Résultats
const pct = d ? d.jour / d.objectifJour : 0;
const goal = d && d.jour >= d.objectifJour;
const record = d && d.bestDay && d.jour > d.bestDay.v;
const streak = d ? (d.streak || 0) : 0;

// ---------------------------------------------------------------- Outils couleur
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const toHex = (c) => "#" + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return toHex(A.map((v, i) => v + (B[i] - v) * t)); };
const col = (h, al) => new Color(h, al === undefined ? 1 : al);

// Générateur pseudo-aléatoire stable pour la journée (les étoiles ne sautent pas à chaque rafraîchissement)
const sd = P ? P.date : now;
let seed = sd.getFullYear() * 400 + sd.getMonth() * 32 + sd.getDate();
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

// ---------------------------------------------------------------- Fond dessiné
function background(W, Hh) {
  const c = new DrawContext();
  c.size = new Size(W, Hh); c.opaque = true; c.respectScreenScale = true;
  let top = mix(T.top, MOMENT.top, MOMENT.k), bot = mix(T.bot, MOMENT.bot, MOMENT.k);
  if (goal) { top = mix(top, "#2a1d00", 0.35); bot = mix(bot, "#6b4a00", 0.35); }

  // Dégradé vertical en bandes fines
  const bands = 90;
  for (let i = 0; i < bands; i++) {
    c.setFillColor(col(mix(top, bot, i / (bands - 1))));
    c.fillRect(new Rect(0, (i * Hh) / bands, W, Hh / bands + 1));
  }
  const glow = (x, y, r, h, alpha, steps) => {
    for (let i = steps; i > 0; i--) {
      const rr = (r * i) / steps;
      c.setFillColor(col(h, alpha / steps));
      c.fillEllipse(new Rect(x - rr, y - rr, rr * 2, rr * 2));
    }
  };

  // Halo de l'accent du thème
  glow(W * 0.15, Hh * 0.1, W * 0.55, T.a, 0.35, 26);
  glow(W * 0.95, Hh * 1.0, W * 0.5, T.b, 0.25, 24);

  // Soleil / lune selon l'heure
  if (MOMENT.sun) {
    const sx = MOMENT.n === "matin" ? W * 0.82 : MOMENT.n === "jour" ? W * 0.75 : W * 0.85;
    const sy = MOMENT.n === "jour" ? Hh * 0.18 : Hh * 0.9;
    glow(sx, sy, Hh * 0.55, MOMENT.n === "jour" ? "#fff6c8" : "#ffb070", 0.45, 28);
    c.setFillColor(col(MOMENT.n === "jour" ? "#fffbe6" : "#ffd29a", 0.9));
    c.fillEllipse(new Rect(sx - Hh * 0.09, sy - Hh * 0.09, Hh * 0.18, Hh * 0.18));
  } else {
    const mx = W * 0.86, my = Hh * 0.2, mr = Hh * 0.08;
    glow(mx, my, Hh * 0.3, "#c8d8ff", 0.3, 24);
    c.setFillColor(col("#eef3ff", 0.95)); c.fillEllipse(new Rect(mx - mr, my - mr, mr * 2, mr * 2));
    c.setFillColor(col(top, 1)); c.fillEllipse(new Rect(mx - mr * 0.45, my - mr * 1.1, mr * 2, mr * 2)); // croissant
  }

  // Étoiles
  const nStars = Math.round(60 * MOMENT.stars);
  for (let i = 0; i < nStars; i++) {
    const x = rnd() * W, y = rnd() * Hh * 0.75, s = 0.6 + rnd() * 1.4;
    c.setFillColor(col("#ffffff", 0.35 + rnd() * 0.6));
    c.fillEllipse(new Rect(x, y, s, s));
  }

  // Motif du thème
  if (T.n === "MATRIX") {
    c.setFont(Font.boldMonospacedSystemFont(9));
    for (let i = 0; i < 26; i++) {
      c.setTextColor(col(T.a, 0.08 + rnd() * 0.18));
      c.drawText(String(Math.round(rnd())), new Point(rnd() * W, rnd() * Hh));
    }
  } else if (T.n === "NÉON" || T.n === "SUNSET") {
    c.setStrokeColor(col(T.a, 0.18)); c.setLineWidth(1);
    for (let i = 0; i < 7; i++) {
      const y = Hh * 0.62 + i * i * 2.2;
      const p = new Path(); p.move(new Point(0, y)); p.addLine(new Point(W, y)); c.addPath(p); c.strokePath();
    }
    for (let i = -6; i <= 6; i++) {
      const p = new Path(); p.move(new Point(W / 2 + i * 14, Hh * 0.62)); p.addLine(new Point(W / 2 + i * 60, Hh)); c.addPath(p); c.strokePath();
    }
  } else if (T.n === "OCÉAN" || T.n === "GLACE") {
    c.setStrokeColor(col(T.b, 0.14)); c.setLineWidth(1.2);
    for (let k = 0; k < 4; k++) {
      const p = new Path(), base = Hh * (0.7 + k * 0.08);
      for (let x = 0; x <= W; x += 6) {
        const y = base + Math.sin(x / 22 + k * 1.7) * 4;
        x === 0 ? p.move(new Point(x, y)) : p.addLine(new Point(x, y));
      }
      c.addPath(p); c.strokePath();
    }
  } else if (T.n === "ROYAL") {
    for (let i = 0; i < 14; i++) {
      const x = rnd() * W, y = rnd() * Hh, s = 1 + rnd() * 2;
      c.setFillColor(col(T.b, 0.25 + rnd() * 0.3)); c.fillEllipse(new Rect(x, y, s, s));
    }
  }

  // ---- Résultats
  // Série : flammes en bas, plus haute quand la série grandit
  if (streak >= 3) {
    const hgt = Math.min(1, streak / 20);
    for (let i = 0; i < 9; i++) {
      const x = (W * (i + 0.5)) / 9 + (rnd() - 0.5) * 12;
      glow(x, Hh + 4, Hh * (0.22 + hgt * 0.25) * (0.7 + rnd() * 0.6), i % 2 ? "#ff5a1f" : "#ffb02e", 0.4, 14);
    }
  }
  // Objectif atteint : poussière dorée + cadre doré
  if (goal) {
    for (let i = 0; i < 30; i++) {
      const x = rnd() * W, y = rnd() * Hh, s = 1 + rnd() * 2.2;
      c.setFillColor(col("#ffd36a", 0.4 + rnd() * 0.5)); c.fillEllipse(new Rect(x, y, s, s));
    }
    const p = new Path(); p.addRoundedRect(new Rect(2, 2, W - 4, Hh - 4), 20, 20);
    c.addPath(p); c.setStrokeColor(col("#ffd36a", 0.85)); c.setLineWidth(2); c.strokePath();
  }
  // Record : confettis
  if (record) {
    const conf = ["#ff3fb4", "#3ff0ff", "#ffd23f", "#39ff7a", "#b38bff"];
    for (let i = 0; i < 40; i++) {
      c.setFillColor(col(conf[i % conf.length], 0.85));
      c.fillRect(new Rect(rnd() * W, rnd() * Hh, 2 + rnd() * 3, 1.5 + rnd() * 2));
    }
  }
  // Voile sombre à gauche pour garder les chiffres lisibles
  for (let i = 0; i < 20; i++) {
    c.setFillColor(col("#000000", 0.018));
    c.fillRect(new Rect(0, 0, W * (0.62 - i * 0.012), Hh));
  }
  return c.getImage();
}

// ---------------------------------------------------------------- Petits dessins
function barImage(width, height, frac, fg, bg) {
  const c = new DrawContext();
  c.size = new Size(width, height); c.opaque = false; c.respectScreenScale = true;
  const r = height / 2;
  const track = new Path(); track.addRoundedRect(new Rect(0, 0, width, height), r, r);
  c.addPath(track); c.setFillColor(bg); c.fillPath();
  if (frac > 0) {
    const fw = Math.max(height, Math.round(width * Math.min(1, frac)));
    const fill = new Path(); fill.addRoundedRect(new Rect(0, 0, fw, height), r, r);
    c.addPath(fill); c.setFillColor(fg); c.fillPath();
  }
  return c.getImage();
}

function ringImage(size, line, frac, label, sub) {
  const c = new DrawContext();
  c.size = new Size(size, size); c.opaque = false; c.respectScreenScale = true;
  const cx = size / 2, cy = size / 2, r = size / 2 - line / 2 - 1;
  const arc = (f, alpha) => {
    const p = new Path(), steps = 120;
    for (let i = 0; i <= Math.round(steps * f); i++) {
      const a = -Math.PI / 2 + (i / steps) * 2 * Math.PI;
      const pt = new Point(cx + r * Math.cos(a), cy + r * Math.sin(a));
      i === 0 ? p.move(pt) : p.addLine(pt);
    }
    c.addPath(p); c.setStrokeColor(new Color("#ffffff", alpha)); c.setLineWidth(line); c.strokePath();
  };
  arc(1, 0.3); if (frac > 0) arc(Math.min(1, frac), 1);
  c.setTextAlignedCenter(); c.setTextColor(Color.white());
  c.setFont(Font.boldRoundedSystemFont(size * 0.25)); c.drawTextInRect(label, new Rect(0, size * 0.27, size, size * 0.32));
  c.setFont(Font.semiboldRoundedSystemFont(size * 0.14)); c.drawTextInRect(sub, new Rect(0, size * 0.56, size, size * 0.2));
  return c.getImage();
}

const txt = (stack, s, font, color, opacity) => {
  const t = stack.addText(s); t.font = font; t.textColor = color || Color.white();
  if (opacity !== undefined) t.textOpacity = opacity;
  t.lineLimit = 1; t.minimumScaleFactor = 0.6;
  t.shadowColor = new Color("#000000", 0.45); t.shadowRadius = 3; t.shadowOffset = new Point(0, 1);
  return t;
};

// ---------------------------------------------------------------- Widget
const fam = config.widgetFamily || "medium";
const w = new ListWidget();
w.refreshAfterDate = new Date(Date.now() + (P ? 60 : 15) * 60 * 1000);
w.url = "scriptable:///run/" + encodeURIComponent(Script.name()) + "?jour=" + OFF;

if (!d) {
  txt(w, OFF > 0 ? "Eldo : pas de données pour ce jour" : "Eldo : pas de données", Font.systemFont(12));

} else if (fam === "accessoryRectangular") {
  txt(w, goal ? (P ? P.label.toUpperCase() + " ✓" : "OBJECTIF ✓") + (record ? " · RECORD" : "") : (P ? P.label.toUpperCase() : "AUJOURD'HUI"), Font.semiboldRoundedSystemFont(11), Color.white(), 0.75);
  txt(w, fmt(d.jour) + " $", Font.boldRoundedSystemFont(24));
  w.addSpacer(3);
  w.addImage(barImage(150, 5, pct, Color.white(), new Color("#ffffff", 0.3))).imageSize = new Size(150, 5);
  w.addSpacer(3);
  txt(w, d.comptes + (P ? " ventes" : " comptes") + " · obj. " + d.objectifJour + " $" + (streak >= 3 ? " · 🔥" + streak : ""), Font.mediumRoundedSystemFont(11), Color.white(), 0.8);

} else if (fam === "accessoryCircular") {
  const img = w.addImage(ringImage(76, 6, (d.joursStock || 0) / 14, fmt(d.stock), "stock"));
  img.applyFillingContentMode(); img.centerAlignImage();

} else if (fam === "accessoryInline") {
  txt(w, (P ? P.label + " " : "") + fmt(d.jour) + " $ · " + d.comptes + (P ? " ventes" : " comptes") + (goal ? " ✓" : ""), Font.systemFont(12));

} else {
  // ---------- Écran d'accueil ----------
  const small = fam === "small", large = fam === "large";
  const W = small ? 170 : 340, Hh = large ? 354 : 170;
  // Décor : le monde du moment, recadré à la taille du widget ; sinon l'ancien fond dessiné
  try {
    const im = await imgMonde("m" + nM + ".jpg"), g = new DrawContext();
    g.size = new Size(W, Hh); g.opaque = true; g.respectScreenScale = true;
    const iw = W, ih = (W * im.size.height) / im.size.width, y0 = -Math.min(ih - Hh, ih * (large ? 0.3 : small ? 0.27 : 0.32));
    g.drawImageInRect(im, new Rect(0, y0, iw, ih));
    if (goal) try { g.drawImageInRect(await imgMonde("or_" + (pct >= 2 ? 2 : 1) + ".png"), new Rect(0, y0, iw, ih)); } catch (e) {}
    g.setFillColor(new Color("#05030f", 0.5)); g.fillRect(new Rect(0, 0, W, Hh)); // voile : chiffres lisibles
    w.backgroundImage = g.getImage();
  } catch (e) { w.backgroundImage = background(W, Hh); }
  w.setPadding(14, 16, 14, 16);

  const ACC = goal ? new Color("#ffd36a") : new Color(LM && LM[nM] ? LM[nM][1] : T.a);
  const MUTED = new Color("#ffffff", 0.85);

  // En-tête : ELDORADO · thème du jour · badges
  const head = w.addStack(); head.centerAlignContent();
  txt(head, small ? "ELDO" : "ELDORADO", Font.heavyRoundedSystemFont(11), ACC);
  txt(head, " · " + (LM && LM[nM] ? LM[nM][0] : T.n), Font.semiboldRoundedSystemFont(10), MUTED);
  head.addSpacer();
  const badges = (record ? "👑" : "") + (goal ? "🏆" : "") + (streak >= 3 ? "🔥" + streak : "");
  if (badges) txt(head, badges, Font.boldRoundedSystemFont(11), Color.white());
  else if (!small) txt(head, P ? P.court : d.ajour ? "MAJ " + (d.maj || "").slice(11, 16) : "pas encore de ventes", Font.mediumRoundedSystemFont(10), MUTED);
  w.addSpacer(6);

  const body = w.addStack(); body.layoutHorizontally();
  const left = body.addStack(); left.layoutVertically();
  txt(left, P ? P.label : record ? "Nouveau record !" : goal ? "Objectif explosé" : "Aujourd'hui", Font.mediumRoundedSystemFont(11), MUTED);
  txt(left, fmt(d.jour) + " $", Font.heavyRoundedSystemFont(small ? 26 : 30), goal ? new Color("#ffe9a8") : Color.white());
  txt(left, P ? (P.n === null ? "détail indisponible" : P.n + " ventes") : d.comptes + " comptes vendus", Font.mediumRoundedSystemFont(11), MUTED);
  left.addSpacer(6);
  const bw = small ? 120 : 132;
  left.addImage(barImage(bw, 6, pct, ACC, new Color("#ffffff", 0.22))).imageSize = new Size(bw, 6);
  left.addSpacer(3);
  txt(left, goal ? "Objectif " + d.objectifJour + " $ ✓" : "Objectif " + d.objectifJour + " $ · " + Math.round(100 * pct) + " %",
      Font.mediumRoundedSystemFont(10), goal ? new Color("#ffd36a") : MUTED);

  if (!small) {
    body.addSpacer(14);
    const right = body.addStack(); right.layoutVertically();
    const days = (d.jours7 || []).slice(-7);
    if (days.length) {
      const GW = 130, GH = 40, gap = 4, colW = (GW - gap * (days.length - 1)) / days.length;
      const max = Math.max(...days.map((x) => x.v), d.objectifJour);
      const c = new DrawContext(); c.size = new Size(GW, GH + 12); c.opaque = false; c.respectScreenScale = true;
      days.forEach((x, i) => {
        const h = Math.max(2, (x.v / max) * GH), xx = i * (colW + gap);
        const p = new Path(); p.addRoundedRect(new Rect(xx, GH - h, colW, h), 2, 2);
        c.addPath(p); c.setFillColor(x.v >= d.objectifJour ? ACC : new Color("#ffffff", 0.25)); c.fillPath();
        c.setFont(Font.mediumRoundedSystemFont(8)); c.setTextColor(MUTED); c.setTextAlignedCenter();
        c.drawTextInRect(x.l, new Rect(xx - 2, GH + 2, colW + 4, 10));
      });
      right.addImage(c.getImage()).imageSize = new Size(GW, GH + 12);
      right.addSpacer(6);
    }
    const row = right.addStack(); row.layoutHorizontally();
    const stat = (label, value) => {
      const s = row.addStack(); s.layoutVertically();
      txt(s, label, Font.mediumRoundedSystemFont(9), MUTED);
      txt(s, value, Font.boldRoundedSystemFont(13));
    };
    if (P) {
      const has = P.n !== null;
      stat("RR / 10G", has ? String(P.n - P.pr - P.sp) : "–"); row.addSpacer(10);
      stat("PREMIUM", has ? String(P.pr) : "–"); row.addSpacer(10);
      stat("SPOTIFY", has ? String(P.sp) : "–");
    } else {
    stat("SEMAINE", fmt(d.semaine) + " $"); row.addSpacer(8);
    stat((d.moisNom || "MOIS").toUpperCase(), fmt(d.mois) + " $"); row.addSpacer(8);
    stat("STOCK", fmt(d.stock));
    }
  } else {
    w.addSpacer();
    txt(w, P ? (P.n === null ? P.court : (P.n - P.sp) + " LoL · " + P.sp + " Spotify") : "Sem. " + fmt(d.semaine) + " $ · Stock " + fmt(d.stock), Font.mediumRoundedSystemFont(10), MUTED);
  }
  if (large) {
    // Les jours d'avant, un par ligne
    w.addSpacer();
    const base = P ? P.date : now, all = {}; (d.jours7 || []).forEach((x) => { all[x.d] = x.v; });
    const NJ = ["Dim.", "Lun.", "Mar.", "Mer.", "Jeu.", "Ven.", "Sam."];
    const rows = [1, 2, 3, 4, 5].map((o) => { const x = new Date(base); x.setHours(12, 0, 0, 0); x.setDate(x.getDate() - o); return { l: !P && o === 1 ? "Hier" : !P && o === 2 ? "Avant-hier" : NJ[x.getDay()] + " " + x.getDate(), v: all[isoD(x)] }; }).filter((x) => x.v !== undefined);
    const top = Math.max(d.objectifJour, ...rows.map((x) => x.v));
    rows.forEach((x) => {
      const ok = x.v >= d.objectifJour, r = w.addStack(); r.centerAlignContent();
      const a = r.addStack(); a.size = new Size(82, 20); a.centerAlignContent(); txt(a, x.l, Font.semiboldRoundedSystemFont(13), MUTED); a.addSpacer();
      r.addImage(barImage(150, 8, Math.sqrt(x.v / top), ok ? new Color("#ffd36a") : ACC, new Color("#ffffff", 0.18))).imageSize = new Size(150, 8);
      r.addSpacer();
      txt(r, fmt(x.v) + " $", Font.heavyRoundedSystemFont(15), ok ? new Color("#ffe9a8") : Color.white());
      w.addSpacer(7);
    });
  }
}

if (config.runsInWidget) Script.setWidget(w);
else {
  // Ouvert depuis le widget : on affiche les jours, avec ‹ › et glissement
  const fm = FileManager.local(), cache = fm.joinPath(fm.documentsDirectory(), "Eldo_jours.html");
  let html = null;
  try {
    const r = new Request("https://raw.githubusercontent.com/Benjilab1/eldo-stats/main/widget/jours.html?t=" + Date.now());
    r.timeoutInterval = 10;
    html = await r.loadString();
    if (html && html.includes("__OFF__")) fm.writeString(cache, html); else html = null;
  } catch (e) {}
  if (!html && fm.fileExists(cache)) html = fm.readString(cache);
  if (html) {
    const j = parseInt((args.queryParameters && args.queryParameters.jour) || "0", 10) || 0;
    const wv = new WebView();
    await wv.loadHTML(html.replace("__OFF__", String(j)), "https://raw.githubusercontent.com/");
    await wv.present(true);
  } else await w.presentMedium();
}
Script.complete();
