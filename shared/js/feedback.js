// Messaggi gentili: nessun punteggio negativo, nessun timer.
const OK = ["Bravo, funziona!", "Ottimo lavoro!", "Circuito completato!", "Perfetto, passa al prossimo!"];
const RETRY = ["Quasi! Controlla i collegamenti e riprova.", "Ci sei vicino, riprova con calma.", "Non ancora, ma sei sulla strada giusta.", "Prova a usare il suggerimento se vuoi."];
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export function show(el, ok, custom) {
  el.className = "feedback " + (ok ? "ok" : "retry");
  el.textContent = custom || pick(ok ? OK : RETRY);
}
export function clear(el) { el.className = "feedback"; el.textContent = ""; }
