/* =============================================================================
 * GUSCIO COMUNE DELLE APP DELLA SUITE CIRCUITI
 * Barra superiore, percorso a livelli, sfide "in sospeso", impostazioni,
 * attestati (anteprima, PNG, stampa) e audio: uguali per tutte le app.
 *
 * Uso: l'app definisce prima `const APP = {...}` (vedi apps/_template/app.js),
 * poi carica questo file. Il guscio costruisce la pagina dentro #suite-root.
 * ========================================================================== */
'use strict';

const QUESTIONS_PER_LEVEL = 20;
const LEVEL_IDS = Object.keys(APP.levelMeta).map(Number).sort((a, b) => a - b);
const NUM_LEVELS = LEVEL_IDS.length;
const SUITE_SETTINGS_KEY = 'circuit_suite_common_settings_v1';

const DEFAULT_SUITE_SETTINGS = {
  soundEnabled: true,
  fontScale: 'normal',
  highContrast: false,
  reducedMotion: false,
  showShortcuts: true
};

// Impostazioni di app comuni a tutte le app (l'app può aggiungerne altre)
const COMMON_APP_DEFAULTS = {
  showTraces: true,
  showCoords: true,
  showCount: true,
  showHint: true,
  showExample: true,
  allowDefer: true
};

// Vecchi nomi dei campi (versioni precedenti delle app) -> nomi attuali
const LEGACY_KEYS = {
  textSize: 'fontScale', reduceMotion: 'reducedMotion', showKbdHints: 'showShortcuts',
  showTracesAfterAnswer: 'showTraces', showXrayTraces: 'showTraces',
  showCoordsText: 'showCoords', showCoordinates: 'showCoords',
  showWireCount: 'showCount', showComponentCount: 'showCount',
  showBoardHint: 'showHint', showExampleOnError: 'showExample', allowDeferQuestions: 'allowDefer'
};

function readStored(key) {
  try {
    const raw = JSON.parse(localStorage.getItem(key)) || {};
    const out = { ...raw };
    Object.keys(LEGACY_KEYS).forEach((old) => {
      if (old in raw && !(LEGACY_KEYS[old] in raw)) out[LEGACY_KEYS[old]] = raw[old];
    });
    return out;
  } catch (e) {
    return {};
  }
}

function writeStored(key, data) {
  try { localStorage.setItem(key, JSON.stringify(data)); } catch (e) { /* storage non disponibile */ }
}

const APP_DEFAULTS = { ...COMMON_APP_DEFAULTS, ...(APP.appDefaults || {}) };
const APP_SETTINGS_KEY = APP.settingsKey;
let suiteSettings = { ...DEFAULT_SUITE_SETTINGS, ...readStored(SUITE_SETTINGS_KEY) };
// Il nome non sta più nelle impostazioni (versioni precedenti): ora appartiene alla sessione, come in Logica Lab.
if ('studentName' in suiteSettings) { delete suiteSettings.studentName; writeStored(SUITE_SETTINGS_KEY, suiteSettings); }
let appSettings = { ...APP_DEFAULTS, ...readStored(APP_SETTINGS_KEY) };

/* -------------------------------------------------------------------------
 * Stato
 * ---------------------------------------------------------------------- */
const state = {
  currentLevel: 1,
  questionIndex: 0,
  questions: [],
  results: Array(QUESTIONS_PER_LEVEL).fill(null), // null | 'deferred' | 'correct' | 'wrong'
  mistakesInLevel: 0,
  answered: false,
  lastOutcome: null,
  levelStartTime: Date.now(),
  seenIntros: new Set()
};

const currentQuestion = () => state.questions[state.questionIndex];

/* -------------------------------------------------------------------------
 * Audio sintetizzato (Web Audio API, nessun file esterno)
 * ---------------------------------------------------------------------- */
let audioCtx = null;

function playTone(type) {
  if (!suiteSettings.soundEnabled) return;
  try {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      audioCtx = new Ctx();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    if (type === 'click') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(680, now + 0.06);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.start(now); osc.stop(now + 0.075);
    } else if (type === 'success') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.09);
      osc.frequency.setValueAtTime(783.99, now + 0.18);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      osc.start(now); osc.stop(now + 0.37);
    } else if (type === 'gentle_hint') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(392.0, now);
      osc.frequency.exponentialRampToValueAtTime(329.63, now + 0.24);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.start(now); osc.stop(now + 0.29);
    } else if (type === 'level_up') {
      osc.type = 'triangle';
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => osc.frequency.setValueAtTime(f, now + i * 0.09));
      gain.gain.setValueAtTime(0.13, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
      osc.start(now); osc.stop(now + 0.5);
    }
  } catch (e) { /* audio non disponibile */ }
}

/* -------------------------------------------------------------------------
 * Pagina (HTML comune)
 * ---------------------------------------------------------------------- */
function settingControl(item) {
  const id = 'set-app-' + item.key;
  if (item.type === 'select') {
    return `
      <div class="flex items-center justify-between gap-3">
        <div>
          <div class="text-xs font-semibold text-slate-800">${item.label}</div>
          <div class="text-[11px] text-slate-500">${item.desc || ''}</div>
        </div>
        <select id="${id}" class="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold">
          ${item.options.map((o) => `<option value="${o[0]}">${o[1]}</option>`).join('')}
        </select>
      </div>`;
  }
  return `
    <label class="flex items-center justify-between gap-3 cursor-pointer">
      <div>
        <div class="text-xs font-semibold text-slate-800">${item.label}</div>
        <div class="text-[11px] text-slate-500">${item.desc || ''}</div>
      </div>
      <input id="${id}" type="checkbox" class="w-4 h-4 accent-indigo-600 rounded" />
    </label>`;
}

