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
const TOTAL_QUESTIONS = NUM_LEVELS * QUESTIONS_PER_LEVEL;
const LEVEL_BORDER = ['border-indigo-600', 'border-sky-600', 'border-emerald-600', 'border-violet-600'];
const LEVEL_INNER = ['border-indigo-200', 'border-sky-200', 'border-emerald-200', 'border-violet-200'];
const LEVEL_SEAL = ['bg-indigo-600', 'bg-sky-600', 'bg-emerald-600', 'bg-violet-600'];
const LEVEL_HEX = ['#4f46e5', '#0284c7', '#059669', '#7c3aed'];
const SUITE_SETTINGS_KEY = 'circuit_suite_common_settings_v1';

const DEFAULT_SUITE_SETTINGS = {
  studentName: '',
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
  allowDefer: true,
  maxMistakes: 3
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
let appSettings = { ...APP_DEFAULTS, ...readStored(APP_SETTINGS_KEY) };

/* -------------------------------------------------------------------------
 * Stato
 * ---------------------------------------------------------------------- */
function newFinalCode() {
  return APP.brand + '-FINAL-' + Math.floor(1000 + Math.random() * 9000);
}

const state = {
  currentLevel: 1,
  questionIndex: 0,
  questions: [],
  results: Array(QUESTIONS_PER_LEVEL).fill(null), // null | 'deferred' | 'correct' | 'wrong'
  mistakesInLevel: 0,
  score: 0,
  answered: false,
  lastOutcome: null,
  levelStartTime: Date.now(),
  levelStats: Object.fromEntries(LEVEL_IDS.map((l) => [l, null])),
  seenIntros: new Set(),
  finalCertCode: newFinalCode(),
  certViewMode: 'level',
  certViewLevel: 1
};

const currentQuestion = () => state.questions[state.questionIndex];
const maxMistakes = () => Number(appSettings.maxMistakes) || 3;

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
    { key: 'allowDefer', type: 'toggle', label: 'Sfide in sospeso', desc: 'Consente di rimandare una sfida alla fine del livello' }
  ];
  const mistakes = {
    key: 'maxMistakes', type: 'select', label: 'Sviste prima del riavvio', desc: 'Tentativi concessi per livello',
    options: [['2', '2 sviste'], ['3', '3 sviste'], ['5', '5 sviste']]
  };
  return [...common, ...(APP.extraSettings || []), mistakes];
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
            <a href="../../index.html" class="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">Suite Circuiti</a>
          </div>
          <p class="text-xs text-slate-500 truncate">${APP.subtitleHTML}</p>
        </div>
      </div>
      <div class="flex items-center gap-2 shrink-0">
        <button id="btn-rules" type="button" class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition">
          <span>❓</span><span class="hidden md:inline">Regole</span>
        </button>
        <button id="btn-audio" type="button" class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition" title="Attiva o disattiva i suoni">
          <span id="audio-icon">🔊</span><span id="audio-label" class="hidden md:inline">Audio ON</span>
        </button>
        <button id="btn-settings" type="button" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 transition">
          <span>⚙️</span><span>Impostazioni</span>
        </button>
      </div>
    </div>
  </header>

  <main class="flex-1 max-w-[1480px] w-full mx-auto px-4 sm:px-6 py-5">
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">

            <aside class="lg:col-span-3 space-y-4">
        <div class="suite-card bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-4">
          <div class="flex items-center justify-between">
            <span id="badge-level" class="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-indigo-100 text-indigo-800">
              Livello 1 · Base
            </span>
            <span id="question-counter" class="text-xs font-bold text-slate-500">
              Sfida 1 / 20
            </span>
          </div>

          <!-- Griglia 5x4 avanzamento domande -->
          <div>
            <div class="flex items-center justify-between text-[11px] font-medium text-slate-500 mb-2">
              <span>Avanzamento livello</span>
              <span id="level-progress-pct">0%</span>
            </div>
            <div id="progress-grid" class="grid grid-cols-5 gap-1.5">
              <!-- Popolato via JS -->
            </div>
          </div>

          <!-- Punteggio e Tentativi residui -->
          <div class="grid grid-cols-2 gap-2.5 pt-1">
            <div class="rounded-xl bg-slate-50 border border-slate-200/80 p-2.5">
              <div class="text-[11px] font-medium text-slate-500">Punteggio</div>
              <div id="score-display" class="text-lg font-extrabold text-slate-900 mt-0.5">0 pt</div>
            </div>
            <div class="rounded-xl bg-slate-50 border border-slate-200/80 p-2.5">
              <div class="text-[11px] font-medium text-slate-500">Tentativi residui</div>
              <div id="hearts-display" class="text-base font-bold mt-0.5 tracking-tight">❤️❤️❤️</div>
            </div>
          </div>
        </div>

        <!-- Percorso 3 Livelli + Accesso Attestati -->
        <div class="suite-card bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
          <div class="flex items-center justify-between">
            <h2 class="text-xs font-bold uppercase tracking-wider text-slate-500">Percorso didattico</h2>
            <button id="btn-final-cert-sidebar" type="button" class="hidden text-[11px] font-bold px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 hover:bg-amber-200 transition">
              🏆 Diploma finale
            </button>
          </div>
          <div id="levels-roadmap" class="space-y-2">
            <!-- Popolato via JS -->
          </div>
        </div>
      </aside>

      <!-- FASCIA CENTRALE: BREADBOARD -->
      <section class="lg:col-span-6 space-y-3">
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

      <!-- FASCIA DESTRA: SFIDA E RISPOSTE -->
      <aside class="lg:col-span-3 space-y-4">
        <div class="suite-card bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
          <div>
            <span class="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-indigo-600">Obiettivo della sfida</span>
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
            <button id="btn-verify" type="button" disabled class="w-full py-2.5 px-4 rounded-xl font-bold text-sm text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed shadow-sm transition flex items-center justify-center gap-2">
              <span>${APP.verifyLabel || 'Verifica'}</span>
              <span class="kbd-hint text-[11px] font-mono-code px-1.5 py-0.5 rounded bg-white/20">Invio</span>
            </button>
            <button id="btn-defer" type="button" class="w-full py-2 px-3 rounded-xl font-semibold text-xs text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 disabled:opacity-45 disabled:cursor-not-allowed transition flex items-center justify-center gap-1.5" title="Rimanda questa sfida e risolvila per ultima nel livello"></button>
            <button id="btn-next" type="button" class="hidden w-full py-2.5 px-4 rounded-xl font-bold text-sm text-white bg-emerald-600 hover:bg-emerald-700 shadow-sm transition flex items-center justify-center gap-2">
              <span id="btn-next-label">Prossima sfida</span>
              <span class="kbd-hint text-[11px] font-mono-code px-1.5 py-0.5 rounded bg-white/20">Invio</span>
            </button>
          </div>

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
        <h3 class="font-extrabold text-base text-slate-900">Come funziona ${APP.name}</h3>
        <button type="button" data-close-modal="modal-rules" class="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-500 flex items-center justify-center font-bold">✕</button>
      </div>
      <div class="p-5 space-y-3 text-sm text-slate-600 leading-relaxed">
        ${APP.rulesHTML}
        <p class="text-xs text-slate-500">
          Ogni livello ha <strong>20 sfide</strong>. Hai <strong id="rules-max-mistakes">3</strong> tentativi per livello: alla svista finale riparti dalla sfida 1 del livello corrente con un nuovo set di circuiti. Puoi lasciare in sospeso una sfida e riprenderla più tardi.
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

          <!-- Nome studente per attestati -->
          <div>
            <label for="set-student-name" class="block text-xs font-semibold text-slate-700 mb-1">Nome studente (per attestati)</label>
            <input id="set-student-name" type="text" placeholder="Es. Giulia Bianchi" class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          </div>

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

    <!-- MODALE ATTESTATO DI FINE LIVELLO E FINE PERCORSO -->
  <div id="modal-certificate" class="hidden fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
    <div class="bg-white rounded-2xl max-w-4xl w-full border border-slate-200 shadow-2xl overflow-hidden max-h-[94vh] flex flex-col">
      <!-- Barra controlli modale attestato -->
      <div class="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div class="flex items-center gap-2">
          <span class="text-lg">🎓</span>
          <h3 id="cert-modal-heading" class="font-extrabold text-sm sm:text-base text-slate-900">Attestato di Completamento</h3>
          <div id="cert-switcher" class="hidden ml-2 inline-flex rounded-lg bg-slate-200/80 p-0.5 text-xs font-semibold">
            <button id="btn-cert-tab-final" type="button" class="px-2.5 py-1 rounded-md bg-white text-amber-800 shadow-sm">Percorso Completo</button>
            <button id="btn-cert-tab-lvl3" type="button" class="px-2.5 py-1 rounded-md text-slate-600">Livello 3</button>
          </div>
        </div>
        <button type="button" data-close-modal="modal-certificate" class="w-8 h-8 rounded-lg hover:bg-slate-200/70 text-slate-600 flex items-center justify-center font-bold">✕</button>
      </div>

      <!-- Area anteprima attestato -->
      <div class="p-4 sm:p-6 overflow-y-auto bg-slate-100/80 space-y-4">
        <!-- Input rapido nome studente -->
        <div class="max-w-md mx-auto flex items-center gap-2 bg-white px-3.5 py-2 rounded-xl border border-slate-200 shadow-sm">
          <label for="cert-student-input" class="text-xs font-semibold text-slate-600 whitespace-nowrap">Intestato a:</label>
          <input id="cert-student-input" type="text" placeholder="Inserisci nome e cognome..." class="flex-1 text-sm font-bold text-slate-900 focus:outline-none" />
        </div>

        <!-- Card Attestato Stampabile -->
        <div id="cert-print-area" class="max-w-3xl mx-auto bg-white rounded-2xl border-4 border-indigo-600 p-6 sm:p-8 shadow-md relative overflow-hidden">
          <div id="cert-inner-border" class="border border-indigo-200 rounded-xl p-5 sm:p-7 space-y-5 relative">
            <div class="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <div id="cert-suite-tag" class="text-[11px] font-extrabold uppercase tracking-widest text-indigo-600">
                  Suite Circuiti e Breadboard · Certificazione Didattica
                </div>
                <h2 id="cert-title" class="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
                  Attestato di Livello 1
                </h2>
                <p id="cert-subtitle" class="text-xs sm:text-sm text-slate-500 mt-0.5">
                  Breadboard Connector — Collegamenti elettrici indiretti
                </p>
              </div>
              <div id="cert-seal" class="w-16 h-16 rounded-2xl bg-indigo-600 text-white flex flex-col items-center justify-center shadow-sm shrink-0">
                <span class="text-xl font-black leading-none" id="cert-seal-main">L1</span>
                <span class="text-[9px] font-bold uppercase tracking-wider mt-1">Verificato</span>
              </div>
            </div>

            <div class="text-center py-2 space-y-1.5">
              <p class="text-xs uppercase tracking-widest text-slate-400 font-semibold">Si certifica che</p>
              <div id="cert-display-name" class="text-2xl sm:text-3xl font-extrabold text-slate-900 border-b-2 border-slate-200 inline-block px-6 pb-1">
                Studente / Studentessa
              </div>
              <p id="cert-description" class="text-xs sm:text-sm text-slate-600 max-w-xl mx-auto pt-2 leading-relaxed">
                ha completato con successo tutte le 20 sfide di progettazione di collegamenti elettrici indiretti su breadboard.
              </p>
            </div>

            <!-- Metriche -->
            <div id="cert-metrics" class="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <!-- Popolato via JS -->
            </div>

            <!-- Competenze acquisite -->
            <div class="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5">
              <div class="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Competenze verificate</div>
              <ul id="cert-skills" class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-slate-700">
                <!-- Popolato via JS -->
              </ul>
            </div>

            <!-- Piede attestato -->
            <div class="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
              <div>Data rilascio: <strong id="cert-date" class="text-slate-700">--/--/----</strong></div>
              <div class="font-mono-code">ID: <strong id="cert-code" class="text-slate-700">BBC-0000</strong></div>
            </div>
          </div>
        </div>
      </div>

      <!-- Barra azioni attestato -->
      <div class="px-5 py-3.5 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div class="flex items-center gap-2">
          <button id="btn-download-png" type="button" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition">
            <span>🖼️ Scarica PNG</span>
          </button>
          <button id="btn-print-cert" type="button" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition">
            <span>🖨️ Stampa / PDF</span>
          </button>
        </div>

        <button id="btn-cert-continue" type="button" class="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold shadow-sm transition">
          Continua al Livello 2 →
        </button>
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
  document.getElementById('rules-max-mistakes').textContent = String(maxMistakes());

  document.getElementById('set-student-name').value = suiteSettings.studentName || '';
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
  document.getElementById('question-counter').textContent = `Sfida ${state.questionIndex + 1} / ${QUESTIONS_PER_LEVEL}`;

  const completedCount = state.results.filter((r) => r === 'correct').length;
  document.getElementById('level-progress-pct').textContent = `${Math.round((completedCount / QUESTIONS_PER_LEVEL) * 100)}%`;

  document.getElementById('progress-grid').innerHTML = state.results
    .map((res, idx) => {
      const isCurrent = idx === state.questionIndex;
      let cls = 'bg-slate-100 text-slate-500 border-slate-200';
      let content = `<span>${idx + 1}</span>`;
      let titleAttr = `Sfida ${idx + 1}`;
      if (res === 'correct') {
        cls = 'bg-emerald-500 text-white border-emerald-600';
        titleAttr += ' · Completata';
      } else if (res === 'wrong') {
        cls = 'bg-indigo-100 text-indigo-800 border-indigo-300';
        titleAttr += ' · Svista';
      } else if (res === 'deferred') {
        cls = 'bg-slate-100 text-slate-800 border-slate-400 border-dashed';
        content = `<span class="inline-flex items-center gap-0.5">${idx + 1}<svg class="w-2.5 h-2.5 text-slate-700 shrink-0" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><polygon points="6,1.5 11,10.5 1,10.5"/></svg></span>`;
        titleAttr += ' · Lasciata in sospeso';
      }
      if (isCurrent) cls += ' ring-2 ring-indigo-500 ring-offset-1 font-extrabold';
      const isNavigable = (res === null || res === 'deferred') && !isCurrent && !state.answered;
      if (isNavigable) {
        cls += ' cursor-pointer hover:bg-slate-200 hover:border-slate-500 transition';
        titleAttr += res === 'deferred' ? ' · Clicca per riprendere subito' : ' · Clicca per aprire questa sfida';
        return `<button type="button" data-jump-question="${idx}" title="${titleAttr}" class="h-7 w-full rounded-lg border text-xs font-semibold flex items-center justify-center ${cls}">${content}</button>`;
      }
      return `<div title="${titleAttr}" class="h-7 rounded-lg border text-xs font-semibold flex items-center justify-center ${cls}">${content}</div>`;
    })
    .join('');

  document.getElementById('score-display').textContent = `${state.score} pt`;

  const remaining = Math.max(0, maxMistakes() - state.mistakesInLevel);
  document.getElementById('hearts-display').innerHTML =
    '❤️'.repeat(remaining) + `<span class="opacity-30">${'🤍'.repeat(Math.max(0, maxMistakes() - remaining))}</span>`;

  document.getElementById('levels-roadmap').innerHTML = LEVEL_IDS
    .map((l) => {
      const m = APP.levelMeta[l];
      const isActive = l === state.currentLevel;
      const isDone = Boolean(state.levelStats[l]);
      let statusTag = '<span class="text-[11px] text-slate-400">In programma</span>';
      if (isDone) {
        statusTag = `<button type="button" data-open-level-cert="${l}" class="text-[11px] font-bold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 hover:bg-emerald-200 transition">📜 Attestato</button>`;
      } else if (isActive) {
        statusTag = '<span class="text-[11px] font-bold text-indigo-600">In corso</span>';
      }
      const box = isActive ? 'border-indigo-300 bg-indigo-50/50' : isDone ? 'border-emerald-200 bg-emerald-50/40' : 'border-slate-200/80 bg-slate-50/50';
      return `
        <div class="rounded-xl border p-2.5 ${box}">
          <div class="flex items-center justify-between gap-2">
            <div class="text-xs font-bold text-slate-800">Livello ${l} · ${m.shortName}</div>
            ${statusTag}
          </div>
          <p class="text-[11px] text-slate-500 mt-1 leading-snug">${m.description}</p>
        </div>`;
    })
    .join('');

  const allDone = LEVEL_IDS.every((l) => state.levelStats[l]);
  document.getElementById('btn-final-cert-sidebar').classList.toggle('hidden', !allDone);
}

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
      btnDefer.disabled = true;
      btnDefer.innerHTML = '<span>⏳ Ultima sfida rimasta del livello</span>';
    } else {
      btnDefer.disabled = false;
      const extra = deferred > 0 ? ` · ${deferred} in coda` : '';
      btnDefer.innerHTML = `<span class="inline-flex items-center gap-1.5">${DEFER_ICON} Lascia in sospeso${extra}</span>`;
    }
  }

  if (state.answered) {
    btnVerify.classList.add('hidden');
    btnNext.classList.remove('hidden');
    const label = document.getElementById('btn-next-label');
    if (state.mistakesInLevel >= maxMistakes()) label.textContent = 'Ricomincia il livello';
    else if (findNextUnresolvedIndex(state.questionIndex) === -1 && state.lastOutcome === 'correct') label.textContent = 'Vedi attestato livello';
    else label.textContent = 'Prossima sfida';
  } else {
    btnVerify.classList.toggle('hidden', Boolean(APP.noVerifyButton));
    btnVerify.disabled = !APP.canVerify();
    btnNext.classList.add('hidden');
  }

  if (APP.renderActions) APP.renderActions(state, q);
}

