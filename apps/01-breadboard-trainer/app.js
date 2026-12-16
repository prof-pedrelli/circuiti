/* Breadboard Trainer — motore dell'app (3 risposte: stesso nodo / tramite resistenza / isolati).
 * Il guscio comune (barra laterale, livelli, impostazioni, attestato) è in shared/js/suite-shell.js */

const SVG_NS = 'http://www.w3.org/2000/svg';

const LEVELS = [
  {
    id: 1,
    name: 'Livello 1',
    shortName: 'Livello 1',
    desc: '1–2 fili blu · 1 resistenza',
    minWires: 1,
    maxWires: 2,
    minResistors: 1,
    maxResistors: 1,
    maxMistakes: 3,
    totalQuestions: 20,
  },
  {
    id: 2,
    name: 'Livello 2',
    shortName: 'Livello 2',
    desc: '2–4 fili blu · 1–2 resistenze',
    minWires: 2,
    maxWires: 4,
    minResistors: 1,
    maxResistors: 2,
    maxMistakes: 3,
    totalQuestions: 20,
  },
  {
    id: 3,
    name: 'Livello 3',
    shortName: 'Livello 3',
    desc: '4–5 fili blu · 2–3 resistenze',
    minWires: 4,
    maxWires: 5,
    minResistors: 2,
    maxResistors: 3,
    maxMistakes: 3,
    totalQuestions: 20,
  },
];

// Codici colore realistici (4 bande) per le resistenze sulla breadboard
const RESISTOR_SPECS = [
  { label: '1 kΩ', bands: ['#7c2d12', '#111827', '#dc2626', '#d97706'] },
  { label: '220 Ω', bands: ['#dc2626', '#dc2626', '#7c2d12', '#d97706'] },
  { label: '4.7 kΩ', bands: ['#eab308', '#7e22ce', '#dc2626', '#d97706'] },
  { label: '10 kΩ', bands: ['#7c2d12', '#111827', '#ea580c', '#d97706'] },
];

// Geometria della breadboard (10 righe)
const NUM_ROWS = 10;
const ROW_START_Y = 76;
const ROW_STEP_Y = 37;

const LEFT_RAIL_X = { '+': CircuitBoard.COL_X['L+'], '-': CircuitBoard.COL_X['L-'] };
const RIGHT_RAIL_X = { '+': CircuitBoard.COL_X['R+'], '-': CircuitBoard.COL_X['R-'] };
const LEFT_COLS = ['a', 'b', 'c', 'd', 'e'];
const RIGHT_COLS = ['f', 'g', 'h', 'i', 'j'];
const COL_X = CircuitBoard.COL_X;

// =========================================================================
// 2. STRUTTURA DATI DEI FORI E DELLE STRISCE INTERNE
// =========================================================================
const ALL_HOLES = [];
const HOLE_MAP = new Map();
const STRIP_TO_HOLES = new Map();

function registerHole(hole) {
  ALL_HOLES.push(hole);
  HOLE_MAP.set(hole.id, hole);
  if (!STRIP_TO_HOLES.has(hole.stripId)) {
    STRIP_TO_HOLES.set(hole.stripId, []);
  }
  STRIP_TO_HOLES.get(hole.stripId).push(hole);
}

// Costruzione fori (10 righe × 14 colonne = 140 fori)
for (let row = 1; row <= NUM_ROWS; row++) {
  const y = ROW_START_Y + (row - 1) * ROW_STEP_Y;

  // Binari sinistri (+ e −)
  registerHole({
    id: `RL_P_${row}`,
    type: 'rail',
    railSide: 'L',
    polarity: '+',
    row,
    x: LEFT_RAIL_X['+'],
    y,
    stripId: 'RAIL_L_P',
    label: `SX + (riga ${row})`,
    shortLabel: `SX+${row}`,
    stripDesc: 'il binario verticale sinistro (+)',
  });
  registerHole({
    id: `RL_M_${row}`,
    type: 'rail',
    railSide: 'L',
    polarity: '-',
    row,
    x: LEFT_RAIL_X['-'],
    y,
    stripId: 'RAIL_L_M',
    label: `SX − (riga ${row})`,
    shortLabel: `SX−${row}`,
    stripDesc: 'il binario verticale sinistro (−)',
  });

  // Terminali centrali sinistra (a–e)
  for (const col of LEFT_COLS) {
    registerHole({
      id: `T_${row}_${col}`,
      type: 'terminal',
      side: 'L',
      row,
      col,
      x: COL_X[col],
      y,
      stripId: `ROW_${row}_L`,
      label: `${row}${col}`,
      shortLabel: `${row}${col}`,
      stripDesc: `la striscia ${row}a–${row}e`,
    });
  }

  // Terminali centrali destra (f–j)
  for (const col of RIGHT_COLS) {
    registerHole({
      id: `T_${row}_${col}`,
      type: 'terminal',
      side: 'R',
      row,
      col,
      x: COL_X[col],
      y,
      stripId: `ROW_${row}_R`,
      label: `${row}${col}`,
      shortLabel: `${row}${col}`,
      stripDesc: `la striscia ${row}f–${row}j`,
    });
  }

  // Binari destri (+ e −)
  registerHole({
    id: `RR_P_${row}`,
    type: 'rail',
    railSide: 'R',
    polarity: '+',
    row,
    x: RIGHT_RAIL_X['+'],
    y,
    stripId: 'RAIL_R_P',
    label: `DX + (riga ${row})`,
    shortLabel: `DX+${row}`,
    stripDesc: 'il binario verticale destro (+)',
  });
  registerHole({
    id: `RR_M_${row}`,
    type: 'rail',
    railSide: 'R',
    polarity: '-',
    row,
    x: RIGHT_RAIL_X['-'],
    y,
    stripId: 'RAIL_R_M',
    label: `DX − (riga ${row})`,
    shortLabel: `DX−${row}`,
    stripDesc: 'il binario verticale destro (−)',
  });
}

const ALL_STRIPS = Array.from(STRIP_TO_HOLES.keys());