// Elenco completo delle impostazioni di app: comuni + specifiche
function appSettingItems() {
  const common = [
    { key: 'showTraces', type: 'toggle', label: 'Piste interne dopo la risposta', desc: 'Mostra la vista a raggi X dei nodi' },
    { key: 'showCoords', type: 'toggle', label: 'Coordinate testuali A e B', desc: 'Mostra i riquadri con la sigla del foro (es. 3d)' },
    { key: 'showCount', type: 'toggle', label: 'Contatore componenti', desc: 'Mostra quanti componenti sono presenti' },
    { key: 'showHint', type: 'toggle', label: 'Promemoria breadboard', desc: 'Legenda delle piste sotto la tavola' },
    { key: 'showExample', type: 'toggle', label: 'Mostra aiuto in caso di svista', desc: 'Spiega o suggerisce la soluzione dopo l\'errore' },
    { key: 'allowDefer', type: 'toggle', label: 'Prove in sospeso', desc: 'Consente di rimandare una prova alla fine del grado di difficoltà' }
  ];
  return [...common, ...(APP.extraSettings || [])];
}

function buildPage() {
  const appItems = appSettingItems();
  document.title = APP.name + ' — ' + APP.tagline;
  document.getElementById('suite-root').innerHTML = `
  <!-- BARRA SUPERIORE -->
  <header class="bg-white border-b border-slate-200 sticky top-0 z-30">
    <div class="max-w-[1480px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
      <div class="flex items-center gap-3 min-w-0">
        <a href="../../index.html" title="Torna alla suite" class="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm shrink-0">
          ${APP.iconSVG}
        </a>
        <div class="min-w-0">
          <div class="flex items-center gap-2">
            <h1 class="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 truncate">${APP.name}</h1>
            <button id="btn-rules" type="button" aria-label="Come si usa" aria-haspopup="dialog" class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition shrink-0">
              <span aria-hidden="true">ⓘ</span><span class="hidden md:inline">Come si usa</span>
            </button>
            <a href="../../index.html" class="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">Suite Circuiti</a>
          </div>
          <p class="text-xs text-slate-500 truncate">${APP.subtitleHTML}</p>
        </div>
      </div>
      <div class="flex items-center gap-2 shrink-0">
        <button id="btn-audio" type="button" class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition" title="Attiva o disattiva i suoni">
          <span id="audio-icon">🔊</span><span id="audio-label" class="hidden md:inline">Audio ON</span>
        </button>
        <button id="btn-theme" type="button" aria-haspopup="dialog" title="Personalizza" class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition">
          <span>🎨</span><span class="hidden md:inline">Personalizza</span>
        </button>
        <button id="btn-settings" type="button" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 transition">
          <span>⚙️</span><span>Impostazioni</span>
        </button>
      </div>
    </div>
  </header>

  <main class="flex-1 max-w-[1480px] w-full mx-auto px-4 sm:px-6 py-5">
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">

            <aside class="ll-col lg:col-span-3 space-y-4">
        <div class="suite-card bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-4">
          <div class="flex items-center justify-between">
            <span id="badge-level" class="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-indigo-100 text-indigo-800">
              Passeggiata
            </span>
            <span id="question-counter" class="text-xs font-bold text-slate-500">
              Prova 1
            </span>
          </div>

          <!-- Griglia 5x4 avanzamento domande -->
          <div>
            <div class="flex items-center justify-between text-[11px] font-medium text-slate-500 mb-2">
              <span>Le tue prove</span>
              <span id="level-progress-text"></span>
            </div>
            <div id="progress-grid" class="grid grid-cols-5 gap-1.5">
              <!-- Popolato via JS -->
            </div>
          </div>
        </div>

        <!-- Sessione di allenamento (obiettivo, resoconto) -->
        <div id="session-panel" class="suite-card bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3"></div>

        <!-- Gradi di difficoltà + accesso agli attestati -->
        <div class="suite-card bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
          <div class="flex items-center justify-between">
            <h2 class="text-xs font-bold uppercase tracking-wider text-slate-500">Gradi di difficoltà</h2>
            
          </div>
          <div id="level-note" class="space-y-2"></div>
          <div id="levels-roadmap" class="space-y-2">
            <!-- Popolato via JS -->
          </div>
        </div>
      </aside>

      <!-- FASCIA CENTRALE: BREADBOARD -->
      <section class="ll-col lg:col-span-6 space-y-3">
        <div class="suite-card bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div class="flex items-center gap-2 text-xs text-slate-600">${APP.legendHTML}</div>
            <div id="board-stats-pill" class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium">
              <span class="w-2 h-2 rounded-full bg-blue-600"></span>
              <span id="board-stats-text"></span>
            </div>
          </div>
          <div class="w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-50/70 p-2 sm:p-3">
            <svg id="breadboard-svg" viewBox="0 0 660 470" class="w-full h-auto select-none block" role="img" aria-label="Breadboard interattiva"></svg>
          </div>
          <div id="board-hint-banner" class="mt-3 rounded-xl bg-slate-50 border border-slate-200/80 px-3.5 py-2.5 text-xs text-slate-600 flex items-start gap-2.5">
            <span class="text-base leading-none mt-0.5">💡</span>
            <div>
              <strong class="text-slate-800">Struttura interna:</strong> i binari <span class="text-rose-600 font-bold">+</span> e <span class="font-bold text-slate-900">−</span> sono collegati lungo tutta la colonna verticale; le strisce centrali <strong>a–e</strong> e <strong>f–j</strong> sono collegate in orizzontale su ciascuna riga e separate dal solco centrale.
            </div>
          </div>
        </div>
      </section>

      <!-- FASCIA DESTRA: PROVA E RISPOSTE -->
      <aside class="ll-col lg:col-span-3 space-y-4">
        <div class="suite-card bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
          <div>
            <span class="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-indigo-600">Obiettivo della prova</span>
            <h2 id="objective-title" class="text-sm sm:text-base font-extrabold text-slate-900 mt-0.5 leading-snug">${typeof APP.objectiveHTML === 'function' ? '' : APP.objectiveHTML}</h2>
          </div>

          <div id="coords-box" class="grid grid-cols-2 gap-2">
            <div class="rounded-lg bg-amber-50/70 border border-amber-200/80 px-2.5 py-1.5 flex items-center justify-between">
              <span class="text-[11px] font-bold text-amber-700">Punto A</span>
              <span id="coord-a-label" class="font-mono-code text-xs font-extrabold text-slate-900">—</span>
            </div>
            <div class="rounded-lg bg-violet-50/70 border border-violet-200/80 px-2.5 py-1.5 flex items-center justify-between">
              <span class="text-[11px] font-bold text-violet-700">Punto B</span>
              <span id="coord-b-label" class="font-mono-code text-xs font-extrabold text-slate-900">—</span>
            </div>
          </div>

          <!-- Controlli specifici dell'app -->
          <div id="app-actions">${APP.actionsHTML}</div>

          <div class="space-y-2">
            <button id="btn-verify" type="button" data-ll-name="Verifica" aria-disabled="true" class="w-full py-2.5 px-4 rounded-xl font-bold text-sm text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed shadow-sm transition flex items-center justify-center gap-2">
              <span>${APP.verifyLabel || 'Verifica'}</span>
              <span class="kbd-hint text-[11px] font-mono-code px-1.5 py-0.5 rounded bg-white/20">Invio</span>
            </button>
            <button id="btn-defer" type="button" data-ll-name="Lascia in sospeso" class="w-full py-2 px-3 rounded-xl font-semibold text-xs text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 disabled:opacity-45 disabled:cursor-not-allowed transition flex items-center justify-center gap-1.5" title="Rimanda questa prova e falla per ultima in questo grado di difficoltà"></button>
            <button id="btn-next" type="button" data-ll-name="Prossima prova" class="hidden w-full py-2.5 px-4 rounded-xl font-bold text-sm text-white bg-emerald-600 hover:bg-emerald-700 shadow-sm transition flex items-center justify-center gap-2">
              <span id="btn-next-label">Prossima prova</span>
              <span class="kbd-hint text-[11px] font-mono-code px-1.5 py-0.5 rounded bg-white/20">Invio</span>
            </button>
          </div>
          <p id="action-note" class="ll-action-note" role="status" aria-live="polite" hidden></p>

          <div id="feedback-box" class="hidden rounded-2xl border p-3 text-xs space-y-2 transition-all">
            <div class="flex items-start gap-2.5">
              <span id="feedback-icon" class="text-lg leading-none mt-0.5">✨</span>
              <div class="space-y-1 flex-1">
                <div id="feedback-title" class="font-extrabold text-sm"></div>
                <p id="feedback-body" class="leading-relaxed"></p>
              </div>
            </div>
            <div id="feedback-example" class="hidden pt-2 border-t border-indigo-200/70 text-[11px] text-indigo-800"></div>
          </div>
          <div id="level-hint-box" class="space-y-2"></div>

          <div id="note-box" class="rounded-xl bg-amber-50/90 border border-amber-200 p-2.5 text-xs text-amber-900 space-y-1">${typeof APP.noteHTML === 'function' ? '' : APP.noteHTML}</div>

          <div id="kbd-footer" class="pt-1 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
            <span>Scorciatoie:</span>
            <span>${APP.kbdHTML}</span>
          </div>
        </div>
      </aside>

    </div>
  </main>

  <!-- FINESTRA DI INTRODUZIONE (regola nuova) -->
  <div id="modal-intro" class="hidden fixed inset-0 z-[60] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
    <div class="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-xl overflow-hidden">
      <div class="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
        <span class="text-xl">✨</span>
        <h3 id="intro-title" class="font-extrabold text-base text-slate-900"></h3>
      </div>
      <div id="intro-body" class="p-5 space-y-3 text-sm text-slate-600 leading-relaxed"></div>
      <div class="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end">
        <button id="btn-intro-ok" type="button" class="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-bold hover:bg-indigo-700 transition">Ho capito</button>
      </div>
    </div>
  </div>

  <!-- MODALE REGOLE -->
  <div id="modal-rules" class="hidden fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
    <div class="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-xl overflow-hidden">
      <div class="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
        <h3 class="font-extrabold text-base text-slate-900">Come si usa ${APP.name}</h3>
        <button type="button" data-close-modal="modal-rules" class="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-500 flex items-center justify-center font-bold">✕</button>
      </div>
      <div class="p-5 space-y-3 text-sm text-slate-600 leading-relaxed">
        ${APP.rulesHTML}
        <p class="text-xs text-slate-500">
          Ogni grado di difficoltà ha <strong>20 prove</strong>. Non ci sono vite né punteggi: se una prova non riesce, leggi il suggerimento e vai avanti con calma. Puoi lasciare in sospeso una prova e riprenderla più tardi, e puoi cambiare grado di difficoltà quando vuoi.
        </p>
      </div>
      <div class="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end">
        <button type="button" data-close-modal="modal-rules" class="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-bold hover:bg-indigo-700 transition">Ho capito, iniziamo!</button>
      </div>
    </div>
  </div>

  <!-- MODALE IMPOSTAZIONI -->
  <div id="modal-settings" class="hidden fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
    <div class="bg-white rounded-2xl max-w-3xl w-full border border-slate-200 shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
      <div class="px-5 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
        <div>
          <h3 class="font-extrabold text-base text-slate-900">Impostazioni Suite & Applicazione</h3>
          <p class="text-xs text-slate-500">Le preferenze a sinistra sono condivise con tutte le app della suite</p>
        </div>
        <button type="button" data-close-modal="modal-settings" class="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-500 flex items-center justify-center font-bold">✕</button>
      </div>
      <div class="p-5 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-5">
                <div class="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4 space-y-4">
          <div class="flex items-center gap-2">
            <span class="px-2 py-0.5 rounded-md text-[11px] font-bold bg-indigo-600 text-white">SUITE</span>
            <h4 class="font-bold text-sm text-slate-900">Comuni a tutte le app</h4>
          </div>

          <!-- Chi si allena: uno studente o una coppia (il blocco si monta da session-ui.js) -->
          <div id="set-who"></div>

          <label class="flex items-center justify-between gap-3 cursor-pointer">
            <div>
              <div class="text-xs font-semibold text-slate-800">Effetti sonori</div>
              <div class="text-[11px] text-slate-500">Feedback acustico sintetizzato</div>
            </div>
            <input id="set-sound" type="checkbox" class="w-4 h-4 accent-indigo-600 rounded" />
          </label>

          <div class="flex items-center justify-between gap-3">
            <div>
              <div class="text-xs font-semibold text-slate-800">Dimensione testo</div>
              <div class="text-[11px] text-slate-500">Leggibilità interfaccia</div>
            </div>
            <select id="set-text-size" class="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold">
              <option value="normal">Normale</option>
              <option value="large">Grande</option>
            </select>
          </div>

          <label class="flex items-center justify-between gap-3 cursor-pointer">
            <div>
              <div class="text-xs font-semibold text-slate-800">Alto contrasto</div>
              <div class="text-[11px] text-slate-500">Bordi più nitidi e sfondo bianco</div>
            </div>
            <input id="set-high-contrast" type="checkbox" class="w-4 h-4 accent-indigo-600 rounded" />
          </label>

          <label class="flex items-center justify-between gap-3 cursor-pointer">
            <div>
              <div class="text-xs font-semibold text-slate-800">Riduci animazioni</div>
              <div class="text-[11px] text-slate-500">Disattiva impulsi e transizioni</div>
            </div>
            <input id="set-reduce-motion" type="checkbox" class="w-4 h-4 accent-indigo-600 rounded" />
          </label>

          <label class="flex items-center justify-between gap-3 cursor-pointer">
            <div>
              <div class="text-xs font-semibold text-slate-800">Suggerimenti tastiera</div>
              <div class="text-[11px] text-slate-500">Mostra tasti rapidi sui pulsanti</div>
            </div>
            <input id="set-kbd-hints" type="checkbox" class="w-4 h-4 accent-indigo-600 rounded" />
          </label>
        </div>
        <div class="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
          <div class="flex items-center gap-2">
            <span class="px-2 py-0.5 rounded-md text-[11px] font-bold bg-emerald-600 text-white">APP</span>
            <h4 class="font-bold text-sm text-slate-900">Specifica: ${APP.name}</h4>
          </div>
          ${appItems.map(settingControl).join('')}
        </div>
      </div>
      <div class="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
        <button id="btn-reset-settings" type="button" class="text-xs font-semibold text-slate-500 hover:text-slate-800 underline">Ripristina predefiniti</button>
        <button type="button" data-close-modal="modal-settings" class="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-bold hover:bg-indigo-700 transition">Chiudi</button>
      </div>
    </div>
  </div>

  `;
}

