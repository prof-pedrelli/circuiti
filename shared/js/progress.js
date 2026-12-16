// Progressi salvati in localStorage, con livelli sbloccabili in sequenza.
const KEY = "circuit_suite_progress_v1";
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const write = (d) => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch {} };

export function getDone(appId) { return read()[appId] || []; }
export function markDone(appId, levelIndex) {
  const d = read(); const s = new Set(d[appId] || []); s.add(levelIndex);
  d[appId] = [...s].sort((a, b) => a - b); write(d);
}
// Un livello è sbloccato se è il primo o se il precedente è completato.
export function isUnlocked(appId, levelIndex) { return levelIndex === 0 || getDone(appId).includes(levelIndex - 1); }
export function resetApp(appId) { const d = read(); delete d[appId]; write(d); }