function getStripDisplayName(stripId) {
  if (stripId === 'RAIL_L_P') return 'binario SX (+)';
  if (stripId === 'RAIL_L_M') return 'binario SX (−)';
  if (stripId === 'RAIL_R_P') return 'binario DX (+)';
  if (stripId === 'RAIL_R_M') return 'binario DX (−)';
  const match = /^ROW_(\d+)_(L|R)$/.exec(stripId);
  if (match) {
    const r = match[1];
    return match[2] === 'L' ? `striscia ${r}a–${r}e` : `striscia ${r}f–${r}j`;
  }
  return stripId;
}

// =========================================================================
// 3. MOTORE DI ANALISI ELETTRICA (NODI DIRETTI + PERCORSI RESISTIVI)
// =========================================================================
function buildWireGraph(wires) {
  const adj = new Map();
  for (const stripId of ALL_STRIPS) {
    adj.set(stripId, []);
  }
  wires.forEach((wire, idx) => {
    const s1 = wire.from.stripId;
    const s2 = wire.to.stripId;
    adj.get(s1).push({ toStrip: s2, kind: 'wire', component: wire, idx });
    adj.get(s2).push({ toStrip: s1, kind: 'wire', component: wire, idx });
  });
  return adj;
}

function buildFullGraph(wires, resistors) {
  const adj = buildWireGraph(wires);
  resistors.forEach((resistor, idx) => {
    const s1 = resistor.from.stripId;
    const s2 = resistor.to.stripId;
    adj.get(s1).push({ toStrip: s2, kind: 'resistor', component: resistor, idx });
    adj.get(s2).push({ toStrip: s1, kind: 'resistor', component: resistor, idx });
  });
  return adj;
}

function getConnectedComponent(adj, startStrip) {
  const visited = new Set([startStrip]);
  const queue = [startStrip];
  while (queue.length > 0) {
    const curr = queue.shift();
    for (const edge of adj.get(curr)) {
      if (!visited.has(edge.toStrip)) {
        visited.add(edge.toStrip);
        queue.push(edge.toStrip);
      }
    }
  }
  return visited;
}

function findShortestPathInGraph(adj, startStrip, goalStrip) {
  if (startStrip === goalStrip) {
    return { found: true, strips: [startStrip], edges: [] };
  }
  const visited = new Set([startStrip]);
  const parent = new Map();
  const queue = [startStrip];

  while (queue.length > 0) {
    const curr = queue.shift();
    if (curr === goalStrip) {
      const strips = [];
      const edges = [];
      let walker = goalStrip;
      while (walker !== startStrip) {
        strips.unshift(walker);
        const step = parent.get(walker);
        edges.unshift(step.edge);
        walker = step.prevStrip;
      }
      strips.unshift(startStrip);
      return { found: true, strips, edges };
    }

    for (const edge of adj.get(curr)) {
      if (!visited.has(edge.toStrip)) {
        visited.add(edge.toStrip);
        parent.set(edge.toStrip, { prevStrip: curr, edge });
        queue.push(edge.toStrip);
      }
    }
  }
  return { found: false };
}

/**
 * Determina con rigore fisico lo stato tra holeA e holeB:
 * 1) 'same_node': percorso composto solo da piste interne e fili blu
 * 2) 'via_resistor': nessun percorso diretto, ma percorso chiuso via >= 1 resistenza
 * 3) 'isolated': circuito aperto, nessun percorso conduttivo
 */
function analyzeConnection(wireAdj, fullAdj, holeA, holeB) {
  const startStrip = holeA.stripId;
  const goalStrip = holeB.stripId;

  const directPath = findShortestPathInGraph(wireAdj, startStrip, goalStrip);
  if (directPath.found) {
    return {
      status: 'same_node',
      strips: directPath.strips,
      edges: directPath.edges,
      wires: directPath.edges.filter((e) => e.kind === 'wire').map((e) => e.component),
      resistors: [],
    };
  }

  const resistivePath = findShortestPathInGraph(fullAdj, startStrip, goalStrip);
  if (resistivePath.found) {
    return {
      status: 'via_resistor',
      strips: resistivePath.strips,
      edges: resistivePath.edges,
      wires: resistivePath.edges.filter((e) => e.kind === 'wire').map((e) => e.component),
      resistors: resistivePath.edges.filter((e) => e.kind === 'resistor').map((e) => e.component),
    };
  }

  return {
    status: 'isolated',
    compA: getConnectedComponent(fullAdj, startStrip),
    compB: getConnectedComponent(fullAdj, goalStrip),
    wires: [],
    resistors: [],
  };
}

// =========================================================================
// 4. GENERATORE DI DOMANDE DIDATTICHE E BILANCIATE (3 STATI)
// =========================================================================
function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle(arr) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function generateLevelQuestions(levelConfig) {
  const base = Math.floor(levelConfig.totalQuestions / 3);
  const rem = levelConfig.totalQuestions % 3;
  const categories = shuffle(['same_node', 'via_resistor', 'isolated']);
  const outcomes = shuffle(
    categories.flatMap((cat, idx) =>
      Array(base + (idx < rem ? 1 : 0)).fill(cat)
    )
  );

  return outcomes.map((wantStatus) =>
    generateSingleQuestion(levelConfig, wantStatus)
  );
}

function pickUnusedHoleFromStrip(stripId, usedHoleIds) {
  const candidates = STRIP_TO_HOLES.get(stripId).filter(
    (h) => !usedHoleIds.has(h.id)
  );
  return candidates.length > 0 ? pickRandom(candidates) : null;
}

function isWireVisuallyClean(h1, h2, existingWires) {
  const dist = Math.hypot(h2.x - h1.x, h2.y - h1.y);
  if (dist < 36 || dist > 380) return false;
  for (const w of existingWires) {
    const d1 =
      Math.hypot(w.from.x - h1.x, w.from.y - h1.y) +
      Math.hypot(w.to.x - h2.x, w.to.y - h2.y);
    const d2 =
      Math.hypot(w.from.x - h2.x, w.from.y - h2.y) +
      Math.hypot(w.to.x - h1.x, w.to.y - h1.y);
    if (Math.min(d1, d2) < 42) return false;
  }
  return true;
}