/* -------------------------------------------------------------------------
 * Impostazioni
 * ---------------------------------------------------------------------- */
function applySettingsToDOM() {
  const html = document.documentElement;
  html.classList.toggle('suite-font-large', suiteSettings.fontScale === 'large');
  html.classList.toggle('suite-high-contrast', Boolean(suiteSettings.highContrast));
  html.classList.toggle('suite-reduced-motion', Boolean(suiteSettings.reducedMotion));
  html.classList.toggle('suite-hide-shortcuts', !suiteSettings.showShortcuts);

  document.getElementById('audio-icon').textContent = suiteSettings.soundEnabled ? '🔊' : '🔇';
  document.getElementById('audio-label').textContent = suiteSettings.soundEnabled ? 'Audio ON' : 'Audio OFF';

  document.getElementById('set-sound').checked = Boolean(suiteSettings.soundEnabled);
  document.getElementById('set-text-size').value = suiteSettings.fontScale || 'normal';
  document.getElementById('set-high-contrast').checked = Boolean(suiteSettings.highContrast);
  document.getElementById('set-reduce-motion').checked = Boolean(suiteSettings.reducedMotion);
  document.getElementById('set-kbd-hints').checked = Boolean(suiteSettings.showShortcuts);

  appSettingItems().forEach((item) => {
    const el = document.getElementById('set-app-' + item.key);
    if (!el) return;
    if (item.type === 'select') el.value = String(appSettings[item.key]);
    else el.checked = Boolean(appSettings[item.key]);
  });
}

