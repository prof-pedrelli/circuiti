/* Controllo del nucleo comune copiato da Logica Lab: node shared/core/core.test.js
   Verifica solo che i file si carichino e funzionino qui; le prove complete stanno in Logica Lab. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const store = () => { const m = {}; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; } }; };
const ctx = {
  window: {}, localStorage: store(), sessionStorage: store(), CustomEvent: function (t) { this.type = t; },
  document: { hidden: false, addEventListener() {}, dispatchEvent() {} }, addEventListener() {}, setInterval() { return 0; }
};
ctx.window = ctx; vm.createContext(ctx);
ctx.LogicaLab = { apps: [{ id: 'trainer', title: 'T', fasce: { base: { livello: '1' }, intermedio: { livello: '2' }, avanzato: { livello: '3' } } }] };
['levels.js', 'messages.js', 'tiles-core.js', 'session.js'].forEach(f => {
  const src = fs.readFileSync(path.join(__dirname, f), 'utf8');
  if (!/^\/\* FILE COPIATO DA LOGICA LAB/.test(src)) throw new Error(f + ': manca l\'intestazione di file copiato');
  vm.runInContext(src, ctx, { filename: f });
});
const L = ctx.LogicaLab;
let ko = 0, n = 0;
function ck(c, m) { n++; if (!c) { ko++; console.log('KO:', m); } }
ck(L.levels.elenco().map(f => f.id).join() === 'base,intermedio,avanzato,maestro', 'fasce');
ck(L.levels.suggerimento('base', [1, 1, 1, 1, 1].map(() => ({ risolto: true, senzaAiuti: true }))) === 'su', 'suggerimento su');
ck(L.levels.maestroMancano({}).length === 3, 'Maestro: manca tutto');
ck(typeof L.messages.say === 'function', 'messaggi');
const r = L.tilesCore.build({ goal: { type: 'schemi', n: 3 }, path: [{ solved: true, helped: false }] });
ck(r.tiles.map(t => t.kind).join() === 'risolto,corso,fare', 'tessere: ' + r.tiles.map(t => t.kind));
L.session.start({ name: 'Prova', goal: { type: 'schemi', n: 2 } });
L.session.record({ app: 'trainer', appTitle: 'T', level: '1', solved: true, helped: false });
L.session.record({ app: 'trainer', appTitle: 'T', level: '1', solved: false, helped: false });
const sm = L.session.summary();
ck(sm.total === 2 && sm.solved === 1 && sm.path[0].fascia === 'base', 'sessione: registra le sfide con la fascia');
ck(L.session.goalStatus(sm).reached, 'sessione: obiettivo raggiunto');
console.log(ko ? ko + ' KO su ' + n : 'OK ' + n + ' controlli sul nucleo');
process.exit(ko ? 1 : 0);
