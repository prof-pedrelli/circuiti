/* Breadboard Connector — motore dell'app.
 * Il guscio comune (barra laterale, livelli, impostazioni, attestato) è in shared/js/suite-shell.js */

const APP = {
  id: 'connector',
  brand: 'BBC',
  name: 'Breadboard Connector',
  tagline: 'Allenatore di collegamenti indiretti',
  certTopic: 'collegamenti elettrici indiretti',
  settingsKey: 'circuit_suite_app_connector_v1',
  appDefaults: {},
  verifyLabel: 'Verifica collegamento',

  iconSVG: `<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="5" cy="17" r="2.5"></circle><circle cx="19" cy="17" r="2.5"></circle><circle cx="12" cy="7" r="2.5"></circle><path d="M7 15.5L10.5 9"></path><path d="M13.5 9L17 15.5"></path></svg>`,
  subtitleHTML: 'Collega elettricamente A e B con un solo ponte <strong>indiretto</strong>',

  legendHTML: `
    <span class="inline-flex items-center gap-1.5 font-semibold text-slate-800"><span class="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block"></span> Punto A</span>
    <span class="text-slate-300">•</span>
    <span class="inline-flex items-center gap-1.5 font-semibold text-slate-800"><span class="w-2.5 h-2.5 rounded-full bg-violet-600 inline-block"></span> Punto B</span>
    <span class="text-slate-300">•</span>
    <span class="inline-flex items-center gap-1.5 font-semibold text-emerald-700"><span class="w-3 h-1 rounded-full bg-emerald-500 inline-block"></span> Tuo ponte</span>`,

  objectiveHTML: 'Rendi elettricamente connessi <span class="text-amber-600">A</span> e <span class="text-violet-600">B</span> con <span class="underline decoration-emerald-500 decoration-2">un solo</span> collegamento indiretto',

  actionsHTML: `
<!-- Stato selettore foro 1 -> foro 2 -->
<div class="rounded-xl bg-slate-50 border border-slate-200 p-2.5 space-y-2">
  <div class="flex items-center justify-between text-xs font-semibold text-slate-700">
    <span>Il tuo collegamento (1 filo)</span>
    <button id="btn-clear-wire" type="button" class="text-xs font-semibold text-slate-500 hover:text-indigo-600 underline disabled:opacity-40 disabled:no-underline" disabled>
      Annulla
    </button>
  </div>

  <div class="grid grid-cols-2 gap-2">
    <div id="slot-start" class="rounded-lg border border-dashed border-slate-300 bg-white px-2 py-1.5 text-center">
      <div class="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Estremo 1</div>
      <div id="slot-start-val" class="font-mono-code text-xs font-bold text-slate-400 mt-0.5">Clicca foro</div>
    </div>
    <div id="slot-end" class="rounded-lg border border-dashed border-slate-300 bg-white px-2 py-1.5 text-center">
      <div class="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Estremo 2</div>
      <div id="slot-end-val" class="font-mono-code text-xs font-bold text-slate-400 mt-0.5">In attesa</div>
    </div>
  </div>

  <p id="selection-guide" class="text-[11px] text-slate-500 leading-snug">
    1. Fai clic su un primo foro libero della breadboard.<br>
    2. Fai clic su un secondo foro per tendere il ponte.
  </p>
</div>
  `,

  noteHTML: `
    <div class="font-bold flex items-center gap-1.5"><span>⚠️</span> Regola del collegamento indiretto</div>
    <p class="leading-relaxed text-amber-800">Il tuo filo verde <strong>non</strong> deve toccare direttamente né <strong>A</strong> né <strong>B</strong>: deve sfruttare le piste interne o i ponticelli blu già presenti!</p>`,

  kbdHTML: '<kbd class="px-1.5 py-0.5 bg-slate-100 rounded text-slate-600 font-mono-code">Esc</kbd> annulla · <kbd class="px-1.5 py-0.5 bg-slate-100 rounded text-slate-600 font-mono-code">Invio</kbd> conferma',

  rulesHTML: `
    <p>In ogni sfida ti vengono mostrati due punti <strong class="text-amber-600">A</strong> e <strong class="text-violet-600">B</strong> inizialmente <strong>isolati</strong> tra loro, insieme ad alcuni collegamenti blu già montati.</p>
    <div class="rounded-xl bg-indigo-50/70 border border-indigo-200 p-3.5 space-y-2 text-xs text-slate-700">
      <div class="font-bold text-indigo-900">Le 3 regole d'oro:</div>
      <ul class="list-disc pl-4 space-y-1">
        <li>Puoi inserire <strong>un solo filo verde</strong> cliccando su due fori liberi diversi.</li>
        <li>Alla fine, <strong>A e B devono appartenere allo stesso nodo elettrico</strong> (continuità completa).</li>
        <li><strong>Vietato il collegamento diretto:</strong> nessuno dei due estremi del tuo filo verde può essere inserito direttamente nel foro <strong>A</strong> o nel foro <strong>B</strong>.</li>
      </ul>
    </div>`,

  levelMeta: {
    1: {
      title: 'Livello 1 · Base', shortName: 'Base', wireRange: [1, 2],
      description: '1–2 collegamenti blu già presenti. Sfrutta le strisce orizzontali e i primi binari verticali.',
      skills: ['Riconoscimento delle piste orizzontali a–e e f–j', 'Superamento del solco centrale tramite ponticelli indiretti', 'Uso dei binari verticali di alimentazione + e −', 'Rispetto del vincolo di collegamento non diretto']
    },
    2: {
      title: 'Livello 2 · Intermedio', shortName: 'Intermedio', wireRange: [3, 4],
      description: '3–4 collegamenti blu con percorsi multi-tratto e nodi ramificati.',
      skills: ['Analisi di reti multi-tratto con 3–4 ponticelli', 'Individuazione di nodi estesi su più righe e binari', 'Distinzione tra rami attivi e rami isolati (distrattori)', 'Sintesi del ponte minimo per chiudere il percorso']
    },
    3: {
      title: 'Livello 3 · Avanzato', shortName: 'Avanzato', wireRange: [5, 6],
      description: '5–6 collegamenti blu con reti articolate e nodi complessi.',
      skills: ['Tracciamento topologico di reti complesse a 5–6 ponticelli', 'Gestione di percorsi indiretti attraverso binari bilaterali', 'Esclusione rapida di rami morti e ponti ridondanti', 'Padronanza completa della continuità su breadboard']
    }
  },

  finalSkills: (totMistakes) => [
    'Analisi topologica completa di strisce a–e, f–j e binari +/−',
    'Progettazione di ponti indiretti su reti multi-nodo complesse',
    `Gestione accurata delle connessioni (${totMistakes} sviste totali su 60 prove)`,
    'Applicazione rigorosa della continuità elettrica senza cortocircuiti diretti'
  ],

  // ---- ganci richiesti dal guscio ----
  coordLabels: (q) => [HOLE_MAP[q.pointA].shortLabel, HOLE_MAP[q.pointB].shortLabel],
  pillText: (q) => (q.wires.length === 1 ? '1 ponticello presente' : `${q.wires.length} ponticelli presenti`),
  canVerify: () => Boolean(state.selectedStart && state.selectedEnd),
  verify: verifyUserWire,
  renderBoard: renderBreadboard,
  generateLevelQuestions: (level) => generateLevelQuestions(level),
  generateReplacement: (level, idx) => generateSingleQuestion(level, idx),
  resetQuestionUI: (st) => { st.selectedStart = null; st.selectedEnd = null; },
  onEscape: () => clearUserWire(),
  renderActions: renderBuilderPanel,
  feedback: buildFeedback,
  init: () => {
    document.getElementById('breadboard-svg').addEventListener('click', (e) => {
      const g = e.target.closest('[data-hole-id]');
      if (g) handleHoleClick(g.getAttribute('data-hole-id'));
    });
    document.getElementById('btn-clear-wire').addEventListener('click', clearUserWire);
  }
};

