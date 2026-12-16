// Impostazioni comuni alla suite, compatibili con le app esistenti.
// Chiavi localStorage identiche a quelle usate da Breadboard Trainer e Connector.
// Le due app usano nomi di campo leggermente diversi: qui si leggono entrambi.
export const SUITE_KEY = "circuit_suite_common_settings_v1";
export const appKey = (name) => `circuit_suite_app_${name}_v1`;

const DEFAULTS = { studentName: "", soundEnabled: true, fontScale: "normal", highContrast: false, reducedMotion: false, showShortcuts: true };

function readRaw(key) { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } }

export function loadSuite() {
  const r = readRaw(SUITE_KEY);
  return {
    ...DEFAULTS, ...r,
    fontScale: r.fontScale ?? r.textSize ?? DEFAULTS.fontScale,
    reducedMotion: r.reducedMotion ?? r.reduceMotion ?? DEFAULTS.reducedMotion,
    showShortcuts: r.showShortcuts ?? r.showKbdHints ?? DEFAULTS.showShortcuts,
  };
}

// Scrive sia i nomi canonici sia gli alias, così le app esistenti restano allineate.
export function saveSuite(s) {
  const out = { ...readRaw(SUITE_KEY), ...s, textSize: s.fontScale, reduceMotion: s.reducedMotion, showKbdHints: s.showShortcuts };
  try { localStorage.setItem(SUITE_KEY, JSON.stringify(out)); } catch {}
}

export function loadApp(name, defaults = {}) { return { ...defaults, ...readRaw(appKey(name)) }; }
export function saveApp(name, data) { try { localStorage.setItem(appKey(name), JSON.stringify(data)); } catch {} }

// Applica le classi sul <html>, con gli stessi nomi usati dalle app esistenti.
export function applySuite(s = loadSuite()) {
  const c = document.documentElement.classList;
  c.toggle("suite-font-large", s.fontScale === "large");
  c.toggle("suite-high-contrast", !!s.highContrast);
  c.toggle("suite-reduced-motion", !!s.reducedMotion);
  c.toggle("suite-hide-shortcuts", !s.showShortcuts);
  return s;
}