function isResistorVisuallyClean(h1, h2, wires, resistors) {
  const dist = Math.hypot(h2.x - h1.x, h2.y - h1.y);
  if (dist < 52 || dist > 175) return false;

  const mx = (h1.x + h2.x) / 2;
  const my = (h1.y + h2.y) / 2;

  for (const r of resistors) {
    const rmx = (r.from.x + r.to.x) / 2;
    const rmy = (r.from.y + r.to.y) / 2;
    if (Math.hypot(mx - rmx, my - rmy) < 36) return false;
  }

  for (const w of wires) {
    const d1 =
      Math.hypot(w.from.x - h1.x, w.from.y - h1.y) +
      Math.hypot(w.to.x - h2.x, w.to.y - h2.y);
    const d2 =
      Math.hypot(w.from.x - h2.x, w.from.y - h2.y) +
      Math.hypot(w.to.x - h1.x, w.to.y - h1.y);
    if (Math.min(d1, d2) < 42) return false;
  }
  return true;
}

function getDidacticNeighborStrips(stripId) {
  const res = [];
  if (stripId === 'RAIL_L_P') return ['RAIL_L_M', 'RAIL_R_P', 'ROW_3_L', 'ROW_7_L'];
  if (stripId === 'RAIL_L_M') return ['RAIL_L_P', 'RAIL_R_M', 'ROW_4_L', 'ROW_8_L'];
  if (stripId === 'RAIL_R_P') return ['RAIL_R_M', 'RAIL_L_P', 'ROW_3_R', 'ROW_7_R'];
  if (stripId === 'RAIL_R_M') return ['RAIL_R_P', 'RAIL_L_M', 'ROW_4_R', 'ROW_8_R'];

  const match = /^ROW_(\d+)_(L|R)$/.exec(stripId);
  if (match) {
    const r = Number(match[1]);
    const side = match[2];
    const opposite = side === 'L' ? 'R' : 'L';
    res.push(`ROW_${r}_${opposite}`);
    if (r > 1) res.push(`ROW_${r - 1}_${side}`);
    if (r < NUM_ROWS) res.push(`ROW_${r + 1}_${side}`);
  }
  return res;
}