/* -------------------------------------------------------------------------
 * Disegno dell'interfaccia comune
 * ---------------------------------------------------------------------- */
const DEFER_ICON = '<svg class="w-3 h-3 text-slate-600 shrink-0" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><polygon points="6,1.5 11,10.5 1,10.5"/></svg>';

function renderSidebar() {
  const meta = APP.levelMeta[state.currentLevel];

  document.getElementById('badge-level').textContent = meta.title;
  document.getElementById('question-counter').textContent = `Prova ${state.questionIndex + 1}`;

  const completedCount = state.results.filter((r) => r === 'correct').length;
  document.getElementById('level-progress-text').textContent =
    `${completedCount} ${completedCount === 1 ? 'risolta' : 'risolte'} · ${QUESTIONS_PER_LEVEL - completedCount} da fare`;

  document.getElementById('progress-grid').innerHTML = state.results
    .map((res, idx) => {
      const isCurrent = idx === state.questionIndex;
      let cls = 'bg-slate-100 text-slate-500 border-slate-200';
      let content = `<span>${idx + 1}</span>`;
      let titleAttr = `Prova ${idx + 1}`;
      if (res === 'correct') {
        cls = 'bg-emerald-500 text-white border-emerald-600';
        content = '<span aria-hidden="true">✓</span>';
        titleAttr += ' · Completata';
      } else if (res === 'wrong') {
        cls = 'bg-indigo-100 text-indigo-800 border-indigo-300';
        content = '<span aria-hidden="true">•</span>';
        titleAttr += ' · Da rivedere';
      } else if (res === 'deferred') {
        cls = 'bg-slate-100 text-slate-800 border-slate-400 border-dashed';
        content = `<span class="inline-flex items-center gap-0.5">${idx + 1}<svg class="w-2.5 h-2.5 text-slate-700 shrink-0" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><polygon points="6,1.5 11,10.5 1,10.5"/></svg></span>`;
        titleAttr += ' · Lasciata in sospeso';
      }
      if (isCurrent) cls += ' ring-2 ring-indigo-500 ring-offset-1 font-extrabold';
      const isNavigable = (res === null || res === 'deferred') && !isCurrent && !state.answered;
      if (isNavigable) {
        cls += ' cursor-pointer hover:bg-slate-200 hover:border-slate-500 transition';
        titleAttr += res === 'deferred' ? ' · Clicca per riprendere subito' : ' · Clicca per aprire questa prova';
        return `<button type="button" data-jump-question="${idx}" title="${titleAttr}" aria-label="${titleAttr}" class="h-7 w-full rounded-lg border text-xs font-semibold flex items-center justify-center ${cls}">${content}</button>`;
      }
      return `<div title="${titleAttr}" aria-label="${titleAttr}"${isCurrent ? ' aria-current="step"' : ''} class="h-7 rounded-lg border text-xs font-semibold flex items-center justify-center ${cls}">${content}</div>`;
    })
    .join('');

  document.getElementById('levels-roadmap').innerHTML = LEVEL_IDS
    .map((l) => {
      const m = APP.levelMeta[l];
      const isActive = l === state.currentLevel;
      const goBtn = `<button type="button" data-go-level="${l}" class="text-[11px] font-bold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-800 border border-indigo-200 hover:bg-indigo-100 transition">Provalo</button>`;
      const locked = window.LogicaLab && LogicaLab.levelHints && LogicaLab.levelHints.isLocked(l);
      const lockBtn = `<button type="button" data-go-level="${l}" class="text-[11px] font-bold px-2 py-0.5 rounded-md bg-violet-50 text-violet-800 border border-violet-200 hover:bg-violet-100 transition">Si apre con un patto</button>`;
      const statusTag = isActive ? '<span class="text-[11px] font-bold text-indigo-600">In corso</span>' : (locked ? lockBtn : goBtn);
      const box = isActive ? 'border-indigo-300 bg-indigo-50/50' : 'border-slate-200/80 bg-slate-50/50';
      return `
        <div class="rounded-xl border p-2.5 ${box}">
          <div class="flex items-center justify-between gap-2">
            <div class="text-xs font-bold text-slate-800">${m.shortName}</div>
            ${statusTag}
          </div>
          <p class="text-[11px] text-slate-500 mt-1 leading-snug">${m.description}</p>
        </div>`;
    })
    .join('');
}

