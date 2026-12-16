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
  intros: {
    L4: {
      title: 'Livello 4 · Esperto: due fili',
      html: `<p>Da qui hai a disposizione <strong>due fili verdi</strong>. Un solo filo che unisca direttamente il nodo di A e quello di B <strong>non è consentito</strong>: devi passare da un <strong>nodo intermedio</strong>, cioè da un'altra pista libera.</p><div class="rounded-xl bg-indigo-50/70 border border-indigo-200 p-3 text-xs text-slate-700"><strong>Come fare:</strong> primo filo dal nodo di A al nodo intermedio, secondo filo dal nodo intermedio al nodo di B. Per ogni nodo ti servono fori liberi e diversi.</div><p class="text-xs text-slate-500">Per ora non ci sono altre regole: impara con calma a passare da un nodo intermedio.</p>`
    },
    L4C: {
      title: 'Novità: un punto da non toccare',
      html: `<p>Ora compare un punto <strong>C</strong> (cerchio scuro tratteggiato). <strong>C non deve finire collegato né ad A né a B.</strong></p><div class="rounded-xl bg-indigo-50/70 border border-indigo-200 p-3 text-xs text-slate-700">Alcuni nodi intermedi sono già collegati a C: se passi da lì, C si unisce al tuo percorso. Scegli un nodo intermedio <strong>pulito</strong>.</div><p class="text-xs text-slate-500">Dopo la verifica vedrai evidenziati i nodi, così capisci quale era contaminato.</p>`
    },
    L4D: {
      title: 'Ultima novità: due punti da non toccare',
      html: `<p>Adesso i punti da tenere isolati sono <strong>due: C e D</strong>. Nessuno dei due deve finire collegato ad A o a B.</p><div class="rounded-xl bg-indigo-50/70 border border-indigo-200 p-3 text-xs text-slate-700">Più nodi intermedi sono contaminati, quindi le scelte giuste sono meno: osserva bene prima di collegare.</div>`
    }
  },

  iconSVG: `<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="5" cy="17" r="2.5"></circle><circle cx="19" cy="17" r="2.5"></circle><circle cx="12" cy="7" r="2.5"></circle><path d="M7 15.5L10.5 9"></path><path d="M13.5 9L17 15.5"></path></svg>`,
  subtitleHTML: 'Collega elettricamente A e B con ponti <strong>indiretti</strong>',

  legendHTML: `
    <span class="inline-flex items-center gap-1.5 font-semibold text-slate-800"><span class="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block"></span> Punto A</span>
    <span class="text-slate-300">•</span>
    <span class="inline-flex items-center gap-1.5 font-semibold text-slate-800"><span class="w-2.5 h-2.5 rounded-full bg-violet-600 inline-block"></span> Punto B</span>
    <span class="text-slate-300">•</span>
    <span class="inline-flex items-center gap-1.5 font-semibold text-emerald-700"><span class="w-3 h-1 rounded-full bg-emerald-500 inline-block"></span> Tuo ponte</span>`,

  objectiveHTML: (q) => {
    const AB = '<span class="text-amber-600">A</span> e <span class="text-violet-600">B</span>';
    if (maxUserWires(q) > 1) {
      const f = forbiddenLetters(q);
      return `Collega ${AB} con <span class="underline decoration-emerald-500 decoration-2">due fili</span> passando da un nodo intermedio` +
        (f ? `, <span class="text-slate-700">senza toccare ${f}</span>` : '');
    }
    return `Rendi elettricamente connessi ${AB} con <span class="underline decoration-emerald-500 decoration-2">un solo</span> collegamento indiretto`;
  },

  actionsHTML: '<div id="builder-panel"></div>',

  noteHTML: (q) => {
    if (maxUserWires(q) > 1) {
      const f = forbiddenLetters(q);
      return `<div class="font-bold flex items-center gap-1.5"><span>⚠️</span> Regola del nodo intermedio</div>
        <p class="leading-relaxed text-amber-800">Nessun filo può toccare direttamente <strong>A</strong> o <strong>B</strong>, e un solo filo non può unire direttamente i loro nodi: usa un nodo <strong>intermedio</strong>.${f ? ` Inoltre <strong>${f}</strong> non deve finire collegato a niente del percorso.` : ''}</p>`;
    }
    return `<div class="font-bold flex items-center gap-1.5"><span>⚠️</span> Regola del collegamento indiretto</div>
      <p class="leading-relaxed text-amber-800">Il tuo filo verde <strong>non</strong> deve toccare direttamente né <strong>A</strong> né <strong>B</strong>: deve sfruttare le piste interne o i ponticelli blu già presenti!</p>`;
  },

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
    </div>
    <p class="text-xs text-slate-500"><strong>Livello 4:</strong> hai <strong>due fili</strong> e devi passare da un nodo intermedio. Più avanti compaiono punti (C, D) che non devono restare collegati ad A o B.</p>`,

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
    },
    4: {
      title: 'Livello 4 · Esperto', shortName: 'Esperto', wireRange: [3, 6],
      description: 'Due fili verdi e nodi intermedi, poi punti C e D da non toccare.',
      skills: ['Progettazione di un percorso a due fili tramite nodo intermedio', 'Riconoscimento dei nodi contaminati da punti da non collegare', 'Scelta del percorso pulito tra più alternative', 'Controllo di collegamenti indesiderati (cortocircuiti)']
    }
  },

  finalSkills: (totMistakes) => [
    'Analisi topologica completa di strisce a–e, f–j e binari +/−',
    'Progettazione di ponti indiretti su reti multi-nodo complesse',
    `Gestione accurata delle connessioni (${totMistakes} sviste totali su ${TOTAL_QUESTIONS} prove)`,
    'Applicazione rigorosa della continuità elettrica senza cortocircuiti diretti',
    'Percorsi a due fili tramite nodi intermedi evitando collegamenti indesiderati'
  ],

  // ---- ganci richiesti dal guscio ----
  coordLabels: (q) => [HOLE_MAP[q.pointA].shortLabel, HOLE_MAP[q.pointB].shortLabel],
  pillText: (q) => (q.wires.length === 1 ? '1 ponticello presente' : `${q.wires.length} ponticelli presenti`),
  canVerify: () => getUW().length > 0 && getUW().every((w) => w.to),
  verify: verifyUserWire,
  renderBoard: renderBreadboard,
  generateLevelQuestions: (level) => generateLevelQuestions(level),
  generateReplacement: (level, idx) => generateSingleQuestion(level, idx),
  resetQuestionUI: (st) => { st.uw = []; st.touchedForbidden = []; },
  onEscape: () => clearUserWire(),
  renderActions: renderBuilderPanel,
  feedback: buildFeedback,
  init: () => {
    document.getElementById('breadboard-svg').addEventListener('click', (e) => {
      const g = e.target.closest('[data-hole-id]');
      if (g) handleHoleClick(g.getAttribute('data-hole-id'));
    });
    document.getElementById('builder-panel').addEventListener('click', (e) => {
      if (e.target.closest('#btn-clear-wire')) clearUserWire();
    });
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

/* Difficoltà crescente dentro il livello: i fili blu aumentano gradualmente dalla prima all'ultima sfida */
function wireCountFor(level, indexInLevel) {
  const [minWires, maxWires] = APP.levelMeta[level].wireRange;
  return Math.round(minWires + ((maxWires - minWires) * indexInLevel) / (QUESTIONS_PER_LEVEL - 1));
}

/* Soluzione d'esempio sempre come elenco di fili [da, a] */
function solutionWires(q) {
  if (!q.sampleSolution) return [];
  return Array.isArray(q.sampleSolution[0]) ? q.sampleSolution : [q.sampleSolution];
}

/* Costruisce una rete di fili blu senza fili inutili sulla stessa pista */
function buildBlueWires(count) {
  const wires = [];
  const usedHoles = new Set();
  for (let wIdx = 0; wIdx < count; wIdx++) {
    const comp = computeComponents(wires);
    const candidates = shuffle(HOLES.filter((h) => !usedHoles.has(h.id)));
    let added = false;
    for (let i = 0; i < candidates.length && !added; i++) {
      for (let j = i + 1; j < candidates.length; j++) {
        const h1 = candidates[i];
        const h2 = candidates[j];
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
  return { wires, usedHoles };
}

/* Livello 4: due fili e nodo intermedio. Tappe: 0 = nessun vincolo, 1 = punto C, 2 = punti C e D */
function generateLevel4Question(indexInLevel) {
  const stage = indexInLevel < 7 ? 0 : indexInLevel < 14 ? 1 : 2;
  const introKey = indexInLevel === 0 ? 'L4' : indexInLevel === 7 ? 'L4C' : indexInLevel === 14 ? 'L4D' : undefined;
  const nW = wireCountFor(4, indexInLevel);

  for (let attempt = 0; attempt < 500; attempt++) {
    const { wires, usedHoles } = buildBlueWires(nW);
    if (wires.length < 3) continue;
    const comp = computeComponents(wires);
    const free = {};
    HOLES.forEach((h) => {
      if (usedHoles.has(h.id)) return;
      (free[comp[h.id]] = free[comp[h.id]] || []).push(h.id);
    });
    const roots = Object.keys(free);
    const wiredRoots = new Set();
    wires.forEach((w) => { wiredRoots.add(comp[w.from]); wiredRoots.add(comp[w.to]); });

    // A e B su due nodi distinti (almeno 2 fori liberi ciascuno), preferibilmente con fili blu
    const abRoots = shuffle(roots.filter((r) => free[r].length >= 2)).sort((x, y) => (wiredRoots.has(y) ? 1 : 0) - (wiredRoots.has(x) ? 1 : 0));
    if (abRoots.length < 2) continue;
    const rootA = abRoots[0];
    const rootB = abRoots[1];
    const pointA = pickRandom(free[rootA]);
    const pointB = pickRandom(free[rootB]);
    const dAB = Math.hypot(HOLE_MAP[pointA].x - HOLE_MAP[pointB].x, HOLE_MAP[pointA].y - HOLE_MAP[pointB].y);
    if (dAB < 65) continue;
    const freeA = free[rootA].filter((h) => h !== pointA);
    const freeB = free[rootB].filter((h) => h !== pointB);

    // Nodi intermedi possibili: almeno 2 fori liberi (+1 se devono contenere un punto vietato)
    const others = roots.filter((r) => r !== rootA && r !== rootB);
    const contaminable = shuffle(others.filter((r) => free[r].length >= 3));
    const forbiddenRoots = contaminable.slice(0, stage);
    if (forbiddenRoots.length < stage) continue;
    const forbidden = forbiddenRoots.map((r) => pickRandom(free[r]));
    const cleanRoots = others.filter((r) => !forbiddenRoots.includes(r) && free[r].length >= 2);
    if (cleanRoots.length < 1) continue;

    const rootX = pickRandom(cleanRoots);
    const xs = shuffle(free[rootX]);
    const q = {
      pointA, pointB, wires, forbidden, maxUserWires: 2, introKey,
      sampleSolution: [[pickRandom(freeA), xs[0]], [xs[1], pickRandom(freeB)]],
      totalSolutions: cleanRoots.length
    };
    return q;
  }

  // Fallback deterministico (rete vuota): nodo intermedio = riga 5 a sinistra
  const q = {
    pointA: '2b', pointB: '9h', wires: [],
    forbidden: ['7d', '4g'].slice(0, stage), maxUserWires: 2, introKey,
    sampleSolution: [['2e', '5a'], ['5e', '9j']],
    totalSolutions: 1
  };
  return q;
}

function generateSingleQuestion(level, indexInLevel) {
  if (level === 4) return generateLevel4Question(indexInLevel);
  const [minWires] = APP.levelMeta[level].wireRange;
  const targetWireCount = wireCountFor(level, indexInLevel);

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

    const q = { pointA, pointB, wires, maxUserWires: 1 };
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
  fallback.maxUserWires = 1;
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
    const sig = `${q.pointA}-${q.pointB}-${q.wires.map((w) => w.from + w.to).sort().join(',')}-${(q.forbidden || []).join('.')}`;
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
  const userEndpoints = new Set();
  getUW().forEach((w) => { userEndpoints.add(w.from); if (w.to) userEndpoints.add(w.to); });
  HOLES.forEach((h) => {
    const isA = h.id === q.pointA;
    const isB = h.id === q.pointB;
    const isUserEnd = userEndpoints.has(h.id);
    const isBlueOcc = occupiedBlue.has(h.id);
    const isClickable = !state.answered && !isBlueOcc && !isA && !isB;

    parts.push(`
      <g class="${isClickable ? 'bb-hole-group' : ''}" data-hole-id="${h.id}">
        <!-- Area cliccabile ampia per touch -->
        <circle cx="${h.x}" cy="${h.y}" r="13" fill="transparent"/>
        <!-- Alone hover -->
        <circle class="bb-hole-hover" cx="${h.x}" cy="${h.y}" r="10.5" fill="rgba(16, 185, 129, 0.22)" opacity="0"/>
        ${CircuitBoard.holeGlyph(h.x, h.y)}
        ${isUserEnd ? `<circle cx="${h.x}" cy="${h.y}" r="9" fill="none" stroke="#10b981" stroke-width="2.5"/>` : ''}
      </g>
    `);
  });

  // Ponticelli blu preesistenti
  q.wires.forEach((w) => {
    parts.push(renderWireSVG(w.from, w.to, '#2563eb', '#1d4ed8', 'wireShadow', false));
  });

  // Se in caso di svista viene mostrato l'esempio suggerito, disegniamolo tratteggiato
  if (state.answered && state.lastOutcome !== 'correct' && appSettings.showExample && q.sampleSolution) {
    solutionWires(q).forEach(([exFrom, exTo]) => {
      parts.push(renderWireSVG(exFrom, exTo, '#6366f1', '#4338ca', 'wireShadow', true));
    });
  }

  // Fili verdi dell'utente
  getUW().forEach((w) => {
    if (w.from && w.to) {
      const strokeMain = !state.answered ? '#10b981' : state.lastOutcome === 'correct' ? '#059669' : '#6366f1';
      const strokeDark = !state.answered ? '#047857' : state.lastOutcome === 'correct' ? '#065f46' : '#4338ca';
      parts.push(renderWireSVG(w.from, w.to, strokeMain, strokeDark, 'userWireShadow', false));
    } else if (w.from) {
      const hStart = HOLE_MAP[w.from];
      parts.push(`
        <g pointer-events="none">
          <circle cx="${hStart.x}" cy="${hStart.y}" r="8.5" fill="#10b981" stroke="#ffffff" stroke-width="2"/>
          <circle cx="${hStart.x}" cy="${hStart.y}" r="12" fill="none" stroke="#10b981" stroke-width="1.8" stroke-dasharray="3 2"/>
        </g>
      `);
    }
  });

  // Badge target A e B sempre ben visibili sopra i fori
  parts.push(renderTargetBadge(q.pointA, 'A', '#f59e0b', '#b45309'));
  parts.push(renderTargetBadge(q.pointB, 'B', '#7c3aed', '#5b21b6'));
  (q.forbidden || []).forEach((f, i) => parts.push(renderForbiddenBadge(f, FORBIDDEN_LETTERS[i])));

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

function renderForbiddenBadge(holeId, letter) {
  const h = HOLE_MAP[holeId];
  if (!h) return '';
  return `
    <g pointer-events="none">
      <circle cx="${h.x}" cy="${h.y}" r="14.5" fill="none" stroke="#475569" stroke-width="2" stroke-dasharray="4 3"/>
      <circle cx="${h.x}" cy="${h.y}" r="11.5" fill="#334155" stroke="#ffffff" stroke-width="2"/>
      <text x="${h.x}" y="${h.y + 4}" text-anchor="middle" font-size="12" font-weight="800" fill="#ffffff" font-family="Inter, sans-serif">${letter}</text>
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
  const activeWires = [...q.wires, ...getUW().filter((w) => w.to)];
  const comp = computeComponents(activeWires);
  const rootA = comp[q.pointA];
  const rootB = comp[q.pointB];
  const connected = rootA === rootB;

  const groupsA = new Set();
  const groupsB = new Set();
  const groupsF = new Set();
  (q.forbidden || []).forEach((f) => {
    HOLES.forEach((h) => { if (comp[h.id] === comp[f]) groupsF.add(h.group); });
  });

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
  groupsF.forEach((g) => drawGroupHighlight(g, '#475569'));

  out.push('</g>');
  return out.join('');
}