function generateSingleQuestion(levelConfig, wantStatus) {
  const numWires = randInt(levelConfig.minWires, levelConfig.maxWires);
  const numResistors = randInt(levelConfig.minResistors, levelConfig.maxResistors);

  for (let attempt = 0; attempt < 110; attempt++) {
    const wires = [];
    const resistors = [];
    const usedHoleIds = new Set();

    // 1. Catena principale di fili blu
    const chainLen = Math.min(numWires, randInt(1, Math.min(numWires, 3)));
    let currentStrip = pickRandom(ALL_STRIPS);
    const visitedInChain = new Set([currentStrip]);

    for (let i = 0; i < chainLen; i++) {
      const otherStrips = ALL_STRIPS.filter((s) => !visitedInChain.has(s));
      if (otherStrips.length === 0) break;
      const nextStrip = pickRandom(otherStrips);
      const h1 = pickUnusedHoleFromStrip(currentStrip, usedHoleIds);
      const h2 = pickUnusedHoleFromStrip(nextStrip, usedHoleIds);
      if (h1 && h2 && isWireVisuallyClean(h1, h2, wires)) {
        wires.push({ from: h1, to: h2 });
        usedHoleIds.add(h1.id);
        usedHoleIds.add(h2.id);
        visitedInChain.add(nextStrip);
        currentStrip = nextStrip;
      }
    }

    // 2. Fili blu rimanenti
    let safety = 0;
    while (wires.length < numWires && safety < 65) {
      safety++;
      const s1 = pickRandom(ALL_STRIPS);
      const s2 = pickRandom(ALL_STRIPS);
      if (s1 === s2) continue;
      const h1 = pickUnusedHoleFromStrip(s1, usedHoleIds);
      const h2 = pickUnusedHoleFromStrip(s2, usedHoleIds);
      if (!h1 || !h2) continue;
      if (!isWireVisuallyClean(h1, h2, wires)) continue;

      const tempWireAdj = buildWireGraph(wires);
      if (getConnectedComponent(tempWireAdj, s1).has(s2)) continue;

      wires.push({ from: h1, to: h2 });
      usedHoleIds.add(h1.id);
      usedHoleIds.add(h2.id);
    }

    if (wires.length < levelConfig.minWires) continue;

    const wireAdj = buildWireGraph(wires);

    // 3. Posizionamento resistenze tra nodi distinti
    const stripsWithWires = Array.from(
      new Set(wires.flatMap((w) => [w.from.stripId, w.to.stripId]))
    );

    let resSafety = 0;
    while (resistors.length < numResistors && resSafety < 90) {
      resSafety++;
      const attachToWired =
        stripsWithWires.length > 0 && (resistors.length === 0 || Math.random() < 0.7);
      const s1 = attachToWired ? pickRandom(stripsWithWires) : pickRandom(ALL_STRIPS);
      const comp1 = getConnectedComponent(wireAdj, s1);

      const h1 = pickUnusedHoleFromStrip(s1, usedHoleIds);
      if (!h1) continue;

      const candidateHoles = ALL_HOLES.filter(
        (h2) =>
          !usedHoleIds.has(h2.id) &&
          !comp1.has(h2.stripId) &&
          isResistorVisuallyClean(h1, h2, wires, resistors)
      );
      if (candidateHoles.length === 0) continue;

      const h2 = pickRandom(candidateHoles);
      const spec = pickRandom(RESISTOR_SPECS);
      resistors.push({
        from: h1,
        to: h2,
        spec,
        id: `R${resistors.length + 1}`,
      });
      usedHoleIds.add(h1.id);
      usedHoleIds.add(h2.id);
    }

    if (resistors.length < levelConfig.minResistors) continue;

    const fullAdj = buildFullGraph(wires, resistors);

    // 4. Selezione punti target A e B
    if (wantStatus === 'same_node') {
      const resistorStrips = new Set(
        resistors.flatMap((r) => [r.from.stripId, r.to.stripId])
      );
      const stripPairs = [];
      for (const sA of ALL_STRIPS) {
        const comp = getConnectedComponent(wireAdj, sA);
        for (const sB of comp) {
          if (sA === sB && levelConfig.id > 1 && wires.length > 0) continue;
          let weight = sA !== sB ? 4 : 1;
          if (resistorStrips.has(sA) || resistorStrips.has(sB)) weight += 2;
          for (let w = 0; w < weight; w++) {
            stripPairs.push([sA, sB]);
          }
        }
      }

      if (stripPairs.length === 0) continue;
      const [stripA, stripB] = pickRandom(stripPairs);
      const holeA = pickUnusedHoleFromStrip(stripA, usedHoleIds);
      if (!holeA) continue;
      usedHoleIds.add(holeA.id);
      const holeB = pickUnusedHoleFromStrip(stripB, usedHoleIds);
      if (!holeB || holeA.id === holeB.id) continue;

      const analysis = analyzeConnection(wireAdj, fullAdj, holeA, holeB);
      if (analysis.status !== 'same_node') continue;

      return {
        wires,
        resistors,
        holeA,
        holeB,
        status: 'same_node',
        analysis,
        explanation: buildPositiveExplanation(holeA, holeB, analysis),
      };
    } else if (wantStatus === 'via_resistor') {
      const stripPairs = [];
      for (const sA of ALL_STRIPS) {
        const wireCompA = getConnectedComponent(wireAdj, sA);
        const fullCompA = getConnectedComponent(fullAdj, sA);
        for (const sB of fullCompA) {
          if (!wireCompA.has(sB)) {
            const weight = wireCompA.size > 1 ? 3 : 1;
            for (let w = 0; w < weight; w++) {
              stripPairs.push([sA, sB]);
            }
          }
        }
      }

      if (stripPairs.length === 0) continue;
      const [stripA, stripB] = pickRandom(stripPairs);
      const holeA = pickUnusedHoleFromStrip(stripA, usedHoleIds);
      if (!holeA) continue;
      usedHoleIds.add(holeA.id);
      const holeB = pickUnusedHoleFromStrip(stripB, usedHoleIds);
      if (!holeB || holeA.id === holeB.id) continue;

      const analysis = analyzeConnection(wireAdj, fullAdj, holeA, holeB);
      if (analysis.status !== 'via_resistor') continue;

      return {
        wires,
        resistors,
        holeA,
        holeB,
        status: 'via_resistor',
        analysis,
        explanation: buildPositiveExplanation(holeA, holeB, analysis),
      };
    } else {
      const nearMissPairs = [];
      for (const sA of ALL_STRIPS) {
        const fullCompA = getConnectedComponent(fullAdj, sA);
        for (const sInA of fullCompA) {
          const neighbors = getDidacticNeighborStrips(sInA);
          for (const sB of neighbors) {
            if (!fullCompA.has(sB)) {
              nearMissPairs.push([sA, sB]);
            }
          }
        }
      }

      let chosenPair = null;
      if (nearMissPairs.length > 0 && Math.random() < 0.85) {
        chosenPair = pickRandom(nearMissPairs);
      } else {
        const sA = pickRandom(ALL_STRIPS);
        const fullCompA = getConnectedComponent(fullAdj, sA);
        const disconnected = ALL_STRIPS.filter((s) => !fullCompA.has(s));
        if (disconnected.length > 0) {
          chosenPair = [sA, pickRandom(disconnected)];
        }
      }

      if (!chosenPair) continue;
      const [stripA, stripB] = chosenPair;
      const holeA = pickUnusedHoleFromStrip(stripA, usedHoleIds);
      if (!holeA) continue;
      usedHoleIds.add(holeA.id);
      const holeB = pickUnusedHoleFromStrip(stripB, usedHoleIds);
      if (!holeB || holeA.id === holeB.id) continue;

      const analysis = analyzeConnection(wireAdj, fullAdj, holeA, holeB);
      if (analysis.status !== 'isolated') continue;

      return {
        wires,
        resistors,
        holeA,
        holeB,
        status: 'isolated',
        analysis,
        explanation: buildPositiveExplanation(holeA, holeB, analysis),
      };
    }
  }

  // Fallback deterministico garantito per tutti e 3 gli stati
  const wFrom = HOLE_MAP.get('T_3_c');
  const wTo = HOLE_MAP.get('T_6_c');
  const rFrom = HOLE_MAP.get('T_6_e');
  const rTo = HOLE_MAP.get('T_6_f');
  const wires = [{ from: wFrom, to: wTo }];
  const resistors = [{ from: rFrom, to: rTo, spec: RESISTOR_SPECS[0], id: 'R1' }];
  const wireAdj = buildWireGraph(wires);
  const fullAdj = buildFullGraph(wires, resistors);

  const hA = HOLE_MAP.get('T_3_b');
  let hB = HOLE_MAP.get('T_6_a');
  if (wantStatus === 'via_resistor') hB = HOLE_MAP.get('T_6_h');
  if (wantStatus === 'isolated') hB = HOLE_MAP.get('T_3_h');

  const analysis = analyzeConnection(wireAdj, fullAdj, hA, hB);
  return {
    wires,
    resistors,
    holeA: hA,
    holeB: hB,
    status: analysis.status,
    analysis,
    explanation: buildPositiveExplanation(hA, hB, analysis),
  };
}

// =========================================================================
// 5. SPIEGAZIONI DIDATTICHE E MESSAGGI GENTILI IN CASO DI SVISTA
// =========================================================================
function formatPathChain(analysis) {
  const steps = [getStripDisplayName(analysis.strips[0])];
  for (let i = 0; i < analysis.edges.length; i++) {
    const edge = analysis.edges[i];
    const comp = edge.component;
    if (edge.kind === 'wire') {
      steps.push(`filo blu (${comp.from.shortLabel} ↔ ${comp.to.shortLabel})`);
    } else {
      steps.push(
        `resistenza ${comp.spec.label} (${comp.from.shortLabel} ↔ ${comp.to.shortLabel})`
      );
    }
    steps.push(getStripDisplayName(analysis.strips[i + 1]));
  }
  return steps.join(' → ');
}

