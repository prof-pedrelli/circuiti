// Test della durata del tema. Uso: node shared/js/temi.test.js
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ORA = 60 * 60 * 1000;
let adesso = Date.UTC(2026, 11, 23, 9, 0);
class FakeDate extends Date { static now() { return adesso; } }
const m = {};
const localStorage = { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; } };
function pagina() {
  const root = { dataset: {}, classList: { contains: () => false } };
  const ctx = { document: { documentElement: root, addEventListener() {} }, localStorage, addEventListener() {}, Date: FakeDate };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, 'temi.js'), 'utf8'), ctx);
  return { T: ctx.Temi, root };
}

let errori = 0, prove = 0;
function ok(cond, msg) { prove++; if (!cond) { errori++; console.log('✗ ' + msg); } }

let p = pagina();
ok(p.root.dataset.tema === 'chiaro', 'predefinito: chiaro');
p.T.set('scuro');
ok(p.root.dataset.tema === 'scuro', 'si applica subito');
p.T.set('viola');
ok(p.T.get() === 'scuro', 'un tema sconosciuto si ignora');
adesso += 3 * ORA;
ok(pagina().T.get() === 'scuro', 'dopo 3 ore c\'è ancora');
adesso += 3 * ORA;
ok(pagina().T.get() === 'scuro', 'usando le app la durata riparte');
adesso += 5 * ORA;
ok(pagina().T.get() === 'chiaro' && !('circuit_suite_theme_v1' in m), 'dopo 4 ore di fermo torna chiaro');

console.log(errori ? errori + ' errori su ' + prove : 'OK: ' + prove + ' controlli sul tema');
process.exit(errori ? 1 : 0);
