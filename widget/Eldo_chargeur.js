// Eldo — chargeur (à coller une seule fois dans Scriptable).
// Il télécharge la dernière version du widget sur GitHub à chaque rafraîchissement :
// plus besoin de recoller le code quand Claude change le design.
const CODE = "https://raw.githubusercontent.com/Benjilab1/eldo-stats/main/widget/EldoWidget.js";
const fm = FileManager.local();
const cache = fm.joinPath(fm.documentsDirectory(), "EldoWidget_cache.js");
let code = null;
try {
  const r = new Request(CODE + "?t=" + Date.now()); r.timeoutInterval = 10;
  code = await r.loadString();
  if (code && code.includes("Script.complete")) fm.writeString(cache, code); else code = null;
} catch (e) {}
if (!code && fm.fileExists(cache)) code = fm.readString(cache);
if (!code) { const w = new ListWidget(); w.addText("Eldo : pas de connexion"); Script.setWidget(w); Script.complete(); }
else { const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor; await new AsyncFunction(code)(); }