/* =========================================================================
 * 8. AGGIORNAMENTO INTERFACCIA (SIDEBAR, CONTROLLI, FEEDBACK)
 * ========================================================================= */

const FORBIDDEN_LETTERS = ['C', 'D'];
const getUW = () => state.uw || (state.uw = []);
const maxUserWires = (q) => (q && q.maxUserWires) || 1;
const forbiddenLetters = (q) => {
  const n = (q && q.forbidden ? q.forbidden.length : 0);
  if (n === 0) return '';
  return FORBIDDEN_LETTERS.slice(0, n).join(' e ');
};

/* =========================================================================
 * INTERAZIONE: COSTRUZIONE DEI FILI VERDI E VERIFICA
 * ========================================================================= */
function handleHoleClick(holeId) {
  if (state.answered) return;
  const q = currentQuestion();
  if (!q || !HOLE_MAP[holeId]) return;
  if (getOccupiedSet(q.wires).has(holeId)) return; // foro già occupato da un filo blu

  const uw = getUW();
  const max = maxUserWires(q);
  playTone('click');

  if (max === 1) {
    // Un solo filo: primo clic = estremo 1, secondo = estremo 2, clic successivi spostano l'estremo 2
    if (!uw.length) uw.push({ from: holeId, to: null });
    else if (uw[0].from === holeId) uw.length = 0;
    else if (!uw[0].to) uw[0].to = holeId;
    else uw[0].to = holeId === uw[0].to ? null : holeId;
  } else {
    const idx = uw.findIndex((w) => w.from === holeId || w.to === holeId);
    const last = uw[uw.length - 1];
    if (idx >= 0) uw.splice(idx, 1); // clic su un estremo: toglie quel filo
    else if (last && !last.to) last.to = holeId;
    else if (uw.length < max) uw.push({ from: holeId, to: null });
  }
  refreshAllUI();
}