const NUM_ROWS = 10;
const STRIP_COLS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'];
const RAILS = ['L+', 'L-', 'R+', 'R-'];

// Coordinate SVG sul viewBox 660x470
const COL_X = CircuitBoard.COL_X;
const getRowY = CircuitBoard.rowY;

// Costruzione mappa completa dei 140 fori
const HOLES = [];
const HOLE_MAP = {};

for (let r = 1; r <= NUM_ROWS; r++) {
  RAILS.forEach((rail) => {
    const id = `${rail}${r}`;
    const h = {
      id,
      row: r,
      col: rail,
      x: COL_X[rail],
      y: getRowY(r),
      group: `RAIL_${rail}`,
      label: `${rail} (riga ${r})`,
      shortLabel: `${rail}:${r}`
    };
    HOLES.push(h);
    HOLE_MAP[id] = h;
  });

  STRIP_COLS.forEach((col) => {
    const id = `${r}${col}`;
    const side = ['a', 'b', 'c', 'd', 'e'].includes(col) ? 'LEFT' : 'RIGHT';
    const h = {
      id,
      row: r,
      col,
      x: COL_X[col],
      y: getRowY(r),
      group: `STRIP_${r}_${side}`,
      label: `${r}${col}`,
      shortLabel: `${r}${col}`
    };
    HOLES.push(h);
    HOLE_MAP[id] = h;
  });
}