/* -------------------------------------------------------------------------
 * Pulsanti non disponibili (stesso schema di Logica Lab, shared/js/actions-zone.js)
 * Un pulsante che adesso non serve non è «disabled» (muto): resta visibile, tratteggiato, con aria-disabled.
 * Se lo si preme, una nota sotto i pulsanti dice perché e cosa si può usare al suo posto.
 * Ogni pulsante porta data-ll-name (il nome nella nota); il motivo sta in data-ll-reason.
 * ---------------------------------------------------------------------- */
function segnaDisponibile(btn, ok, motivo) {
  if (!btn) return;
  btn.removeAttribute('disabled');
  if (ok) { btn.removeAttribute('aria-disabled'); btn.removeAttribute('data-ll-reason'); btn.classList.remove('ll-unavail'); }
  else { btn.setAttribute('aria-disabled', 'true'); btn.setAttribute('data-ll-reason', motivo || ''); btn.classList.add('ll-unavail'); }
}
function nascondiNota() {
  const n = document.getElementById('action-note');
  if (n) { n.hidden = true; n.textContent = ''; }
}
function elencoItaliano(v) {
  if (v.length <= 1) return v.join('');
  return v.slice(0, -1).join(', ') + ' e ' + v[v.length - 1];
}
/* Cosa si può fare adesso: i pulsanti visibili e non segnati come non disponibili, più le azioni dell'app (es. le risposte) */
function azioniDisponibili(escludi) {
  const nomi = [];
  document.querySelectorAll('#suite-root [data-ll-name]').forEach((b) => {
    if (b === escludi || b.classList.contains('hidden') || b.getAttribute('aria-disabled') === 'true') return;
    const n = b.getAttribute('data-ll-name');
    if (n && nomi.indexOf('«' + n + '»') === -1) nomi.push('«' + n + '»');
  });
  if (!state.answered && Array.isArray(APP.altActions)) APP.altActions.forEach((a) => nomi.unshift(a));
  return nomi;
}
function mostraNotaNonDisponibile(btn) {
  const nota = document.getElementById('action-note');
  if (!nota) return;
  const nome = btn.getAttribute('data-ll-name') || (btn.textContent || '').trim();
  const motivo = btn.getAttribute('data-ll-reason');
  const lista = azioniDisponibili(btn);
  nota.textContent = '«' + nome + '» adesso non è disponibile.' + (motivo ? ' ' + motivo : '')
    + (lista.length ? ' Puoi usare: ' + elencoItaliano(lista) + '.' : '');
  nota.hidden = false;
}
/* Intercetta il clic (fase di cattura) sui pulsanti non disponibili: i gestori dei pulsanti non partono */
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('#suite-root [aria-disabled="true"][data-ll-name]');
  if (!b) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  mostraNotaNonDisponibile(b);
}, true);

