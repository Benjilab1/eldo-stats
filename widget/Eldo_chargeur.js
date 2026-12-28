// Eldo — chargeur : le MÊME texte se colle dans ton script du widget ET dans EldoWallpaper.
// Il télécharge la dernière version à chaque fois : plus jamais besoin de recoller le code.
const FOND = /wall|fond/i.test(Script.name());
const NOM = FOND ? "EldoFond.js" : "EldoWidget.js";
const fm = FileManager.local(), cache = fm.joinPath(fm.documentsDirectory(), NOM + "_cache.js");
let code = null;
try {
  const r = new Request("https://raw.githubusercontent.com/Benjilab1/eldo-stats/main/widget/" + NOM + "?t=" + Date.now());
  r.timeoutInterval = 10;
  code = await r.loadString();
  if (code && code.includes("Script.complete")) fm.writeString(cache, code); else code = null;
} catch (e) {}
if (!code && fm.fileExists(cache)) code = fm.readString(cache);
if (code) {
  const Lancer = Object.getPrototypeOf(async function () {}).constructor;
  await new Lancer(code)();
} else {
  if (!FOND) { const w = new ListWidget(); w.addText("Eldo : pas de connexion"); Script.setWidget(w); }
  Script.complete();
}