function clearUserWire() {
  if (state.answered) return;
  state.uw = [];
  playTone('click');
  refreshAllUI();
}

/* Verifica:
 * - nessun estremo su A o B
 * - con due fili: nessun filo unisce direttamente il nodo di A e quello di B
 * - A e B devono risultare connessi
 * - nessun punto vietato (C, D) deve finire collegato ad A o B */
function verifyUserWire() {
  const uw = getUW();
  if (state.answered || !uw.length || !uw.every((w) => w.to)) return;
  const q = currentQuestion();
  if (!q) return;

  const base = computeComponents(q.wires);
  const rootA = base[q.pointA];
  const rootB = base[q.pointB];
  const all = [...q.wires, ...uw];

  const touchesDirect = uw.some((w) => [w.from, w.to].some((h) => h === q.pointA || h === q.pointB));
  const directNode = maxUserWires(q) > 1 && uw.some((w) => {
    const a = base[w.from];
    const b = base[w.to];
    return (a === rootA && b === rootB) || (a === rootB && b === rootA);
  });
  const connected = areConnected(q.pointA, q.pointB, all);
  const touched = (q.forbidden || []).filter((f) => areConnected(f, q.pointA, all) || areConnected(f, q.pointB, all));
  state.touchedForbidden = touched;

  let outcome = 'correct';
  if (touchesDirect) outcome = 'direct_forbidden';
  else if (directNode) outcome = 'direct_node';
  else if (!connected) outcome = 'still_isolated';
  else if (touched.length) outcome = 'forbidden_touched';
  submitResult(outcome === 'correct', outcome);
}