function renderRightPanel() {
  const q = currentQuestion();
  if (!q) return;

  if (typeof APP.objectiveHTML === 'function') document.getElementById('objective-title').innerHTML = APP.objectiveHTML(q);
  if (typeof APP.noteHTML === 'function') document.getElementById('note-box').innerHTML = APP.noteHTML(q);
  const [labA, labB] = APP.coordLabels(q);
  document.getElementById('coords-box').style.display = appSettings.showCoords ? 'grid' : 'none';
  document.getElementById('coord-a-label').textContent = labA;
  document.getElementById('coord-b-label').textContent = labB;

  document.getElementById('board-stats-pill').style.display = appSettings.showCount ? 'inline-flex' : 'none';
  document.getElementById('board-stats-text').textContent = APP.pillText(q);
  document.getElementById('board-hint-banner').style.display = appSettings.showHint ? 'flex' : 'none';

  const btnVerify = document.getElementById('btn-verify');
  const btnDefer = document.getElementById('btn-defer');
  const btnNext = document.getElementById('btn-next');

  const unresolved = state.results.filter((r) => r === null || r === 'deferred').length;
  const deferred = state.results.filter((r) => r === 'deferred').length;

  if (!appSettings.allowDefer || state.answered) {
    btnDefer.classList.add('hidden');
  } else {
    btnDefer.classList.remove('hidden');
    if (unresolved <= 1) {
      segnaDisponibile(btnDefer, false, 'È l\'ultima prova rimasta di questo grado: non ce n\'è un\'altra da fare prima.');
      btnDefer.innerHTML = '<span>⏳ Ultima prova rimasta di questo grado</span>';
    } else {
      segnaDisponibile(btnDefer, true);
      const extra = deferred > 0 ? ` · ${deferred} in coda` : '';
      btnDefer.innerHTML = `<span class="inline-flex items-center gap-1.5">${DEFER_ICON} Lascia in sospeso${extra}</span>`;
    }
  }

  if (state.answered) {
    btnVerify.classList.add('hidden');
    btnNext.classList.remove('hidden');
    const label = document.getElementById('btn-next-label');
    if (findNextUnresolvedIndex(state.questionIndex) === -1 && state.lastOutcome === 'correct') label.textContent = 'Vedi attestato';
    else label.textContent = 'Prossima prova';
  } else {
    btnVerify.classList.toggle('hidden', Boolean(APP.noVerifyButton));
    btnVerify.setAttribute('data-ll-name', APP.verifyLabel || 'Verifica');
    segnaDisponibile(btnVerify, Boolean(APP.canVerify()),
      typeof APP.verifyReason === 'function' ? APP.verifyReason(q) : 'Prima completa la prova.');
    btnNext.classList.add('hidden');
  }
  nascondiNota();

  if (APP.renderActions) APP.renderActions(state, q);
}

function renderFeedbackBox() {
  const box = document.getElementById('feedback-box');
  const example = document.getElementById('feedback-example');
  const hints = window.LogicaLab && LogicaLab.levelHints;
  if (!state.answered) {
    box.classList.add('hidden');
    if (hints) hints.clear();
    return;
  }
  const q = currentQuestion();
  const fb = APP.feedback(q);

  box.classList.remove('hidden');
  example.classList.add('hidden');
  document.getElementById('feedback-icon').textContent = fb.icon;
  document.getElementById('feedback-title').textContent = fb.title;
  let body = fb.bodyHTML;

  if (fb.ok) {
    box.className = 'rounded-2xl border border-emerald-200 bg-emerald-50/90 p-3.5 text-xs text-emerald-900 space-y-2';
  } else {
    // Palette gentile indaco: mai rosso
    box.className = 'rounded-2xl border border-indigo-200 bg-indigo-50/90 p-3.5 text-xs text-indigo-950 space-y-2';
    if (fb.exampleHTML && appSettings.showExample) {
      example.classList.remove('hidden');
      example.innerHTML = fb.exampleHTML;
    }
  }
  document.getElementById('feedback-body').innerHTML = body;
  if (hints) hints.afterAnswer();
}

function maybeShowIntro() {
  const q = currentQuestion();
  if (!q || !q.introKey || state.answered || !APP.intros) return;
  const key = q.introKey;
  if (state.seenIntros.has(key) || !APP.intros[key]) return;
  state.seenIntros.add(key);
  document.getElementById('intro-title').textContent = APP.intros[key].title;
  document.getElementById('intro-body').innerHTML = APP.intros[key].html;
  document.getElementById('modal-intro').classList.remove('hidden');
}

function refreshAllUI() {
  renderSidebar();
  renderRightPanel();
  renderFeedbackBox();
  APP.renderBoard();
  maybeShowIntro();
}

/* -------------------------------------------------------------------------
 * Flusso delle sfide: risposta, sfide in sospeso, avanzamento, livelli
 * ---------------------------------------------------------------------- */