function renderFeedbackBox() {
  const box = document.getElementById('feedback-box');
  const example = document.getElementById('feedback-example');
  if (!state.answered) {
    box.classList.add('hidden');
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
    if (state.mistakesInLevel >= maxMistakes()) {
      body += `<br><br><span class="font-semibold text-indigo-800">Hai raggiunto ${maxMistakes()} sviste in questo livello: al prossimo clic ripartirai con calma dalla sfida 1.</span>`;
    }
  }
  document.getElementById('feedback-body').innerHTML = body;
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
function resetQuestionState() {
  state.answered = false;
  state.lastOutcome = null;
  if (APP.resetQuestionUI) APP.resetQuestionUI(state);
}

// Chiamata dal motore dell'app quando la risposta è stata valutata
function submitResult(isCorrect, outcome) {
  if (state.answered) return;
  state.answered = true;
  state.lastOutcome = isCorrect ? 'correct' : outcome || 'wrong';
  if (isCorrect) {
    state.results[state.questionIndex] = 'correct';
    state.score += 100 + state.currentLevel * 10;
    playTone('success');
  } else {
    state.results[state.questionIndex] = 'wrong';
    state.mistakesInLevel += 1;
    playTone('gentle_hint');
  }
  refreshAllUI();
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

  if (state.mistakesInLevel >= maxMistakes()) {
    startLevel(state.currentLevel);
    return;
  }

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
  const lvl = state.currentLevel;
  const elapsedSec = Math.max(1, Math.round((Date.now() - state.levelStartTime) / 1000));
  const accuracy = Math.round((QUESTIONS_PER_LEVEL / (QUESTIONS_PER_LEVEL + state.mistakesInLevel)) * 100);

  state.levelStats[lvl] = {
    level: lvl,
    score: state.score,
    mistakes: state.mistakesInLevel,
    accuracy,
    elapsedSec,
    dateStr: new Date().toLocaleDateString('it-IT'),
    code: `${APP.brand}-L${lvl}-${Math.floor(1000 + Math.random() * 9000)}`
  };

  playTone('level_up');
  refreshAllUI();
  openCertificateModal(lvl === NUM_LEVELS ? 'final' : 'level', lvl);
}

/* -------------------------------------------------------------------------
 * Attestati (anteprima, PNG, stampa)
 * ---------------------------------------------------------------------- */
function formatDuration(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

function openCertificateModal(mode, levelNum) {
  state.certViewMode = mode;
  state.certViewLevel = levelNum;
  const allThree = LEVEL_IDS.every((l) => state.levelStats[l]);
  document.getElementById('cert-switcher').classList.toggle('hidden', !allThree);
  document.getElementById('cert-student-input').value = suiteSettings.studentName || '';
  renderCertificateContent();
  document.getElementById('modal-certificate').classList.remove('hidden');
}

function metricBox(label, value, tone) {
  const cls = tone === 'gold' ? 'bg-amber-50/70 border-amber-200' : 'bg-slate-50 border-slate-200';
  const lab = tone === 'gold' ? 'text-amber-800' : 'text-slate-500';
  return `
    <div class="rounded-xl ${cls} border p-3 text-center">
      <div class="text-[11px] font-semibold ${lab}">${label}</div>
      <div class="text-lg font-extrabold text-slate-900 mt-0.5">${value}</div>
    </div>`;
}

function renderCertificateContent() {
  const mode = state.certViewMode;
  const lvl = state.certViewLevel;
  const studentName = (suiteSettings.studentName || '').trim() || 'Studente / Studentessa';
  const el = (id) => document.getElementById(id);
  const tabFinal = el('btn-cert-tab-final');
  const tabLvl3 = el('btn-cert-tab-lvl3');
  const btnContinue = el('btn-cert-continue');

  el('cert-display-name').textContent = studentName;

  if (mode === 'final') {
    tabFinal.className = 'px-2.5 py-1 rounded-md bg-white text-amber-800 shadow-sm';
    tabLvl3.className = 'px-2.5 py-1 rounded-md text-slate-600';
    tabLvl3.textContent = `Livello ${NUM_LEVELS}`;
    el('cert-print-area').className = 'max-w-3xl mx-auto bg-white rounded-2xl border-4 border-amber-500 p-6 sm:p-8 shadow-md relative overflow-hidden';
    el('cert-inner-border').className = 'border border-amber-200 rounded-xl p-5 sm:p-7 space-y-5 relative';
    el('cert-suite-tag').className = 'text-[11px] font-extrabold uppercase tracking-widest text-amber-700';
    el('cert-title').textContent = 'Diploma di Completamento Percorso';
    el('cert-subtitle').textContent = `${APP.name} — ${APP.certTopic}`;
    el('cert-seal').className = 'w-16 h-16 rounded-2xl bg-amber-500 text-white flex flex-col items-center justify-center shadow-sm shrink-0';
    el('cert-seal-main').textContent = '🏆';
    el('cert-description').innerHTML = `ha completato con successo tutti e <strong>${NUM_LEVELS} i livelli (${TOTAL_QUESTIONS} sfide)</strong> di ${APP.name}: ${APP.certTopic}.`;

    const stats = LEVEL_IDS.map((l) => state.levelStats[l] || { mistakes: 0, elapsedSec: 0, accuracy: 100 });
    const totMistakes = stats.reduce((a, s) => a + s.mistakes, 0);
    const totTime = stats.reduce((a, s) => a + s.elapsedSec, 0);
    const avgAcc = Math.round(stats.reduce((a, s) => a + s.accuracy, 0) / NUM_LEVELS);

    el('cert-metrics').innerHTML =
      metricBox('Sfide risolte', `${TOTAL_QUESTIONS} / ${TOTAL_QUESTIONS}`, 'gold') + metricBox('Punteggio totale', `${state.score} pt`, 'gold') +
      metricBox('Precisione media', `${avgAcc}%`, 'gold') + metricBox('Tempo totale', formatDuration(totTime), 'gold');
    el('cert-skills').innerHTML = APP.finalSkills(totMistakes)
      .map((sk) => `<li class="flex items-start gap-1.5"><span class="text-amber-600 font-bold">✓</span><span>${sk}</span></li>`).join('');
    el('cert-date').textContent = new Date().toLocaleDateString('it-IT');
    el('cert-code').textContent = state.finalCertCode;
    btnContinue.textContent = 'Ricomincia nuovo percorso';
  } else {
    tabFinal.className = 'px-2.5 py-1 rounded-md text-slate-600';
    tabLvl3.className = 'px-2.5 py-1 rounded-md bg-white text-indigo-800 shadow-sm';
    tabLvl3.textContent = `Livello ${lvl}`;

    const meta = APP.levelMeta[lvl];
    const stat = state.levelStats[lvl] || {
      score: state.score, mistakes: state.mistakesInLevel, accuracy: 100, elapsedSec: 30,
      dateStr: new Date().toLocaleDateString('it-IT'), code: `${APP.brand}-L${lvl}-0000`
    };
    const borderCol = LEVEL_BORDER[(lvl - 1) % 4];
    const innerCol = LEVEL_INNER[(lvl - 1) % 4];
    const sealCol = LEVEL_SEAL[(lvl - 1) % 4];

    el('cert-print-area').className = `max-w-3xl mx-auto bg-white rounded-2xl border-4 ${borderCol} p-6 sm:p-8 shadow-md relative overflow-hidden`;
    el('cert-inner-border').className = `border ${innerCol} rounded-xl p-5 sm:p-7 space-y-5 relative`;
    el('cert-suite-tag').className = 'text-[11px] font-extrabold uppercase tracking-widest text-indigo-600';
    el('cert-title').textContent = `Attestato — ${meta.title}`;
    el('cert-subtitle').textContent = `${APP.name} · ${APP.certTopic}`;
    el('cert-seal').className = `w-16 h-16 rounded-2xl ${sealCol} text-white flex flex-col items-center justify-center shadow-sm shrink-0`;
    el('cert-seal-main').textContent = `L${lvl}`;
    el('cert-description').innerHTML = `ha completato con successo tutte le <strong>20 sfide del ${meta.title}</strong> di ${APP.name}: ${APP.certTopic}.`;

    el('cert-metrics').innerHTML =
      metricBox('Sfide superate', '20 / 20') + metricBox('Punteggio', `${stat.score} pt`) +
      metricBox('Precisione', `${stat.accuracy}%`) + metricBox('Tempo livello', formatDuration(stat.elapsedSec));
    el('cert-skills').innerHTML = meta.skills
      .map((sk) => `<li class="flex items-start gap-1.5"><span class="text-emerald-600 font-bold">✓</span><span>${sk}</span></li>`).join('');
    el('cert-date').textContent = stat.dateStr;
    el('cert-code').textContent = stat.code;

    if (lvl < NUM_LEVELS && !state.levelStats[lvl + 1]) btnContinue.textContent = `Passa al Livello ${lvl + 1} →`;
    else if (lvl === NUM_LEVELS && LEVEL_IDS.every((l) => state.levelStats[l] || l === lvl)) btnContinue.textContent = 'Vedi Diploma Finale →';
    else btnContinue.textContent = 'Chiudi attestato';
  }
}

function downloadCertificatePNG() {
  const canvas = document.createElement('canvas');
  canvas.width = 1400;
  canvas.height = 990;
  const ctx = canvas.getContext('2d');

  const isFinal = state.certViewMode === 'final';
  const lvl = state.certViewLevel;
  const accent = isFinal ? '#d97706' : LEVEL_HEX[(lvl - 1) % 4];
  const studentName = (suiteSettings.studentName || '').trim() || 'Studente / Studentessa';
  const stat = state.levelStats[lvl] || {
    score: state.score, accuracy: 100, elapsedSec: 30,
    dateStr: new Date().toLocaleDateString('it-IT'), code: `${APP.brand}-L${lvl}-0000`
  };

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 1400, 990);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 14;
  ctx.strokeRect(36, 36, 1328, 918);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.strokeRect(60, 60, 1280, 870);

  ctx.fillStyle = accent;
  ctx.font = 'bold 22px Inter, sans-serif';
  ctx.fillText('SUITE CIRCUITI E BREADBOARD · CERTIFICAZIONE DIDATTICA', 100, 130);
  ctx.fillStyle = '#0f172a';
  ctx.font = '800 50px Inter, sans-serif';
  ctx.fillText(isFinal ? 'Diploma di Completamento Percorso' : `Attestato — ${APP.levelMeta[lvl].title}`, 100, 195);
  ctx.fillStyle = '#64748b';
  ctx.font = '500 24px Inter, sans-serif';
  ctx.fillText(`${APP.name} — ${APP.certTopic}`, 100, 236);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 20px Inter, sans-serif';
  ctx.fillText('SI CERTIFICA CHE', 700, 340);
  ctx.fillStyle = '#0f172a';
  ctx.font = '800 54px Inter, sans-serif';
  ctx.fillText(studentName, 700, 415);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(320, 438);
  ctx.lineTo(1080, 438);
  ctx.stroke();
  ctx.fillStyle = '#475569';
  ctx.font = '500 24px Inter, sans-serif';
  ctx.fillText(
    isFinal ? 'ha completato con successo tutti e ' + NUM_LEVELS + ' i livelli (' + TOTAL_QUESTIONS + ' sfide).' : `ha completato con successo le 20 sfide del ${APP.levelMeta[lvl].title}.`,
    700, 495
  );

  const boxes = isFinal
    ? [['SFIDE RISOLTE', `${TOTAL_QUESTIONS} / ${TOTAL_QUESTIONS}`], ['PUNTEGGIO', `${state.score} pt`], ['LIVELLI', `${NUM_LEVELS} / ${NUM_LEVELS}`], ['STATO', 'Completato']]
    : [['SFIDE RISOLTE', '20 / 20'], ['PUNTEGGIO', `${stat.score} pt`], ['PRECISIONE', `${stat.accuracy}%`], ['TEMPO', formatDuration(stat.elapsedSec)]];
  boxes.forEach((b, idx) => {
    const bx = 100 + idx * 305;
    const by = 560;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(bx, by, 280, 130);
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, 280, 130);
    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 17px Inter, sans-serif';
    ctx.fillText(b[0], bx + 140, by + 46);
    ctx.fillStyle = '#0f172a';
    ctx.font = '800 32px Inter, sans-serif';
    ctx.fillText(b[1], bx + 140, by + 95);
  });

  ctx.textAlign = 'left';
  ctx.fillStyle = '#64748b';
  ctx.font = '500 20px Inter, sans-serif';
  ctx.fillText(`Data rilascio: ${new Date().toLocaleDateString('it-IT')}`, 100, 880);
  ctx.textAlign = 'right';
  ctx.fillText(`Codice: ${isFinal ? state.finalCertCode : stat.code}`, 1300, 880);

  const link = document.createElement('a');
  const slug = APP.name.replace(/\s+/g, '_');
  link.download = isFinal ? `Attestato_${slug}_Completo.png` : `Attestato_${slug}_Livello_${lvl}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

/* -------------------------------------------------------------------------
 * Eventi comuni
 * ---------------------------------------------------------------------- */
const MODAL_IDS = ['modal-rules', 'modal-settings', 'modal-certificate', 'modal-intro'];
const anyModalOpen = () => MODAL_IDS.some((id) => !document.getElementById(id).classList.contains('hidden'));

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
  $('btn-settings').addEventListener('click', () => {
    applySettingsToDOM();
    $('modal-settings').classList.remove('hidden');
  });
  $('btn-intro-ok').addEventListener('click', () => $('modal-intro').classList.add('hidden'));
  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => $(btn.getAttribute('data-close-modal')).classList.add('hidden'));
  });

  // Impostazioni comuni
  $('set-student-name').addEventListener('input', (e) => { suiteSettings.studentName = e.target.value; saveSuite(); });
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

  // Attestati
  $('levels-roadmap').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-open-level-cert]');
    if (btn) openCertificateModal('level', Number(btn.getAttribute('data-open-level-cert')));
  });
  $('btn-final-cert-sidebar').addEventListener('click', () => openCertificateModal('final', NUM_LEVELS));
  $('cert-student-input').addEventListener('input', (e) => {
    suiteSettings.studentName = e.target.value;
    saveSuite();
    $('set-student-name').value = suiteSettings.studentName;
    renderCertificateContent();
  });
  $('btn-cert-tab-final').addEventListener('click', () => { state.certViewMode = 'final'; renderCertificateContent(); });
  $('btn-cert-tab-lvl3').addEventListener('click', () => { state.certViewMode = 'level'; state.certViewLevel = NUM_LEVELS; renderCertificateContent(); });
  $('btn-download-png').addEventListener('click', downloadCertificatePNG);
  $('btn-print-cert').addEventListener('click', () => window.print());
  $('btn-cert-continue').addEventListener('click', () => {
    const modal = $('modal-certificate');
    if (state.certViewMode === 'final') {
      modal.classList.add('hidden');
      state.score = 0;
      state.levelStats = Object.fromEntries(LEVEL_IDS.map((l) => [l, null]));
      state.seenIntros = new Set();
      state.finalCertCode = newFinalCode();
      startLevel(1);
    } else if (state.certViewLevel < NUM_LEVELS && !state.levelStats[state.certViewLevel + 1]) {
      modal.classList.add('hidden');
      startLevel(state.certViewLevel + 1);
    } else if (state.certViewLevel === NUM_LEVELS && LEVEL_IDS.every((l) => state.levelStats[l] || l === state.certViewLevel)) {
      state.certViewMode = 'final';
      renderCertificateContent();
    } else {
      modal.classList.add('hidden');
    }
  });

  // Tastiera: Esc chiude le finestre, Invio verifica o passa avanti
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (anyModalOpen()) MODAL_IDS.forEach((id) => $(id).classList.add('hidden'));
      else if (APP.onEscape) APP.onEscape();
      return;
    }
    if (anyModalOpen()) return;
    if (APP.onKey && APP.onKey(e)) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      if (state.answered) nextStep();
      else if (!APP.noVerifyButton) APP.verify();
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
  startLevel(1);
});