/* Pannello di costruzione nella colonna destra */
function renderBuilderPanel() {
  const panel = document.getElementById('builder-panel');
  const q = currentQuestion();
  if (!panel || !q) return;
  const uw = getUW();
  const max = maxUserWires(q);

  const slot = (val, emptyText, active) => val
    ? `<div class="rounded-lg border border-emerald-400 bg-emerald-50/70 px-2 py-1.5 text-center"><div class="font-mono-code text-sm font-extrabold text-emerald-800">${HOLE_MAP[val].shortLabel}</div></div>`
    : `<div class="rounded-lg border border-dashed ${active ? 'border-emerald-400' : 'border-slate-300'} bg-white px-2 py-1.5 text-center"><div class="font-mono-code text-xs font-bold text-slate-400">${emptyText}</div></div>`;

  let rows = '';
  for (let i = 0; i < max; i++) {
    const w = uw[i] || { from: null, to: null };
    const isActive = i === uw.length - 1 && w.from && !w.to;
    rows += `
      <div class="space-y-1">
        ${max > 1 ? `<div class="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Filo ${i + 1}</div>` : ''}
        <div class="grid grid-cols-2 gap-2">
          ${slot(w.from, uw.length === i ? 'Clicca foro' : 'In attesa', false)}
          ${slot(w.to, w.from ? 'Clicca 2° foro' : 'In attesa', isActive)}
        </div>
      </div>`;
  }

  const f = forbiddenLetters(q);
  const forbiddenLine = f
    ? `<div class="flex items-center gap-2 rounded-lg bg-slate-100 border border-slate-300 px-2.5 py-1.5 text-[11px] text-slate-700"><span class="w-4 h-4 rounded-full bg-slate-700 text-white text-[10px] font-bold flex items-center justify-center">${q.forbidden.length > 1 ? '2' : '1'}</span><span>Da non collegare: <strong>${q.forbidden.map((h, i) => FORBIDDEN_LETTERS[i] + ' (' + HOLE_MAP[h].shortLabel + ')').join(', ')}</strong></span></div>`
    : '';

  let guide;
  const complete = uw.length > 0 && uw.every((w) => w.to);
  if (state.answered) guide = 'Osserva la breadboard per analizzare il percorso elettrico.';
  else if (max === 1 && !uw.length) guide = '1. Fai clic su un primo foro libero della breadboard.<br>2. Fai clic su un secondo foro per tendere il ponte.';
  else if (max === 1 && !uw[0].to) guide = 'Ottimo! Ora fai clic su un <strong>secondo foro libero</strong> (diverso da A e B) per completare il ponte.';
  else if (max === 1) guide = 'Ponte pronto: premi <strong>Verifica collegamento</strong> oppure clicca su un altro foro per spostare il secondo estremo.';
  else if (!uw.length) guide = 'Clicca due fori per il <strong>primo filo</strong> (dal nodo di A al nodo intermedio).';
  else if (complete && uw.length < max) guide = 'Ora il <strong>secondo filo</strong>: dal nodo intermedio al nodo di B. Cliccando su un estremo lo togli.';
  else if (!complete) guide = 'Completa il filo cliccando un secondo foro libero.';
  else guide = 'Fili pronti: premi <strong>Verifica collegamento</strong>. Clicca su un estremo per togliere un filo.';

  panel.innerHTML = `
    <div class="rounded-xl bg-slate-50 border border-slate-200 p-2.5 space-y-2">
      <div class="flex items-center justify-between text-xs font-semibold text-slate-700">
        <span>${max > 1 ? 'I tuoi collegamenti (2 fili)' : 'Il tuo collegamento (1 filo)'}</span>
        <button id="btn-clear-wire" type="button" class="text-xs font-semibold text-slate-500 hover:text-indigo-600 underline disabled:opacity-40 disabled:no-underline" ${state.answered || !uw.length ? 'disabled' : ''}>Annulla</button>
      </div>
      ${rows}
      ${forbiddenLine}
      <p class="text-[11px] text-slate-500 leading-snug">${guide}</p>
    </div>`;
}

function buildFeedback(q) {
  const uw = getUW().filter((w) => w.to);
  const lab = (id) => HOLE_MAP[id].shortLabel;
  const mine = uw.map((w) => `<strong>${lab(w.from)} → ${lab(w.to)}</strong>`).join(' e ');
  const aLbl = lab(q.pointA);
  const bLbl = lab(q.pointB);

  if (state.lastOutcome === 'correct') {
    return {
      ok: true, icon: '✅',
      title: maxUserWires(q) > 1 ? 'Percorso a due fili riuscito!' : 'Collegamento indiretto riuscito!',
      bodyHTML: maxUserWires(q) > 1
        ? `I tuoi fili ${mine} uniscono <strong>A (${aLbl})</strong> e <strong>B (${bLbl})</strong> passando da un nodo intermedio${q.forbidden && q.forbidden.length ? `, senza toccare ${forbiddenLetters(q)}` : ''}.`
        : `Il tuo ponte ${mine} unisce i nodi elettrici di <strong>A (${aLbl})</strong> e <strong>B (${bLbl})</strong> senza collegarli direttamente.`
    };
  }

  const fb = { ok: false, icon: '💡' };
  if (state.lastOutcome === 'direct_forbidden') {
    fb.title = 'Quasi! Hai toccato direttamente A o B';
    fb.bodyHTML = `Il collegamento ${mine} tocca direttamente un punto target. Prova invece a collegarti a un altro foro della stessa pista interna (o a un ponticello blu già unito ad A o B).`;
  } else if (state.lastOutcome === 'direct_node') {
    fb.title = 'Serve un nodo intermedio';
    fb.bodyHTML = `Un filo da solo non può unire direttamente il nodo di <strong>A</strong> e quello di <strong>B</strong>. In questo livello devi andare dal nodo di A a un nodo intermedio e poi da lì al nodo di B.`;
  } else if (state.lastOutcome === 'forbidden_touched') {
    const t = (state.touchedForbidden || []).map((h) => FORBIDDEN_LETTERS[q.forbidden.indexOf(h)] + ' (' + lab(h) + ')').join(' e ');
    fb.title = 'Attenzione: hai collegato un punto da evitare';
    fb.bodyHTML = `Con ${mine}, il punto <strong>${t}</strong> è finito unito al tuo percorso. Il nodo intermedio che hai scelto era già collegato a ${t}: guarda il nodo scuro evidenziato e scegline un altro.`;
  } else {
    fb.title = 'Ancora isolati: riproviamo insieme';
    fb.bodyHTML = `Con ${mine}, i punti <strong>A (${aLbl})</strong> e <strong>B (${bLbl})</strong> restano su due nodi separati. Osserva le piste illuminate a raggi X per vedere dove arriva ciascun nodo.`;
  }
  const sol = solutionWires(q);
  if (sol.length) {
    fb.exampleHTML = `<strong>Esempio valido (tratteggiato):</strong> collegare ${sol.map(([a, b]) => `<strong>${lab(a)}</strong> e <strong>${lab(b)}</strong>`).join(', poi ')}.`;
  }
  return fb;
}