/* =========================================================================
 * 5. MOTORE ELETTRICO (UNION-FIND SU PISTE INTERNE E PONTICELLI)
 * ========================================================================= */
function computeComponents(wires) {
  const parent = {};
  HOLES.forEach((h) => {
    parent[h.id] = h.id;
  });

  function find(x) {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  }

  function union(a, b) {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[rb] = ra;
  }

  // 1) Connessioni interne della breadboard (stesso group)
  const byGroup = {};
  HOLES.forEach((h) => {
    if (!byGroup[h.group]) byGroup[h.group] = [];
    byGroup[h.group].push(h.id);
  });
  Object.values(byGroup).forEach((ids) => {
    for (let i = 1; i < ids.length; i++) {
      union(ids[0], ids[i]);
    }
  });

  // 2) Collegamenti esterni (fili)
  wires.forEach((w) => {
    if (HOLE_MAP[w.from] && HOLE_MAP[w.to]) {
      union(w.from, w.to);
    }
  });

  const rootMap = {};
  HOLES.forEach((h) => {
    rootMap[h.id] = find(h.id);
  });
  return rootMap;
}

function areConnected(holeA, holeB, wires) {
  const comp = computeComponents(wires);
  return comp[holeA] === comp[holeB];
}

function getOccupiedSet(wires, extraIds = []) {
  const occ = new Set(extraIds);
  wires.forEach((w) => {
    occ.add(w.from);
    occ.add(w.to);
  });
  return occ;
}

/**
 * Trova tutte le coppie valide (u, v) che risolvono la sfida:
 * - u e v sono fori liberi (non occupati da fili blu, né uguali ad A o B)
 * - u !== v
 * - aggiungendo {from: u, to: v}, A e B diventano elettricamente connessi
 */
function findValidSolutions(question) {
  const { pointA, pointB, wires } = question;
  const occupied = getOccupiedSet(wires, [pointA, pointB]);
  const comp = computeComponents(wires);
  const rootA = comp[pointA];
  const rootB = comp[pointB];

  if (rootA === rootB) return [];

  const nodeAHoles = [];
  const nodeBHoles = [];

  HOLES.forEach((h) => {
    if (occupied.has(h.id)) return;
    if (comp[h.id] === rootA) nodeAHoles.push(h.id);
    else if (comp[h.id] === rootB) nodeBHoles.push(h.id);
  });

  const solutions = [];
  for (let i = 0; i < nodeAHoles.length; i++) {
    for (let j = 0; j < nodeBHoles.length; j++) {
      solutions.push([nodeAHoles[i], nodeBHoles[j]]);
    }
  }
  return solutions;
}

