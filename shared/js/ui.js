import { getDone, isUnlocked } from "./progress.js";
import { applySuite } from "./settings.js";

applySuite(); // impostazioni di suite (testo grande, contrasto, animazioni) su ogni app

export function header(title, homeHref = "../../index.html") {
  const h = document.createElement("header");
  h.className = "app-header";
  h.innerHTML = `<a href="${homeHref}">← Suite</a><h1>${title}</h1>`;
  document.body.prepend(h);
}

export function levelBar(container, appId, total, current, onSelect) {
  container.innerHTML = "";
  container.className = "levels";
  for (let i = 0; i < total; i++) {
    const b = document.createElement("button");
    b.textContent = i + 1;
    b.className = "level-dot" + (getDone(appId).includes(i) ? " done" : "") + (i === current ? " current" : "");
    if (!isUnlocked(appId, i)) { b.classList.add("locked"); b.disabled = true; }
    b.onclick = () => onSelect(i);
    container.appendChild(b);
  }
}

export async function loadJSON(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error("Impossibile caricare " + url);
  return r.json();
}