/* Dice al resto della pagina se la prova è conclusa ma la prossima non è ancora aperta: <html data-schema-concluso="true|false"> e
   l'evento «logicalab:schema» (lo usa la fila di tessere in session-ui.js: la tessera dopo si accende solo con «Prossima prova»). */
function segnalaProva() {
  document.documentElement.dataset.schemaConcluso = state.answered ? 'true' : 'false';
  document.dispatchEvent(new CustomEvent('logicalab:schema'));
}

function resetQuestionState() {
  state.answered = false;
  segnalaProva();
  state.lastOutcome = null;
  if (APP.resetQuestionUI) APP.resetQuestionUI(state);
}

// Chiamata dal motore dell'app quando la risposta è stata valutata
function submitResult(isCorrect, outcome) {
  if (state.answered) return;
  state.answered = true;
  document.documentElement.dataset.schemaConcluso = 'true';        // prima di record(): la fila di tessere si ridisegna già coerente
  state.lastOutcome = isCorrect ? 'correct' : outcome || 'wrong';
  if (window.LogicaLab && LogicaLab.session) {
    // Ogni sfida esaminata entra nella sessione di allenamento (livello come testo: '1', '2', ...).
    LogicaLab.session.record({ app: APP.id, appTitle: APP.name, level: String(state.currentLevel), solved: !!isCorrect, helped: false });
  }
  if (isCorrect) {
    state.results[state.questionIndex] = 'correct';
    playTone('success');
  } else {
    state.results[state.questionIndex] = 'wrong';
    state.mistakesInLevel += 1;
    playTone('gentle_hint');
  }
  refreshAllUI();
  segnalaProva();
}

function findNextUnresolvedIndex(fromIdx) {
  for (let off = 1; off <= QUESTIONS_PER_LEVEL; off++) {
    const idx = (fromIdx + off) % QUESTIONS_PER_LEVEL;
    if (state.results[idx] === null) return idx;
  }
  for (let off = 1; off <= QUESTIONS_PER_LEVEL; off++) {
    const idx = (fromIdx + off) % QUESTIONS_PER_LEVEL;
    if (state.results[idx] === 'deferred') return idx;
  }
  return -1;
}

function deferCurrentQuestion() {
  if (state.answered || !appSettings.allowDefer) return;
  const unresolved = state.results.filter((r) => r === null || r === 'deferred').length;
  if (unresolved <= 1) return;
  state.results[state.questionIndex] = 'deferred';
  const nextIdx = findNextUnresolvedIndex(state.questionIndex);
  if (nextIdx === -1 || nextIdx === state.questionIndex) return;
  state.questionIndex = nextIdx;
  resetQuestionState();
  playTone('click');
  refreshAllUI();
}

function jumpToQuestion(targetIdx) {
  if (state.answered) return;
  if (targetIdx < 0 || targetIdx >= QUESTIONS_PER_LEVEL) return;
  const st = state.results[targetIdx];
  if ((st !== null && st !== 'deferred') || targetIdx === state.questionIndex) return;
  if (appSettings.allowDefer && state.results[state.questionIndex] === null) {
    state.results[state.questionIndex] = 'deferred';
  }
  state.questionIndex = targetIdx;
  resetQuestionState();
  playTone('click');
  refreshAllUI();
}

function nextStep() {
  if (!state.answered) return;

  const nextIdx = findNextUnresolvedIndex(state.questionIndex);

  if (nextIdx === -1 && state.lastOutcome === 'correct') {
    completeCurrentLevel();
    return;
  }

  if (nextIdx !== -1) {
    state.questionIndex = nextIdx;
  } else {
    // Ultima sfida sbagliata senza esaurire i tentativi: se ne genera una nuova al suo posto
    state.questions[state.questionIndex] = APP.generateReplacement(state.currentLevel, state.questionIndex);
    state.results[state.questionIndex] = null;
  }
  resetQuestionState();
  refreshAllUI();
}

/* Cambio di livello: i livelli sono sempre aperti, tranne Maestro (si apre con un patto, vedi level-hints.js). */
function requestLevel(target, opts) {
  if (target === state.currentLevel) return;
  const hints = window.LogicaLab && LogicaLab.levelHints;
  if (hints && !hints.canEnter(target)) return;
  const inProgress = state.results.some((r) => r === 'correct' || r === 'wrong');
  if (inProgress && !(opts && opts.noConfirm) && !window.confirm('Cambiando grado di difficoltà ricominci con un nuovo gruppo di prove. Vuoi andare?')) return;
  if (hints) hints.announce(target);
  startLevel(target);
}

function startLevel(level) {
  state.currentLevel = level;
  state.questionIndex = 0;
  state.questions = APP.generateLevelQuestions(level);
  state.results = Array(QUESTIONS_PER_LEVEL).fill(null);
  state.mistakesInLevel = 0;
  state.levelStartTime = Date.now();
  resetQuestionState();
  refreshAllUI();
}

function completeCurrentLevel() {
  playTone('level_up');
  refreshAllUI();
  const lvl = state.currentLevel;
  const solved = state.results.filter((r) => r === 'correct').length;
  if (window.LogicaLab && LogicaLab.sessionUI && LogicaLab.sessionUI.levelEnd) {
    LogicaLab.sessionUI.levelEnd({
      title: APP.levelMeta[lvl].title,
      solved,
      total: QUESTIONS_PER_LEVEL,
      levels: LEVEL_IDS.filter((l) => l !== lvl).map((l) => ({ n: l, title: APP.levelMeta[l].title })),
      again: () => startLevel(lvl),
      go: (n) => requestLevel(n, { noConfirm: true })
    });
  } else {
    startLevel(lvl);
  }
}