/* =========================================================================
 * 6. GENERATORE PROCEDURALE DELLE 15 SFIDE PER LIVELLO
 * ========================================================================= */
function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function generateSingleQuestion(level, indexInLevel) {
  const [minWires, maxWires] = APP.levelMeta[level].wireRange;
  const targetWireCount =
    indexInLevel < 10 ? minWires : maxWires;

  for (let attempt = 0; attempt < 250; attempt++) {
    const wires = [];
    const usedHoles = new Set();

    // Costruiamo gradualmente una rete con targetWireCount fili blu
    for (let wIdx = 0; wIdx < targetWireCount; wIdx++) {
      const comp = computeComponents(wires);
      const candidates = shuffle(HOLES.filter((h) => !usedHoles.has(h.id)));
      if (candidates.length < 2) break;

      let added = false;
      for (let i = 0; i < candidates.length && !added; i++) {
        for (let j = i + 1; j < candidates.length; j++) {
          const h1 = candidates[i];
          const h2 = candidates[j];
          // Evita fili inutili sulla stessa pista interna o troppo ravvicinati
          if (comp[h1.id] === comp[h2.id]) continue;
          const dist = Math.hypot(h1.x - h2.x, h1.y - h2.y);
          if (dist < 45 || dist > 380) continue;

          wires.push({ from: h1.id, to: h2.id });
          usedHoles.add(h1.id);
          usedHoles.add(h2.id);
          added = true;
          break;
        }
      }
    }

    if (wires.length < minWires) continue;

    // Scegliamo A e B su due componenti distinti, con almeno 1 foro libero ciascuno
    // per garantire che esista almeno un ponte indiretto valido
    const comp = computeComponents(wires);
    const freeByRoot = {};

    HOLES.forEach((h) => {
      if (usedHoles.has(h.id)) return;
      const root = comp[h.id];
      if (!freeByRoot[root]) freeByRoot[root] = [];
      freeByRoot[root].push(h);
    });

    // Ogni componente candidato deve avere almeno 2 fori liberi:
    // uno per A (o B) e almeno un altro foro libero per il ponte indiretto
    const eligibleRoots = Object.keys(freeByRoot).filter(
      (r) => freeByRoot[r].length >= 2
    );
    if (eligibleRoots.length < 2) continue;

    // Preferiamo componenti che abbiano almeno un filo blu collegato (più didattico)
    const wiredRoots = new Set();
    wires.forEach((w) => {
      wiredRoots.add(comp[w.from]);
      wiredRoots.add(comp[w.to]);
    });

    const sortedRoots = shuffle(eligibleRoots).sort((r1, r2) => {
      const w1 = wiredRoots.has(r1) ? 1 : 0;
      const w2 = wiredRoots.has(r2) ? 1 : 0;
      return w2 - w1;
    });

    const rootA = sortedRoots[0];
    const rootB = sortedRoots[1];

    // Al Livello 2 e 3 assicuriamoci che almeno uno dei due nodi (A o B) sia esteso da un filo blu
    if (level >= 2 && !wiredRoots.has(rootA) && !wiredRoots.has(rootB)) {
      continue;
    }

    const pointA = pickRandom(freeByRoot[rootA]).id;
    const pointB = pickRandom(freeByRoot[rootB]).id;

    // Verifica distanza visiva minima tra A e B
    const distAB = Math.hypot(
      HOLE_MAP[pointA].x - HOLE_MAP[pointB].x,
      HOLE_MAP[pointA].y - HOLE_MAP[pointB].y
    );
    if (distAB < 65) continue;

    const q = { pointA, pointB, wires };
    const solutions = findValidSolutions(q);
    if (solutions.length >= 1) {
      q.sampleSolution = pickRandom(solutions);
      q.totalSolutions = solutions.length;
      return q;
    }
  }

  // Fallback garantito e deterministico
  const fallback = {
    pointA: '2b',
    pointB: '7h',
    wires: [
      { from: '2e', to: '5a' },
      { from: '7f', to: '8e' }
    ]
  };
  const sols = findValidSolutions(fallback);
  fallback.sampleSolution = sols[0] || ['5c', '8b'];
  fallback.totalSolutions = sols.length;
  return fallback;
}