function describeIsolationReason(holeA, holeB) {
  if (
    holeA.type === 'terminal' &&
    holeB.type === 'terminal' &&
    holeA.row === holeB.row &&
    holeA.side !== holeB.side
  ) {
    return `il solco centrale separa la metà a–e dalla metà f–j nella riga ${holeA.row}, e nessun filo blu o resistenza fa da ponte tra le due reti`;
  }
  if (holeA.type === 'rail' && holeB.type === 'rail') {
    return `${getStripDisplayName(holeA.stripId)} e ${getStripDisplayName(holeB.stripId)} sono binari indipendenti e nessun componente li mette in contatto`;
  }
  if (
    holeA.type === 'terminal' &&
    holeB.type === 'terminal' &&
    holeA.side === holeB.side &&
    Math.abs(holeA.row - holeB.row) === 1
  ) {
    return `le piste interne sono orizzontali (non verticali), quindi la riga ${holeA.row} e la riga ${holeB.row} sono separate e non unite da collegamenti`;
  }
  return `la rete di A (${getStripDisplayName(holeA.stripId)}) e quella di B (${getStripDisplayName(holeB.stripId)}) appartengono a due circuiti indipendenti`;
}

function buildPositiveExplanation(holeA, holeB, analysis) {
  if (analysis.status === 'same_node') {
    if (analysis.wires.length === 0) {
      return `Esatto! Entrambi i punti si trovano su ${holeA.stripDesc}, quindi condividono già lo stesso nodo tramite la pista interna.`;
    }
    return `Ben visto! Esiste continuità diretta (stesso nodo) lungo il percorso: ${formatPathChain(analysis)}.`;
  }
  if (analysis.status === 'via_resistor') {
    const count = analysis.resistors.length;
    const resText = count === 1 ? 'una resistenza' : `${count} resistenze`;
    return `Ottima osservazione! C'è un percorso chiuso che attraversa ${resText}, quindi A e B si trovano su nodi diversi: ${formatPathChain(analysis)}.`;
  }
  return `Perfetto! È un circuito aperto: ${describeIsolationReason(holeA, holeB)}.`;
}

function buildGentleMistakeFeedback(userChoice, q) {
  const { holeA, holeB, status, analysis } = q;

  if (userChoice === 'same_node' && status === 'via_resistor') {
    return {
      title: 'Quasi! Il percorso c’è, ma passa da una resistenza',
      explanation: `Hai individuato correttamente il collegamento tra A e B, ma lungo la strada si incontra una resistenza (${formatPathChain(analysis)}). A differenza di un filo blu, la resistenza separa due nodi diversi: qui la risposta esatta è «Tramite resistenza».`,
    };
  }

  if (userChoice === 'same_node' && status === 'isolated') {
    return {
      title: 'Un dettaglio da osservare: A e B sono isolati',
      explanation: `Sulla breadboard è facile farsi ingannare a colpo d'occhio: qui ${describeIsolationReason(holeA, holeB)}. Guarda le due reti evidenziate con colori diversi per verificare che non si toccano.`,
    };
  }

  if (userChoice === 'via_resistor' && status === 'same_node') {
    const directDesc =
      analysis.wires.length === 0
        ? `entrambi i punti si trovano direttamente su ${holeA.stripDesc}`
        : `esiste una strada diretta fatta solo di piste e fili blu: ${formatPathChain(analysis)}`;
    return {
      title: 'Piccola svista: qui c’è una strada diretta (stesso nodo)',
      explanation: `Anche se sulla breadboard è presente una resistenza, non serve attraversarla: ${directDesc}. Quando c'è continuità senza componenti, A e B condividono lo stesso nodo.`,
    };
  }

  if (userChoice === 'via_resistor' && status === 'isolated') {
    return {
      title: 'Ci sei andato vicino, ma il circuito resta aperto',
      explanation: `La resistenza sulla breadboard non riesce a collegare la rete di A con quella di B: ${describeIsolationReason(holeA, holeB)}. Dai un'occhiata ai fori in cui sono inseriti i reofori della resistenza.`,
    };
  }

  if (userChoice === 'isolated' && status === 'same_node') {
    const pathText =
      analysis.wires.length === 0
        ? `entrambi i fori appartengono a ${holeA.stripDesc}`
        : `seguendo il percorso evidenziato in verde (${formatPathChain(analysis)})`;
    return {
      title: 'C’era un passaggio nascosto: sono sullo stesso nodo!',
      explanation: `Nessun problema, capita spesso con tanti fori vicini! Osserva la breadboard: ${pathText}, A e B risultano collegati direttamente senza resistenze in mezzo.`,
    };
  }

  return {
    title: 'Un passaggio ti è sfuggito: sono uniti tramite resistenza',
    explanation: `Guarda il percorso evidenziato sulla breadboard: partendo da A puoi arrivare fino a B attraversando la resistenza (${formatPathChain(analysis)}). I due punti sono su nodi diversi, ma il circuito è chiuso.`,
  };
}

// =========================================================================
// 7. RENDERING SVG DELLA BREADBOARD, PISTE, RESISTENZE, FILI E PIN
// =========================================================================
function createSvgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

function renderStaticBreadboard() {
  const layer = document.getElementById('layer-board');
  layer.innerHTML = CircuitBoard.staticMarkup() + ALL_HOLES.map((h) => CircuitBoard.holeGlyph(h.x, h.y)).join('');
}

function drawStripHighlight(stripId, color, opacity = 0.45, width = 12) {
  const layer = document.getElementById('layer-traces');
  const holes = STRIP_TO_HOLES.get(stripId);
  if (!holes || holes.length === 0) return;

  const first = holes[0];
  const last = holes[holes.length - 1];

  layer.appendChild(
    createSvgEl('line', {
      x1: first.x,
      y1: first.y,
      x2: last.x,
      y2: last.y,
      stroke: color,
      'stroke-width': width,
      'stroke-linecap': 'round',
      opacity,
    })
  );
}

function renderInternalTraces(question) {
  const layer = document.getElementById('layer-traces');
  layer.innerHTML = '';

  if (!state.answered || !question || !appSettings.showTraces) return;

  if (question.status === 'same_node') {
    question.analysis.strips.forEach((stripId) => {
      drawStripHighlight(stripId, '#10b981', 0.45, 13);
    });
  } else if (question.status === 'via_resistor') {
    question.analysis.strips.forEach((stripId) => {
      drawStripHighlight(stripId, '#f59e0b', 0.42, 13);
    });
  } else {
    question.analysis.compA.forEach((stripId) => {
      drawStripHighlight(stripId, '#f59e0b', 0.34, 12);
    });
    question.analysis.compB.forEach((stripId) => {
      drawStripHighlight(stripId, '#c026d3', 0.34, 12);
    });
  }
}

