import { header, levelBar, loadJSON } from "../../shared/js/ui.js";
import { markDone } from "../../shared/js/progress.js";
import { show, clear } from "../../shared/js/feedback.js";

const APP_ID = "03-circuito-semplice";
const $ = (id) => document.getElementById(id);
let levels = [], current = 0;

async function init() {
  const meta = await loadJSON("levels.json");
  levels = meta.levels;
  header(meta.title);
  $("verifica").onclick = verifica;
  $("suggerimento").onclick = () => ($("hint").textContent = levels[current].hint || "");
  $("riprova").onclick = () => load(current);
  load(0);
}

function load(i) {
  current = i;
  const lv = levels[i];
  $("consegna").textContent = lv.prompt;
  $("hint").textContent = "";
  $("area").textContent = "Area di lavoro: da implementare";
  clear($("feedback"));
  levelBar($("levels"), APP_ID, levels.length, current, load);
}

function verifica() {
  // TODO: controllare la soluzione del grado di difficoltà corrente
  const ok = false;
  show($("feedback"), ok);
  if (ok) { markDone(APP_ID, current); levelBar($("levels"), APP_ID, levels.length, current, load); }
}

init().catch((e) => ($("consegna").textContent = e.message));