function generateLevelQuestions(level) {
  const list = [];
  const signatures = new Set();
  let guard = 0;
  while (list.length < QUESTIONS_PER_LEVEL && guard < 600) {
    guard++;
    const q = generateSingleQuestion(level, list.length);
    const sig = `${q.pointA}-${q.pointB}-${q.wires.map((w) => w.from + w.to).sort().join(',')}`;
    if (!signatures.has(sig)) {
      signatures.add(sig);
      list.push(q);
    }
  }
  return list;
}

/* =========================================================================
 * 7. RENDERING DELLA BREADBOARD SVG
 * ========================================================================= */
function renderBreadboard() {
  const svg = document.getElementById('breadboard-svg');
  if (!svg) return;

  const q = state.questions[state.questionIndex];
  if (!q) return;

  const parts = [];

  // Sfondo corpo breadboard in ABS avorio
  parts.push(`
    <defs>
      <filter id="wireShadow" x="-15%" y="-15%" width="130%" height="130%">
        <feDropShadow dx="0" dy="2.5" stdDeviation="2.2" flood-color="#0f172a" flood-opacity="0.24"/>
      </filter>
      <filter id="userWireShadow" x="-15%" y="-15%" width="130%" height="130%">
        <feDropShadow dx="0" dy="3" stdDeviation="2.6" flood-color="#065f46" flood-opacity="0.32"/>
      </filter>
    </defs>

  `);
  parts.push(CircuitBoard.staticMarkup());

  // Vista a raggi X delle piste interne dopo la verifica
  if (state.answered && appSettings.showTraces) {
    parts.push(renderInternalTraces(q));
  }

  // Disegno dei fori
  const occupiedBlue = getOccupiedSet(q.wires);
  HOLES.forEach((h) => {
    const isA = h.id === q.pointA;
    const isB = h.id === q.pointB;
    const isUserStart = h.id === state.selectedStart;
    const isUserEnd = h.id === state.selectedEnd;
    const isBlueOcc = occupiedBlue.has(h.id);
    const isClickable = !state.answered && !isBlueOcc && !isA && !isB;

    parts.push(`
      <g class="${isClickable ? 'bb-hole-group' : ''}" data-hole-id="${h.id}">
        <!-- Area cliccabile ampia per touch -->
        <circle cx="${h.x}" cy="${h.y}" r="13" fill="transparent"/>
        <!-- Alone hover -->
        <circle class="bb-hole-hover" cx="${h.x}" cy="${h.y}" r="10.5" fill="rgba(16, 185, 129, 0.22)" opacity="0"/>
        ${CircuitBoard.holeGlyph(h.x, h.y)}
        ${isUserStart || isUserEnd ? `<circle cx="${h.x}" cy="${h.y}" r="9" fill="none" stroke="#10b981" stroke-width="2.5"/>` : ''}
      </g>
    `);
  });

  // Ponticelli blu preesistenti
  q.wires.forEach((w) => {
    parts.push(renderWireSVG(w.from, w.to, '#2563eb', '#1d4ed8', 'wireShadow', false));
  });

  // Se in caso di svista viene mostrato l'esempio suggerito, disegniamolo tratteggiato
  if (state.answered && state.lastOutcome !== 'correct' && appSettings.showExample && q.sampleSolution) {
    const [exFrom, exTo] = q.sampleSolution;
    parts.push(renderWireSVG(exFrom, exTo, '#6366f1', '#4338ca', 'wireShadow', true));
  }

  // Ponticello verde dell'utente (se selezionato almeno il primo foro o entrambi)
  if (state.selectedStart && state.selectedEnd) {
    const strokeMain =
      !state.answered
        ? '#10b981'
        : state.lastOutcome === 'correct'
        ? '#059669'
        : '#6366f1';
    const strokeDark =
      !state.answered
        ? '#047857'
        : state.lastOutcome === 'correct'
        ? '#065f46'
        : '#4338ca';
    parts.push(renderWireSVG(state.selectedStart, state.selectedEnd, strokeMain, strokeDark, 'userWireShadow', false));
  } else if (state.selectedStart) {
    const hStart = HOLE_MAP[state.selectedStart];
    parts.push(`
      <g pointer-events="none">
        <circle cx="${hStart.x}" cy="${hStart.y}" r="8.5" fill="#10b981" stroke="#ffffff" stroke-width="2"/>
        <circle cx="${hStart.x}" cy="${hStart.y}" r="12" fill="none" stroke="#10b981" stroke-width="1.8" stroke-dasharray="3 2"/>
      </g>
    `);
  }

  // Badge target A e B sempre ben visibili sopra i fori
  parts.push(renderTargetBadge(q.pointA, 'A', '#f59e0b', '#b45309'));
  parts.push(renderTargetBadge(q.pointB, 'B', '#7c3aed', '#5b21b6'));

  svg.innerHTML = parts.join('');
}