function renderResistors(resistors, question) {
  const layer = document.getElementById('layer-resistors');
  layer.innerHTML = '';

  const activeResistors =
    state.answered && question && question.status === 'via_resistor'
      ? new Set(question.analysis.resistors)
      : new Set();

  resistors.forEach((resistor) => {
    const { from, to, spec } = resistor;
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const mx = (from.x + to.x) / 2;
    const my = (from.y + to.y) / 2;
    const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
    const isHighlighted = activeResistors.has(resistor);

    const group = createSvgEl('g', { class: 'jumper-shadow' });

    const titleEl = createSvgEl('title');
    titleEl.textContent = `Resistenza ${spec.label} (${from.shortLabel} ↔ ${to.shortLabel})`;
    group.appendChild(titleEl);

    if (isHighlighted) {
      group.appendChild(
        createSvgEl('line', {
          x1: from.x,
          y1: from.y,
          x2: to.x,
          y2: to.y,
          stroke: '#f59e0b',
          'stroke-width': 14,
          'stroke-linecap': 'round',
          opacity: 0.38,
        })
      );
    }

    group.appendChild(
      createSvgEl('line', {
        x1: from.x,
        y1: from.y,
        x2: to.x,
        y2: to.y,
        stroke: '#475569',
        'stroke-width': 4.4,
        'stroke-linecap': 'round',
      })
    );
    group.appendChild(
      createSvgEl('line', {
        x1: from.x,
        y1: from.y,
        x2: to.x,
        y2: to.y,
        stroke: '#cbd5e1',
        'stroke-width': 2.2,
        'stroke-linecap': 'round',
      })
    );

    [from, to].forEach((pt) => {
      group.appendChild(
        createSvgEl('circle', {
          cx: pt.x,
          cy: pt.y,
          r: 3.6,
          fill: '#64748b',
          stroke: '#1e293b',
          'stroke-width': 1,
        })
      );
    });

    const bodyGroup = createSvgEl('g', {
      transform: `translate(${mx}, ${my}) rotate(${angle})`,
    });

    const bodyWidth = 34;
    const bodyHeight = 13;

    if (isHighlighted) {
      bodyGroup.appendChild(
        createSvgEl('rect', {
          x: -bodyWidth / 2 - 3,
          y: -bodyHeight / 2 - 3,
          width: bodyWidth + 6,
          height: bodyHeight + 6,
          rx: 6,
          fill: 'none',
          stroke: '#f59e0b',
          'stroke-width': 2.5,
        })
      );
    }

    bodyGroup.appendChild(
      createSvgEl('rect', {
        x: -bodyWidth / 2,
        y: -bodyHeight / 2,
        width: bodyWidth,
        height: bodyHeight,
        rx: 4.5,
        fill: '#e6c18a',
        stroke: '#9a6f39',
        'stroke-width': 1.2,
      })
    );

    const bandOffsets = [-11, -5, 1, 9];
    spec.bands.forEach((color, idx) => {
      bodyGroup.appendChild(
        createSvgEl('rect', {
          x: bandOffsets[idx],
          y: -bodyHeight / 2 + 0.8,
          width: 3.1,
          height: bodyHeight - 1.6,
          fill: color,
        })
      );
    });

    bodyGroup.appendChild(
      createSvgEl('line', {
        x1: -bodyWidth / 2 + 3,
        y1: -bodyHeight / 2 + 2.5,
        x2: bodyWidth / 2 - 3,
        y2: -bodyHeight / 2 + 2.5,
        stroke: '#ffffff',
        'stroke-width': 1.4,
        'stroke-linecap': 'round',
        opacity: 0.45,
      })
    );

    group.appendChild(bodyGroup);
    layer.appendChild(group);
  });
}

function renderWires(wires, question) {
  const layer = document.getElementById('layer-wires');
  layer.innerHTML = '';

  const activeWires =
    state.answered && question && question.analysis && question.analysis.wires
      ? new Set(question.analysis.wires)
      : new Set();

  wires.forEach((wire, idx) => {
    const { from, to } = wire;
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const dist = Math.hypot(dx, dy) || 1;
    const mx = (from.x + to.x) / 2;
    const my = (from.y + to.y) / 2;

    const dir = idx % 2 === 0 ? 1 : -1;
    const bend = Math.min(34, Math.max(12, dist * 0.16)) * dir;
    const nx = (-dy / dist) * bend;
    const ny = (dx / dist) * bend;
    const cx = mx + nx;
    const cy = my + ny;

    const pathD = `M ${from.x} ${from.y} Q ${cx} ${cy} ${to.x} ${to.y}`;
    const group = createSvgEl('g', { class: 'jumper-shadow' });

    const titleEl = createSvgEl('title');
    titleEl.textContent = `Filo blu (${from.shortLabel} ↔ ${to.shortLabel})`;
    group.appendChild(titleEl);

    if (activeWires.has(wire)) {
      const glowColor = question.status === 'same_node' ? '#10b981' : '#f59e0b';
      group.appendChild(
        createSvgEl('path', {
          d: pathD,
          fill: 'none',
          stroke: glowColor,
          'stroke-width': 11,
          'stroke-linecap': 'round',
          opacity: 0.45,
        })
      );
    }

    group.appendChild(
      createSvgEl('path', {
        d: pathD,
        fill: 'none',
        stroke: '#1d4ed8',
        'stroke-width': 6.4,
        'stroke-linecap': 'round',
      })
    );

    group.appendChild(
      createSvgEl('path', {
        d: pathD,
        fill: 'none',
        stroke: '#2563eb',
        'stroke-width': 4.4,
        'stroke-linecap': 'round',
      })
    );

    group.appendChild(
      createSvgEl('path', {
        d: pathD,
        fill: 'none',
        stroke: '#93c5fd',
        'stroke-width': 1.3,
        'stroke-linecap': 'round',
        opacity: 0.7,
      })
    );

    [from, to].forEach((pt) => {
      group.appendChild(
        createSvgEl('circle', {
          cx: pt.x,
          cy: pt.y,
          r: 4.5,
          fill: '#1e3a8a',
          stroke: '#eff6ff',
          'stroke-width': 1.1,
        })
      );
    });

    layer.appendChild(group);
  });
}

