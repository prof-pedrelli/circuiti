// Copia i font (solo latino, pesi usati) in shared/fonts e genera shared/css/fonts.css
const fs = require('fs');
const path = require('path');
const out = path.join(__dirname, '..', 'shared', 'fonts');
fs.mkdirSync(out, { recursive: true });
const fams = [
  { pkg: '@fontsource/inter', name: 'Inter', file: 'inter', weights: [400, 500, 600, 700, 800] },
  { pkg: '@fontsource/jetbrains-mono', name: 'JetBrains Mono', file: 'jetbrains-mono', weights: [400, 700, 800] }
];
let css = '/* Generato da tools/copy-fonts.js: font locali, nessuna richiesta a Google */\n';
for (const f of fams) {
  for (const w of f.weights) {
    const fn = `${f.file}-latin-${w}-normal.woff2`;
    const src = path.join(__dirname, '..', 'node_modules', f.pkg, 'files', fn);
    if (!fs.existsSync(src)) { console.warn('manca', fn); continue; }
    fs.copyFileSync(src, path.join(out, fn));
    css += `@font-face{font-family:'${f.name}';font-style:normal;font-display:swap;font-weight:${w};src:url('../fonts/${fn}') format('woff2');}\n`;
  }
}
fs.writeFileSync(path.join(__dirname, '..', 'shared', 'css', 'fonts.css'), css);