function renderWireSVG(fromId, toId, color, darkColor, filterId, isDashed) {
  const h1 = HOLE_MAP[fromId];
  const h2 = HOLE_MAP[toId];
  if (!h1 || !h2) return '';

  const dx = h2.x - h1.x;
  const dy = h2.y - h1.y;
  const dist = Math.hypot(dx, dy);
  // Curva morbida ad arco per simulare un ponticello flessibile sopra la board
  const mx = (h1.x + h2.x) / 2;
  const my = (h1.y + h2.y) / 2;
  const nx = -dy / (dist || 1);
  const ny = dx / (dist || 1);
  const arch = Math.min(28, Math.max(10, dist * 0.14));
  const cx = mx + nx * arch;
  const cy = my + ny * arch;

  const dashAttr = isDashed ? 'stroke-dasharray="7 5" opacity="0.82"' : '';

  return `
    <g pointer-events="none" filter="url(#${filterId})">
      <path d="M ${h1.x} ${h1.y} Q ${cx} ${cy} ${h2.x} ${h2.y}"
            fill="none" stroke="${color}" stroke-width="5.2" stroke-linecap="round" ${dashAttr}/>
      <path d="M ${h1.x} ${h1.y} Q ${cx} ${cy} ${h2.x} ${h2.y}"
            fill="none" stroke="#ffffff" stroke-width="1.2" stroke-linecap="round" opacity="0.35" ${dashAttr}/>
      <!-- Cappucci isolanti alle estremità -->
      <circle cx="${h1.x}" cy="${h1.y}" r="5.5" fill="${darkColor}" stroke="#ffffff" stroke-width="1.5"/>
      <circle cx="${h2.x}" cy="${h2.y}" r="5.5" fill="${darkColor}" stroke="#ffffff" stroke-width="1.5"/>
    </g>
  `;
}

function renderTargetBadge(holeId, letter, fillHex, strokeHex) {
  const h = HOLE_MAP[holeId];
  if (!h) return '';
  return `
    <g pointer-events="none">
      <circle class="target-pulse" cx="${h.x}" cy="${h.y}" r="14.5" fill="none" stroke="${fillHex}" stroke-width="2"/>
      <circle cx="${h.x}" cy="${h.y}" r="11.5" fill="${fillHex}" stroke="#ffffff" stroke-width="2"/>
      <text x="${h.x}" y="${h.y + 4}" text-anchor="middle" font-size="12" font-weight="800" fill="#ffffff" font-family="Inter, sans-serif">${letter}</text>
    </g>
  `;
}