function renderTargets(holeA, holeB) {
  const layer = document.getElementById('layer-targets');
  layer.innerHTML = '';

  function drawTargetMarker(hole, letter, fill, pulseFill) {
    const g = createSvgEl('g');

    g.appendChild(
      createSvgEl('circle', {
        cx: hole.x,
        cy: hole.y,
        r: 13,
        fill: pulseFill,
        class: 'target-pulse',
      })
    );

    g.appendChild(
      createSvgEl('circle', {
        cx: hole.x,
        cy: hole.y,
        r: 10.5,
        fill,
        stroke: '#ffffff',
        'stroke-width': 2.2,
        class: 'jumper-shadow',
      })
    );

    const label = createSvgEl('text', {
      x: hole.x,
      y: hole.y + 4,
      'text-anchor': 'middle',
      fill: '#ffffff',
      'font-size': 12,
      'font-weight': '800',
      'font-family': 'Inter, sans-serif',
    });
    label.textContent = letter;
    g.appendChild(label);

    layer.appendChild(g);
  }

  drawTargetMarker(holeA, 'A', '#d97706', 'rgba(245, 158, 11, 0.45)');
  drawTargetMarker(holeB, 'B', '#c026d3', 'rgba(192, 38, 211, 0.45)');
}

/* =========================================================================
 * CONFIGURAZIONE PER IL GUSCIO COMUNE
 * ========================================================================= */
const LEVEL_SKILLS = [
  ['Strisce orizzontali a–e e f–j', 'Isolamento del solco centrale', 'Binari verticali + e − indipendenti', 'Distinzione tra filo blu e resistenza'],
  ['Percorsi multi-tratto con 2–4 fili blu', 'Riconoscimento nodi equipotenziali', 'Circuiti chiusi tramite 1–2 resistenze', 'Individuazione circuiti aperti ravvicinati'],
  ['Reti articolate con 4–5 fili blu', 'Analisi nodi con 2–3 resistenze', 'Verifica rigorosa continuità vs percorso resistivo', 'Padronanza completa lettura breadboard']
];