/* -------------------------------------------------------------------------
 * Eventi comuni
 * ---------------------------------------------------------------------- */
const MODAL_IDS = ['modal-rules', 'modal-settings', 'modal-intro'];
const anyModalOpen = () => MODAL_IDS.some((id) => !document.getElementById(id).classList.contains('hidden')) || Boolean(document.querySelector('[data-suite-modal]'));

function bindSuiteEvents() {
  const $ = (id) => document.getElementById(id);
  const saveSuite = () => writeStored(SUITE_SETTINGS_KEY, suiteSettings);
  const saveApp = () => writeStored(APP_SETTINGS_KEY, appSettings);

  $('btn-verify').addEventListener('click', () => APP.verify());
  $('btn-defer').addEventListener('click', deferCurrentQuestion);
  $('btn-next').addEventListener('click', nextStep);

  $('progress-grid').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-jump-question]');
    if (btn) jumpToQuestion(Number(btn.getAttribute('data-jump-question')));
  });

  $('btn-rules').addEventListener('click', () => $('modal-rules').classList.remove('hidden'));
  $('btn-audio').addEventListener('click', () => {
    suiteSettings.soundEnabled = !suiteSettings.soundEnabled;
    saveSuite();
    applySettingsToDOM();
    if (suiteSettings.soundEnabled) playTone('click');
  });
  $('btn-theme').addEventListener('click', () => window.Temi.open());
  $('btn-settings').addEventListener('click', () => {
    applySettingsToDOM();
    $('modal-settings').classList.remove('hidden');
  });
  $('btn-intro-ok').addEventListener('click', () => $('modal-intro').classList.add('hidden'));
  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => $(btn.getAttribute('data-close-modal')).classList.add('hidden'));
  });

  // Impostazioni comuni
  const LL = window.LogicaLab;
  if (LL && LL.sessionUI && LL.sessionUI.whoBlock && LL.session && LL.session.getWho) {
    const who = LL.sessionUI.whoBlock({
      idp: 'set', legend: 'Chi si allena', value: LL.session.getWho(),
      help: 'Serve solo per scrivere il nome sul resoconto e sui Traguardi. Vale per la sessione in corso (scrivere un nome ne inizia una) e sparisce quando la sessione finisce.',
      onChange: (w) => LL.session.setWho(w)
    });
    $('set-who').appendChild(who.el);
    document.addEventListener('logicalab:session', () => who.set(LL.session.getWho()));
  }
  $('set-sound').addEventListener('change', (e) => { suiteSettings.soundEnabled = e.target.checked; saveSuite(); applySettingsToDOM(); });
  $('set-text-size').addEventListener('change', (e) => { suiteSettings.fontScale = e.target.value; saveSuite(); applySettingsToDOM(); });
  $('set-high-contrast').addEventListener('change', (e) => { suiteSettings.highContrast = e.target.checked; saveSuite(); applySettingsToDOM(); });
  $('set-reduce-motion').addEventListener('change', (e) => { suiteSettings.reducedMotion = e.target.checked; saveSuite(); applySettingsToDOM(); });
  $('set-kbd-hints').addEventListener('change', (e) => { suiteSettings.showShortcuts = e.target.checked; saveSuite(); applySettingsToDOM(); });

  // Impostazioni di app
  appSettingItems().forEach((item) => {
    const input = $('set-app-' + item.key);
    input.addEventListener('change', (e) => {
      appSettings[item.key] = item.type === 'select' ? Number(e.target.value) : e.target.checked;
      saveApp();
      applySettingsToDOM();
      refreshAllUI();
    });
  });

  $('btn-reset-settings').addEventListener('click', () => {
    suiteSettings = { ...DEFAULT_SUITE_SETTINGS };
    appSettings = { ...APP_DEFAULTS };
    saveSuite();
    saveApp();
    applySettingsToDOM();
    refreshAllUI();
  });

  // Cambio di livello: i livelli sono sempre aperti, si può andare dove si vuole
  $('levels-roadmap').addEventListener('click', (e) => {
    const go = e.target.closest('[data-go-level]');
    if (!go) return;
    requestLevel(Number(go.getAttribute('data-go-level')));
  });

  // Tastiera: Esc chiude le finestre, Invio verifica o passa avanti
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (anyModalOpen()) MODAL_IDS.forEach((id) => $(id).classList.add('hidden'));
      else if (APP.onEscape) APP.onEscape();
      return;
    }
    if (anyModalOpen()) return;
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if (APP.onKey && APP.onKey(e)) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      if (state.answered) nextStep();
      else if (!APP.noVerifyButton) {
        if (APP.canVerify()) APP.verify();
        else { const bv = document.getElementById('btn-verify'); if (bv) mostraNotaNonDisponibile(bv); }
      }
    }
  });
}

/* -------------------------------------------------------------------------
 * Avvio
 * ---------------------------------------------------------------------- */
window.addEventListener('DOMContentLoaded', () => {
  buildPage();
  applySettingsToDOM();
  bindSuiteEvents();
  if (APP.init) APP.init();
  if (window.LogicaLab && LogicaLab.sessionUI) {
    LogicaLab.sessionUI.initBanner();
    LogicaLab.sessionUI.mountPanel(document.getElementById('session-panel'));
  }
  if (window.LogicaLab && LogicaLab.levelHints) {
    LogicaLab.levelHints.init({
      appId: APP.id,
      levelName: (n) => (APP.levelMeta[n] || {}).shortName || '',
      goTo: (n) => requestLevel(n, { noConfirm: true })
    });
  }
  document.addEventListener('logicalab:session', renderSidebar);
  startLevel(1);
});