function renderInternalTraces(q) {
  const activeWires = [...q.wires];
  if (state.selectedStart && state.selectedEnd) {
    activeWires.push({ from: state.selectedStart, to: state.selectedEnd });
  }
  const comp = computeComponents(activeWires);
  const rootA = comp[q.pointA];
  const rootB = comp[q.pointB];
  const connected = rootA === rootB;

  const groupsA = new Set();
  const groupsB = new Set();

  HOLES.forEach((h) => {
    if (comp[h.id] === rootA) groupsA.add(h.group);
    else if (comp[h.id] === rootB) groupsB.add(h.group);
  });

  const out = ['<g pointer-events="none" opacity="0.34">'];

  function drawGroupHighlight(groupKey, color) {
    if (groupKey.startsWith('RAIL_')) {
      const rail = groupKey.replace('RAIL_', '');
      const x = COL_X[rail];
      out.push(`<rect x="${x - 8}" y="${getRowY(1) - 8}" width="16" height="${getRowY(NUM_ROWS) - getRowY(1) + 16}" rx="6" fill="${color}"/>`);
    } else if (groupKey.startsWith('STRIP_')) {
      const [, rowStr, side] = groupKey.split('_');
      const y = getRowY(Number(rowStr));
      const x1 = side === 'LEFT' ? COL_X['a'] : COL_X['f'];
      const x2 = side === 'LEFT' ? COL_X['e'] : COL_X['j'];
      out.push(`<rect x="${x1 - 8}" y="${y - 8}" width="${x2 - x1 + 16}" height="16" rx="6" fill="${color}"/>`);
    }
  }

  groupsA.forEach((g) => drawGroupHighlight(g, connected ? '#10b981' : '#f59e0b'));
  if (!connected) {
    groupsB.forEach((g) => drawGroupHighlight(g, '#8b5cf6'));
  }

  out.push('</g>');
  return out.join('');
}

/* =========================================================================
 * 8. AGGIORNAMENTO INTERFACCIA (SIDEBAR, CONTROLLI, FEEDBACK)
 * ========================================================================= */

/* =========================================================================
 * INTERAZIONE: SELEZIONE DEI DUE ESTREMI DEL PONTE E VERIFICA
 * ========================================================================= */
function handleHoleClick(holeId) {
  if (state.answered) return;
  const q = currentQuestion();
  if (!q || !HOLE_MAP[holeId]) return;
  if (getOccupiedSet(q.wires).has(holeId)) return; // foro già occupato da un filo blu

  playTone('click');
  if (!state.selectedStart) {
    state.selectedStart = holeId;
  } else if (state.selectedStart === holeId) {
    state.selectedStart = null;
  } else if (!state.selectedEnd) {
    state.selectedEnd = holeId;
  } else {
    state.selectedEnd = holeId === state.selectedEnd ? null : holeId;
  }
  refreshAllUI();
}

function clearUserWire() {
  if (state.answered) return;
  state.selectedStart = null;
  state.selectedEnd = null;
  playTone('click');
  refreshAllUI();
}

/* Verifica: nessun estremo su A o B (collegamento indiretto) e continuità tra A e B */
function verifyUserWire() {
  if (state.answered || !state.selectedStart || !state.selectedEnd) return;
  const q = currentQuestion();
  if (!q) return;
  const u1 = state.selectedStart;
  const u2 = state.selectedEnd;
  const touchesDirect = [u1, u2].some((h) => h === q.pointA || h === q.pointB);
  const connected = areConnected(q.pointA, q.pointB, [...q.wires, { from: u1, to: u2 }]);
  const ok = !touchesDirect && connected;
  submitResult(ok, ok ? 'correct' : touchesDirect ? 'direct_forbidden' : 'still_isolated');
}