const ANSWERS = [
  { id: 'same_node', key: '1', cls: 'emerald', title: 'Sì, fanno parte dello stesso nodo elettrico', sub: 'Solo piste interne e fili blu',
    icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />', short: 'stesso nodo' },
  { id: 'via_resistor', key: '2', cls: 'amber', title: 'Sì, ma solo tramite una resistenza', sub: 'Percorso chiuso, ma su nodi diversi',
    icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M2 12h3l1.5-4 3 8 3-8 3 8 1.5-4h5" />', short: 'tramite resistenza' },
  { id: 'isolated', key: '3', cls: 'slate', title: 'No, sono elettricamente isolati', sub: 'Circuito aperto, nessun percorso',
    icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M3 12h5m8 0h5M8 12l5-5" /><circle cx="8" cy="12" r="1.5" fill="currentColor" /><circle cx="16" cy="12" r="1.5" fill="currentColor" />', short: 'isolati' }
];
const ANSWER_COLORS = {
  emerald: { btn: 'bg-emerald-600 hover:bg-emerald-700', ico: 'bg-emerald-700/70', sub: 'text-emerald-100' },
  amber: { btn: 'bg-amber-600 hover:bg-amber-700', ico: 'bg-amber-700/70', sub: 'text-amber-100' },
  slate: { btn: 'bg-slate-600 hover:bg-slate-700', ico: 'bg-slate-700/80', sub: 'text-slate-200' }
};

function answerButtonsHTML() {
  return ANSWERS.map((a) => {
    const c = ANSWER_COLORS[a.cls];
    return `
    <button id="btn-ans-${a.id}" data-answer="${a.id}" type="button" class="w-full py-2.5 px-3 rounded-xl text-left ${c.btn} active:scale-[0.99] text-white shadow-sm transition flex items-center gap-3 cursor-pointer">
      <div class="w-8 h-8 rounded-lg ${c.ico} flex items-center justify-center shrink-0">
        <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.3">${a.icon}</svg>
      </div>
      <div class="min-w-0 flex-1">
        <div class="font-bold text-sm leading-tight">${a.title}</div>
        <div class="text-[11px] ${c.sub} leading-snug">${a.sub}</div>
      </div>
      <kbd class="kbd-hint text-[11px] font-mono-code ${c.ico} px-1.5 py-0.5 rounded shrink-0">${a.key}</kbd>
    </button>`;
  }).join('');
}

function handleAnswer(choice) {
  if (state.answered) return;
  const q = currentQuestion();
  if (!q) return;
  state.lastUserAnswer = choice;
  submitResult(choice === q.status, choice === q.status ? 'correct' : 'wrong');
}

const APP = {
  id: 'trainer',
  brand: 'BBT',
  name: 'Breadboard Trainer',
  tagline: 'Connessioni elettriche sulla breadboard',
  certTopic: 'connessioni elettriche su breadboard',
  settingsKey: 'circuit_suite_app_breadboard_v1',
  appDefaults: {},
  noVerifyButton: true,

  iconSVG: `<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"></rect><circle cx="8" cy="10" r="1"></circle><circle cx="12" cy="10" r="1"></circle><circle cx="16" cy="10" r="1"></circle><circle cx="8" cy="14" r="1"></circle><circle cx="12" cy="14" r="1"></circle><circle cx="16" cy="14" r="1"></circle></svg>`,
  subtitleHTML: 'Stesso nodo, tramite resistenza o <strong>isolati</strong>?',

  legendHTML: `
    <span class="inline-flex items-center gap-1.5 font-semibold text-slate-800"><span class="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block"></span> Punto A</span>
    <span class="text-slate-300">•</span>
    <span class="inline-flex items-center gap-1.5 font-semibold text-slate-800"><span class="w-2.5 h-2.5 rounded-full bg-fuchsia-600 inline-block"></span> Punto B</span>
    <span class="text-slate-300">•</span>
    <span class="inline-flex items-center gap-1.5 font-semibold text-blue-700"><span class="w-3 h-1 rounded-full bg-blue-600 inline-block"></span> Filo blu</span>
    <span class="text-slate-300">•</span>
    <span class="inline-flex items-center gap-1.5 font-semibold text-amber-800"><span class="w-3 h-2 rounded-sm bg-[#e5bf86] border border-[#b08346] inline-block"></span> Resistenza</span>`,

  objectiveHTML: 'I punti <span class="text-amber-600">A</span> e <span class="text-fuchsia-600">B</span> sono elettricamente connessi?',

  actionsHTML: '<div id="answer-buttons" class="flex flex-col gap-2">' + answerButtonsHTML() + '</div>',

  noteHTML: `
    <div class="font-bold flex items-center gap-1.5"><span>⚡</span> Ricorda</div>
    <p class="leading-relaxed text-amber-800">Piste interne e fili blu uniscono lo <strong>stesso nodo</strong>; una resistenza chiude il percorso ma collega <strong>due nodi diversi</strong>.</p>`,

  kbdHTML: '<kbd class="px-1.5 py-0.5 bg-slate-100 rounded text-slate-600 font-mono-code">1</kbd> <kbd class="px-1.5 py-0.5 bg-slate-100 rounded text-slate-600 font-mono-code">2</kbd> <kbd class="px-1.5 py-0.5 bg-slate-100 rounded text-slate-600 font-mono-code">3</kbd> rispondi · <kbd class="px-1.5 py-0.5 bg-slate-100 rounded text-slate-600 font-mono-code">Invio</kbd> avanti',

  rulesHTML: `
    <p>In ogni sfida ti vengono mostrati due punti <strong class="text-amber-600">A</strong> e <strong class="text-fuchsia-600">B</strong> su una breadboard con fili blu e resistenze già montati.</p>
    <div class="rounded-xl bg-indigo-50/70 border border-indigo-200 p-3.5 space-y-2 text-xs text-slate-700">
      <div class="font-bold text-indigo-900">Scegli una tra 3 risposte:</div>
      <ul class="list-disc pl-4 space-y-1">
        <li><strong>Stesso nodo:</strong> A e B sono uniti da sole piste interne e fili blu.</li>
        <li><strong>Tramite resistenza:</strong> il percorso esiste ma attraversa almeno una resistenza (nodi diversi).</li>
        <li><strong>Isolati:</strong> nessun percorso tra A e B (circuito aperto).</li>
      </ul>
    </div>`,

  levelMeta: {
    1: { title: 'Livello 1 · Base', shortName: 'Base', description: '1–2 fili blu · 1 resistenza. Strisce, solco centrale e binari.', skills: LEVEL_SKILLS[0] },
    2: { title: 'Livello 2 · Intermedio', shortName: 'Intermedio', description: '2–4 fili blu · 1–2 resistenze. Percorsi multi-tratto.', skills: LEVEL_SKILLS[1] },
    3: { title: 'Livello 3 · Avanzato', shortName: 'Avanzato', description: '4–5 fili blu · 2–3 resistenze. Reti articolate.', skills: LEVEL_SKILLS[2] }
  },

  finalSkills: (totMistakes) => [
    'Strisce orizzontali, solco centrale e binari + e −',
    'Nodi equipotenziali multi-ponticello',
    'Percorsi chiusi tramite resistenze e diagnosi dei circuiti aperti',
    `Tutti e 3 i livelli superati (${totMistakes} sviste totali su 60 prove)`
  ],

  coordLabels: (q) => [q.holeA.shortLabel, q.holeB.shortLabel],
  pillText: (q) => {
    const w = q.wires.length, r = q.resistors.length;
    return `${w === 1 ? '1 filo blu' : w + ' fili blu'} · ${r === 1 ? '1 resistenza' : r + ' resistenze'}`;
  },
  canVerify: () => false,
  verify: () => {},
  renderBoard: renderBoard,
  generateLevelQuestions: (level) => generateLevelQuestions(LEVELS[level - 1]),
  generateReplacement: (level) => generateSingleQuestion(LEVELS[level - 1], pickRandom(['same_node', 'via_resistor', 'isolated'])),
  resetQuestionUI: (st) => { st.lastUserAnswer = null; },
  renderActions: (st) => {
    ANSWERS.forEach((a) => {
      const btn = document.getElementById('btn-ans-' + a.id);
      if (!btn) return;
      btn.disabled = st.answered;
      btn.classList.remove('opacity-50', 'cursor-not-allowed', 'ring-2', 'ring-slate-900', 'ring-offset-2');
      if (st.answered) {
        btn.classList.add('cursor-not-allowed');
        if (st.lastUserAnswer === a.id) btn.classList.add('ring-2', 'ring-slate-900', 'ring-offset-2');
        else btn.classList.add('opacity-50');
      }
    });
  },
  onKey: (e) => {
    const a = ANSWERS.find((x) => x.key === e.key);
    if (!a) return false;
    handleAnswer(a.id);
    return true;
  },
  feedback: (q) => {
    if (state.lastOutcome === 'correct') {
      return { ok: true, icon: '✅', title: 'Risposta corretta!', bodyHTML: q.explanation };
    }
    const g = buildGentleMistakeFeedback(state.lastUserAnswer, q);
    const right = ANSWERS.find((a) => a.id === q.status).short;
    return { ok: false, icon: '💡', title: g.title, bodyHTML: `La risposta esatta era: <strong>${right}</strong>.`, exampleHTML: g.explanation };
  },
  init: () => {
    document.getElementById('breadboard-svg').innerHTML =
      '<g id="layer-board"></g><g id="layer-traces"></g><g id="layer-resistors"></g><g id="layer-wires"></g><g id="layer-targets"></g>';
    renderStaticBreadboard();
    document.getElementById('app-actions').addEventListener('click', (e) => {
      const b = e.target.closest('[data-answer]');
      if (b) handleAnswer(b.getAttribute('data-answer'));
    });
  }
};

function renderBoard() {
  const q = currentQuestion();
  if (!q) return;
  renderInternalTraces(q);
  renderResistors(q.resistors, q);
  renderWires(q.wires, q);
  renderTargets(q.holeA, q.holeB);
}