/* Pannello di costruzione nella colonna destra */
function renderBuilderPanel() {
  const set = (slot, val, text, startedHint) => {
    const box = document.getElementById(slot);
    const lab = document.getElementById(slot + '-val');
    if (val) {
      box.className = 'rounded-lg border border-emerald-400 bg-emerald-50/70 px-2.5 py-2 text-center';
      lab.className = 'font-mono-code text-sm font-extrabold text-emerald-800 mt-0.5';
      lab.textContent = HOLE_MAP[val].shortLabel;
    } else {
      box.className = 'rounded-lg border border-dashed border-slate-300 bg-white px-2.5 py-2 text-center';
      lab.className = 'font-mono-code text-sm font-bold text-slate-400 mt-0.5';
      lab.textContent = text;
    }
  };
  set('slot-start', state.selectedStart, 'Clicca foro');
  set('slot-end', state.selectedEnd, state.selectedStart ? 'Clicca 2° foro' : 'In attesa');
  document.getElementById('btn-clear-wire').disabled = state.answered || (!state.selectedStart && !state.selectedEnd);

  const guide = document.getElementById('selection-guide');
  if (state.answered) guide.textContent = 'Osserva la breadboard per analizzare il percorso elettrico.';
  else if (!state.selectedStart) guide.innerHTML = '1. Fai clic su un primo foro libero della breadboard.<br>2. Fai clic su un secondo foro per tendere il ponte.';
  else if (!state.selectedEnd) guide.innerHTML = 'Ottimo! Ora fai clic su un <strong>secondo foro libero</strong> (diverso da A e B) per completare il ponte.';
  else guide.innerHTML = 'Ponte pronto: premi <strong>Verifica collegamento</strong> oppure clicca su un altro foro per spostare il secondo estremo.';
}

function buildFeedback(q) {
  const u1 = state.selectedStart ? HOLE_MAP[state.selectedStart].shortLabel : null;
  const u2 = state.selectedEnd ? HOLE_MAP[state.selectedEnd].shortLabel : null;
  const aLbl = HOLE_MAP[q.pointA].shortLabel;
  const bLbl = HOLE_MAP[q.pointB].shortLabel;

  if (state.lastOutcome === 'correct') {
    return {
      ok: true, icon: '✅', title: 'Collegamento indiretto riuscito!',
      bodyHTML: `Il tuo ponte <strong>${u1} → ${u2}</strong> unisce i nodi elettrici di <strong>A (${aLbl})</strong> e <strong>B (${bLbl})</strong> senza collegarli direttamente.`
    };
  }
  const fb = { ok: false, icon: '💡' };
  if (state.lastOutcome === 'direct_forbidden') {
    fb.title = 'Quasi! Hai toccato direttamente A o B';
    fb.bodyHTML = `Il ponte <strong>${u1} → ${u2}</strong> tocca direttamente un punto target. Prova invece a collegarti a un altro foro della stessa pista interna (o a un ponticello blu già unito ad A o B).`;
  } else {
    fb.title = 'Ancora isolati: riproviamo insieme';
    fb.bodyHTML = `Con il ponte <strong>${u1} → ${u2}</strong>, i punti <strong>A (${aLbl})</strong> e <strong>B (${bLbl})</strong> restano su due nodi separati. Osserva le piste illuminate a raggi X per vedere dove arriva ciascun nodo.`;
  }
  if (q.sampleSolution) {
    const [e1, e2] = q.sampleSolution;
    fb.exampleHTML = `<strong>Esempio valido (tratteggiato):</strong> collegare <strong>${HOLE_MAP[e1].shortLabel}</strong> e <strong>${HOLE_MAP[e2].shortLabel}</strong>.`;
  }
  return fb;
}
