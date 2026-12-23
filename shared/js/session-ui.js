/* Suite Circuiti – interfaccia delle sessioni di allenamento (Tailwind).
   Il modello (obiettivo, 4 ore, pausa, schemi registrati) è nel nucleo comune: shared/core/session.js.
   Qui ci sono solo: gli avvisi (pausa da riprendere, obiettivo raggiunto: stanno dentro la scheda a sinistra), la finestra
   «Inizia una sessione», la scheda nella fascia a sinistra (con la fila di tessere) e il Resoconto di allenamento (anteprima
   su canvas e PNG). Tutto ciò che scrive l'utente (nome,
   titolo) entra nella pagina solo come testo. Va caricato dopo session.js e prima di suite-shell.js. */
window.LogicaLab = window.LogicaLab || {};

LogicaLab.sessionUI = (function () {
  let avviso = null;                                   // il riquadro dell'avviso: lo crea initBanner, lo colloca mountPanel
  const S = () => LogicaLab.session;

  const BTN = 'px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs font-bold hover:bg-slate-50 transition';
  const BTN_MAIN = 'px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 transition';
  const BTN_SOFT = 'px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 transition';
  const INPUT = 'w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500';

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function btn(text, cls, onClick) {
    const b = el('button', cls, text);
    b.type = 'button';
    b.addEventListener('click', onClick);
    return b;
  }
  function plural(n, uno, molti) { return n + ' ' + (n === 1 ? uno : molti); }
  function etichetta(x) {
    const nome = (x.name || '').trim() || 'Senza nome';
    return x.title ? nome + ' · ' + x.title : nome;
  }
  function riga(s) {
    if (s.total === 0) return 'Sessione iniziata: ancora nessuna prova.';
    return 'In questa sessione: ' + s.solved + (s.solved === 1 ? ' risolta' : ' risolte') + ' su ' + s.total +
      (s.total === 1 ? ' esaminata.' : ' esaminate.');
  }
  /* Uno studente o una coppia: il plurale vale solo con «coppia» e due nomi (lo decide il nucleo: pair). */
  function verbo(pair, uno, molti) { return pair ? molti : uno; }
  /* I nomi come si salvano: senza spazi attorno. */
  function puliti(w) { return { pair: !!w.pair, names: w.names.map(x => x.trim()) }; }

  /* ---------- Finestra generica ---------- */
  function modal(title, body, wide) {
    const over = el('div', 'fixed inset-0 z-[60] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5');
    over.setAttribute('data-suite-modal', '');
    over.setAttribute('role', 'dialog');
    over.setAttribute('aria-modal', 'true');
    over.setAttribute('aria-label', title);
    const card = el('div', 'bg-white rounded-2xl w-full ' + (wide ? 'max-w-3xl' : 'max-w-lg') + ' border border-slate-200 shadow-xl overflow-hidden max-h-[90vh] flex flex-col');
    const head = el('div', 'px-5 py-4 border-b border-slate-200 flex items-center justify-between shrink-0');
    head.appendChild(el('h3', 'font-extrabold text-base text-slate-900', title));
    const x = btn('✕', 'w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-500 flex items-center justify-center font-bold', close);
    x.setAttribute('aria-label', 'Chiudi');
    head.appendChild(x);
    const scroll = el('div', 'p-5 overflow-y-auto space-y-4');
    scroll.appendChild(body);
    card.append(head, scroll);
    over.appendChild(card);
    function onKey(e) { if (e.key === 'Escape') { e.stopPropagation(); close(); } }
    function close() { document.removeEventListener('keydown', onKey, true); over.remove(); }
    document.addEventListener('keydown', onKey, true);
    over.addEventListener('click', e => { if (e.target === over) close(); });
    document.body.appendChild(over);
    return { close: close };
  }
  function field(labelText, input, help) {
    const w = el('div', 'space-y-1');
    const l = el('label', 'block text-xs font-semibold text-slate-700', labelText);
    l.htmlFor = input.id;
    w.append(l, input);
    if (help) w.appendChild(el('p', 'text-[11px] text-slate-500', help));
    return w;
  }

  /* ---------- «Chi si allena»: uno studente o una coppia ----------
     opts = { idp (prefisso degli id, diverso per ogni blocco nella pagina), value: { pair, names: [primo, secondo] },
              onChange(w) (a ogni modifica), legend, help }
     Restituisce { el, get(), set(w), focus() }. set() non cambia ciò che si sta scrivendo in questo momento.
     Stesso comportamento del blocco di Logica Lab (session-ui.js), con lo stile di Circuiti. */
  function whoBlock(opts) {
    const idp = opts.idp || 'who';
    const box = el('fieldset', 'space-y-2');
    box.appendChild(el('legend', 'text-xs font-semibold text-slate-700 mb-1', opts.legend || 'Chi si allena'));

    const modes = el('div', 'flex flex-wrap items-center gap-2 text-sm text-slate-700');
    function radio(value, text) {
      const lab = el('label', 'flex items-center gap-2 cursor-pointer');
      const r = el('input', 'w-4 h-4 accent-indigo-600');
      r.type = 'radio'; r.name = idp + '-mode'; r.value = value;
      lab.append(r, document.createTextNode(text));
      modes.appendChild(lab);
      return r;
    }
    const rUno = radio('uno', 'Uno studente');
    const rCoppia = radio('coppia', 'Una coppia (due studenti)');

    function campo(id) {
      const w = el('div', 'space-y-1');
      const lab = el('label', 'block text-xs font-semibold text-slate-700');
      lab.htmlFor = id;
      const inp = el('input', INPUT);
      inp.type = 'text'; inp.id = id; inp.maxLength = 30; inp.autocomplete = 'off';
      w.append(lab, inp);
      return { w: w, lab: lab, inp: inp };
    }
    const c1 = campo(idp + '-nome1'), c2 = campo(idp + '-nome2');
    const help = el('p', 'text-[11px] text-slate-500', opts.help ||
      'Serve solo per scrivere il nome sul resoconto e sui Traguardi. Resta su questo dispositivo, dentro la sessione.');
    box.append(modes, c1.w, c2.w, help);

    function sync() {
      const coppia = rCoppia.checked;
      c1.lab.textContent = coppia ? 'Nome del primo studente' : 'Il tuo nome';
      c2.lab.textContent = 'Nome del secondo studente';
      c2.w.classList.toggle('hidden', !coppia);       // con Tailwind si nasconde con la classe, non con [hidden]
    }
    function get() { return { pair: rCoppia.checked, names: [c1.inp.value, c2.inp.value] }; }
    function changed() { sync(); if (opts.onChange) opts.onChange(get()); }
    function set(w) {
      const n = (w && w.names) || [];
      if (!box.contains(document.activeElement)) { rCoppia.checked = !!(w && w.pair); rUno.checked = !rCoppia.checked; }
      if (document.activeElement !== c1.inp) c1.inp.value = n[0] || '';
      if (document.activeElement !== c2.inp) c2.inp.value = n[1] || '';
      sync();
    }
    [rUno, rCoppia].forEach(r => r.addEventListener('change', changed));
    [c1.inp, c2.inp].forEach(i => i.addEventListener('input', changed));
    rCoppia.checked = !!(opts.value && opts.value.pair); rUno.checked = !rCoppia.checked;
    set(opts.value);
    return { el: box, get: get, set: set, focus: () => c1.inp.focus() };
  }

  /* ---------- Finestra «Inizia una sessione» / «Modifica la sessione» ---------- */
  function startDialog(opts) {
    const edit = opts && opts.edit;
    const cur = edit ? S().summary(edit) : null;
    if (edit && !cur) return;

    const form = el('form', 'space-y-4');
    form.noValidate = true;
    const who = whoBlock({ idp: 'sd', value: cur ? cur.who : S().getWho() });
    const iTitle = el('input', INPUT);
    iTitle.type = 'text'; iTitle.id = 'sd-title'; iTitle.maxLength = 50;
    iTitle.placeholder = 'Per esempio: Connector di oggi';
    iTitle.value = cur ? cur.title : '';

    const goal = (cur && cur.goal) || { type: 'libera' };
    const set = el('fieldset', 'space-y-2');
    set.appendChild(el('legend', 'text-xs font-semibold text-slate-700 mb-1', 'Obiettivo'));
    function option(value, labelText, input) {
      const row = el('div', 'flex items-center gap-2 text-sm text-slate-700');
      const lab = el('label', 'flex items-center gap-2 cursor-pointer');
      const r = el('input', 'w-4 h-4 accent-indigo-600');
      r.type = 'radio'; r.name = 'sd-goal'; r.value = value; r.checked = goal.type === value;
      lab.append(r, document.createTextNode(labelText));
      row.appendChild(lab);
      if (input) { input.addEventListener('input', () => { r.checked = true; }); row.appendChild(input); }
      set.appendChild(row);
      return r;
    }
    function numero(def, max, label) {
      const n = el('input', 'w-20 px-2 py-1 rounded-lg border border-slate-300 text-sm');
      n.type = 'number'; n.min = 1; n.max = max; n.value = def; n.setAttribute('aria-label', label);
      return n;
    }
    const nSchemi = numero(goal.type === 'schemi' ? goal.n : 10, 99, 'Numero di prove');
    const nMinuti = numero(goal.type === 'minuti' ? goal.n : 20, 180, 'Numero di minuti');
    option('libera', ' Allenamento libero');
    const rSchemi = option('schemi', ' Un numero di prove:', nSchemi);
    const rMinuti = option('minuti', ' Circa questi minuti:', nMinuti);
    set.appendChild(el('p', 'text-[11px] text-slate-500', 'È solo una guida, non un timer: puoi cambiarla quando vuoi.'));

    const row = el('div', 'flex flex-wrap gap-2');
    const ok = el('button', BTN_MAIN, edit ? 'Salva' : 'Inizia');
    ok.type = 'submit';
    row.append(ok, btn('Annulla', BTN, () => dlg.close()));
    form.append(who.el, field('Titolo della sessione (facoltativo)', iTitle), set, row);

    function scelto() {
      const clamp = (inp, max) => Math.max(1, Math.min(max, Math.round(Number(inp.value)) || 1));
      if (rSchemi.checked) return { type: 'schemi', n: clamp(nSchemi, 99) };
      if (rMinuti.checked) return { type: 'minuti', n: clamp(nMinuti, 180) };
      return { type: 'libera' };
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      const f = { who: puliti(who.get()), title: iTitle.value.trim(), goal: scelto() };
      if (edit) S().setDetails(edit, f); else S().start(f);
      dlg.close();
    });
    const dlg = modal(edit ? 'Modifica la sessione' : 'Inizia una sessione', form);
    who.focus();
  }

  /* ---------- Avvisi dentro la scheda della sessione ----------
     Come in Logica Lab (1.33.0): niente fascia larga come la pagina e niente «Più tardi». Il riquadro compare solo in due casi:
     una sessione in pausa da riprendere, oppure l'obiettivo raggiunto. Senza sessione l'invito a iniziarne una è già nella scheda. */
  function initBanner() {
    const box = el('section', 'll-banner');
    box.setAttribute('aria-label', 'Sessione di allenamento');
    box.hidden = true;
    const txt = el('p', 'll-banner__text');
    const row = el('div', 'll-banner__row');
    box.append(txt, row);
    avviso = box;

    function show(text, buttons) {
      txt.textContent = text; row.textContent = '';
      buttons.forEach(b => row.appendChild(b));
      box.hidden = false;
    }
    function update() {
      const s = S().summary();
      if (s) {
        const g = S().goalStatus(s);
        if (g.reached && !s.goalSeen) {
          show('Obiettivo raggiunto: ' + g.text + '. Bel lavoro! Puoi concludere la sessione oppure continuare ad allenarti.', [
            btn('Concludi la sessione', BTN_MAIN, () => { S().markGoalSeen(s.id); openResoconto({ id: s.id, ending: true }); }),
            btn('Continua', BTN, () => S().markGoalSeen(s.id))
          ]);
          return;
        }
        box.hidden = true;
        return;
      }
      const inPausa = S().list().filter(x => x.status === 'in pausa')[0];
      if (inPausa) {
        show('Hai una sessione in pausa: ' + etichetta(inPausa) + ' (' + plural(inPausa.total, 'prova', 'prove') + '). Vuoi riprenderla?', [
          btn('Riprendila', BTN_MAIN, () => S().switchTo(inPausa.id))
        ]);
      } else {
        box.hidden = true;                                   // nessuna sessione: l'invito è già nella scheda
      }
    }
    document.addEventListener('logicalab:session', update);
    setInterval(update, 30000);          // per l'obiettivo a minuti e per la pausa
    update();
  }

  /* ---------- Fila di tessere (la logica sta nel nucleo: shared/core/tiles-core.js) ----------
     Una tessera per prova: ✓ risolta, ✓ su fondo tenue risolta con un aiuto, ○ esaminata e non risolta, ▶ la prova di adesso,
     vuota tratteggiata «da fare»; il numero sta sempre sotto la tessera. Con la prova appena conclusa e la successiva non ancora
     aperta (html[data-schema-concluso="true"], messo dal guscio) la tessera dopo resta «da fare». Nessuna percentuale, nessun rosso. */
  const SEGNO = { risolto: '✓', aiutato: '✓', esaminato: '○' };
  const STATO = { risolto: 'risolta', aiutato: 'risolta con un aiuto', esaminato: 'esaminata', corso: 'in corso', fare: 'da fare' };
  function nomeFascia(id) {
    const f = LogicaLab.levels && LogicaLab.levels.fascia && LogicaLab.levels.fascia(id);
    return f ? f.nome : '';
  }
  function etichettaTessera(t) {
    const parti = ['Prova ' + t.n];
    const f = nomeFascia(t.fascia);
    if (f) parti.push(f);
    if (t.appTitle) parti.push(t.appTitle.replace(/:.*$/, ''));
    return parti.join(' · ') + ' · ' + (STATO[t.kind] || '');
  }
  function disegnaTessere(sum, list, caption) {
    const core = LogicaLab.tilesCore;
    list.textContent = '';
    caption.textContent = '';
    if (!core || !sum) return;
    const r = core.build(sum, {});
    if (document.documentElement.dataset.schemaConcluso === 'true') {
      r.tiles.forEach(t => { if (t.kind === 'corso') t.kind = 'fare'; });
    }
    list.setAttribute('aria-label', 'Percorso della sessione: ' + core.frase(r));
    if (r.hidden) list.appendChild(el('li', 'll-tiles__more', '…'));
    r.tiles.forEach(function (t) {
      const li = el('li', 'll-tile ll-tile--' + t.kind);
      const label = etichettaTessera(t);
      if (SEGNO[t.kind]) {
        const b = el('button', 'll-tile__btn', SEGNO[t.kind]);
        b.type = 'button';
        b.setAttribute('aria-label', label);
        b.addEventListener('click', () => { caption.textContent = label; });
        li.appendChild(b);
      } else {
        li.appendChild(el('span', 'll-tile__txt', t.kind === 'corso' ? '▶' : ''));
        li.setAttribute('aria-label', label);
        if (t.kind === 'corso') li.setAttribute('aria-current', 'step');
      }
      const num = el('small', 'll-tile__n', String(t.n));
      num.setAttribute('aria-hidden', 'true');
      li.appendChild(num);
      list.appendChild(li);
    });
    if (r.plus) {                       // la fila continua finché si vuole: due tessere vuote che sfumano
      for (let k = 0; k < 2; k++) {
        const li = el('li', 'll-tile ll-tile--piu');
        li.appendChild(el('span', 'll-tile__txt', ''));
        li.appendChild(el('small', 'll-tile__n', ' '));
        if (k === 0) li.setAttribute('aria-label', 'La fila continua finché vuoi'); else li.setAttribute('aria-hidden', 'true');
        list.appendChild(li);
      }
    }
    const cur = list.querySelector('.ll-tile--corso');                 // fila lunga: scorre da sola fino alla prova in corso
    if (cur && list.scrollHeight > list.clientHeight) list.scrollTop = Math.max(0, cur.offsetTop - list.clientHeight / 2);
  }

  /* ---------- Pannello nella fascia a sinistra ---------- */
  function mountPanel(root) {
    root.textContent = '';
    root.appendChild(el('h2', 'text-xs font-bold uppercase tracking-wider text-slate-500', 'La tua sessione'));
    if (avviso) root.appendChild(avviso);                    // l'avviso (pausa, obiettivo raggiunto) sta in cima a questa scheda

    const noSes = el('div', 'space-y-2');
    const vuota = el('div', 'rounded-xl bg-slate-50 px-3 py-2');
    vuota.append(el('p', 'text-sm font-bold text-slate-800', 'Nessuna sessione in corso'),
      el('p', 'text-xs text-slate-600', 'Puoi scegliere un obiettivo oppure allenarti liberamente.'));
    noSes.append(vuota, btn('Inizia una sessione', BTN_MAIN, () => startDialog()));

    const ses = el('div', 'space-y-2.5');
    const title = el('p', 'text-sm font-bold text-slate-900');
    const meta = el('p', 'text-xs text-slate-600');
    const goal = el('p', 'text-xs text-slate-600');
    const tessere = el('ol', 'll-tiles');
    const didascalia = el('p', 'll-tiles__caption');
    didascalia.setAttribute('aria-live', 'polite');
    const tragBox = el('div', 'flex flex-wrap gap-2');
    const actions = el('div', 'flex flex-wrap gap-2');
    actions.append(
      btn('Resoconto', BTN, () => { const s = S().summary(); if (s) openResoconto({ id: s.id }); }),
      btn('Concludi', BTN, () => { const s = S().summary(); if (s) openResoconto({ id: s.id, ending: true }); }));
    const actions2 = el('div', 'flex flex-wrap gap-1');
    actions2.append(
      btn('Titolo e obiettivo', BTN_SOFT, () => { const s = S().summary(); if (s) startDialog({ edit: s.id }); }),
      btn('Nuova sessione', BTN_SOFT, () => startDialog()));
    ses.append(title, meta, goal, tessere, didascalia, tragBox, actions, actions2);

    const othersBox = el('div', 'space-y-1.5 pt-2 border-t border-slate-200');
    othersBox.appendChild(el('h3', 'text-[11px] font-bold text-slate-500', 'Altre sessioni su questo dispositivo'));
    const others = el('ul', 'space-y-1.5');
    othersBox.appendChild(others);
    const note = el('p', 'text-[11px] text-slate-500 leading-snug',
      'Le sessioni si cancellano da sole 4 ore dopo l\'ultima attività. Se più persone usano questo computer, scarica il resoconto e concludi la sessione prima di lasciare il posto.');
    root.append(noSes, ses, othersBox, note);

    let othersSig = null;
    function renderOthers() {
      const altre = S().list().filter(x => !x.inQuestaScheda);
      const sig = altre.map(x => [x.id, x.status, x.total, x.certDownloaded].join('|')).join(';');
      othersBox.hidden = altre.length === 0;
      if (sig === othersSig) return;
      othersSig = sig;
      others.textContent = '';
      altre.forEach(function (x) {
        const li = el('li', 'text-xs text-slate-700 space-y-1');
        li.appendChild(el('div', 'font-semibold', etichetta(x) + ' · ' + plural(x.total, 'prova', 'prove')));
        const r = el('div', 'flex flex-wrap items-center gap-2');
        r.appendChild(el('span', 'text-slate-500', x.status === 'conclusa' ? 'conclusa' : x.status === 'in pausa' ? 'in pausa' : 'attiva in un\'altra scheda'));
        if (x.status !== 'conclusa') r.appendChild(btn(x.status === 'in pausa' ? 'Riprendila' : 'Passa a questa', BTN_SOFT, () => S().switchTo(x.id)));
        r.appendChild(btn('Resoconto', BTN_SOFT, () => openResoconto({ id: x.id })));
        li.appendChild(r);
        others.appendChild(li);
      });
    }
    function update() {
      const s = S().summary();
      noSes.hidden = !!s; ses.hidden = !s;
      if (s) {
        title.textContent = etichetta(s);
        meta.textContent = riga(s);
        const g = S().goalStatus(s);
        goal.textContent = g.text ? 'Obiettivo: ' + g.text + (g.reached ? ', raggiunto!' : '.') : 'Allenamento libero.';
        goal.hidden = false;
        disegnaTessere(s, tessere, didascalia);
        // Traguardi: si ricalcolano dagli schemi, quindi non si perdono
        const sig = S().traguardi().map(t => t.app + '|' + t.fascia).join(';');
        if (tragBox.dataset.sig !== sig) {
          tragBox.dataset.sig = sig;
          tragBox.textContent = '';
          S().traguardi().forEach(t => tragBox.appendChild(btn('★ Traguardo ' + t.fasciaNome + ': ' + t.appTitle.replace(/:.*$/, ''), BTN, () => openTraguardo({ app: t.app, fascia: t.fascia }))));
        }
      }
      renderOthers();
    }
    document.addEventListener('logicalab:session', update);
    document.addEventListener('logicalab:schema', update);     // prova appena conclusa / prova nuova aperta: la tessera dopo cambia stato
    setInterval(update, 30000);
    update();
  }

  /* ---------- Resoconto di allenamento: anteprima su canvas e PNG ---------- */
  const W = 1754, H = 1240;
  function dateText(ts) { return new Date(ts).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' }); }
  /* Il nome del grado di difficoltà (Passeggiata, Sfida…): viene dalla scala comune (nucleo), se l'app e il livello sono noti */
  function grado(appId, livello) {
    try {
      const L = LogicaLab.levels, app = (LogicaLab.apps || []).filter(a => a.id === appId)[0];
      const f = L.fascia(L.fasciaDiLivello(app, livello));
      if (f) return f.nome;
    } catch (e) { /* ripiega sul testo semplice */ }
    return String(livello);
  }
  function bodyLines(sum, pair) {
    if (!sum || sum.total === 0) return [verbo(pair, 'ha iniziato il suo', 'hanno iniziato il loro') + ' allenamento sui circuiti'];
    const n = sum.total;
    const out = [];
    const sfide = n === 1 ? '1 prova esaminata' : n + ' prove esaminate';
    if (sum.single) {
      const levels = Object.keys(sum.single.levels);
      out.push(verbo(pair, 'ha lavorato', 'hanno lavorato') + ' su «' + sum.single.title + '»');
      out.push('con ' + sfide + (levels.length === 1 ? ', grado di difficoltà ' + grado(sum.single.app, levels[0])
        : ' (' + levels.map(k => grado(sum.single.app, k) + ': ' + sum.single.levels[k]).join(', ') + ')'));
    } else {
      out.push(verbo(pair, 'ha svolto', 'hanno svolto') + ' un allenamento sui circuiti con ' + sum.apps.length + ' attività diverse');
      sum.apps.slice(0, 3).forEach(a => out.push('«' + a.title + '»: ' + a.tried + (a.tried === 1 ? ' prova' : ' prove')));
    }
    if (sum.activeMs >= 5 * 60000) out.push('per ' + S().approxText(sum.activeMs));
    return out;
  }
  function centered(ctx, text, y, size, weight, color, maxWidth) {
    let s = size;
    ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    do { ctx.font = weight + ' ' + s + 'px Inter, system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif'; s -= 2; }
    while (ctx.measureText(text).width > maxWidth && s > 16);
    ctx.fillText(text, W / 2, y);
  }
  function drawResoconto(canvas, data) {
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#4f46e5'; ctx.lineWidth = 14; ctx.strokeRect(50, 50, W - 100, H - 100);
    ctx.strokeStyle = '#c7d2fe'; ctx.lineWidth = 4; ctx.strokeRect(80, 80, W - 160, H - 160);
    centered(ctx, '◆  SUITE CIRCUITI  ◆', 250, 46, '700', '#4f46e5', 1200);
    centered(ctx, 'Resoconto di allenamento', 380, 100, '700', '#0f172a', 1400);
    centered(ctx, 'con questo resoconto si ricorda che', 490, 44, '400', '#64748b', 1200);
    const name = (data.name || '').trim() || '………………………………';
    centered(ctx, name, 640, 110, '700', '#3730a3', 1300);
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(400, 680); ctx.lineTo(W - 400, 680); ctx.stroke();
    const sum = data.summary;
    const title = sum && sum.title ? sum.title.trim() : '';
    if (title) centered(ctx, '«' + title + '»', 735, 38, '400', '#64748b', 1200);
    const dy = title ? 30 : 0;
    bodyLines(sum, data.pair).forEach((line, i) => centered(ctx, line, 780 + dy + i * 62, 46, '400', '#0f172a', 1350));
    centered(ctx, '★  ★  ★', 1085, 50, '400', '#b45309', 600);
    centered(ctx, sum ? 'Sessione del ' + dateText(sum.startedAt) : dateText(Date.now()), 1140, 36, '400', '#64748b', 900);
  }
  function download(blob, filename) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function openResoconto(opts) {
    opts = opts || {};
    const cur = S().summary();
    const id = opts.id || (cur ? cur.id : null);
    const sum = () => (id ? S().summary(id) : S().summary());
    const quem = () => (id ? S().summary(id) : S().getWho()) || {};
    const info = { name: quem().name || '', pair: !!(quem().pair || quem().plural), summary: sum() };

    const wrap = el('div', 'space-y-4');
    const who = whoBlock({ idp: 'cert', legend: 'Nome da scrivere sul resoconto', value: id ? (S().summary(id) || {}).who : S().getWho(), onChange: w => {
      S().setWho(w, id || undefined);
      redraw();
    } });
    const canvas = el('canvas', 'w-full h-auto rounded-xl border border-slate-200');
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Anteprima del resoconto');
    const row = el('div', 'flex flex-wrap gap-2');
    const bPng = btn('Scarica PNG', BTN_MAIN, () => { canvas.toBlob(b => download(b, 'resoconto-suite-circuiti.png'), 'image/png'); scaricato(); });
    row.appendChild(bPng);
    wrap.append(who.el, canvas, row);

    let dlg;
    let refreshEnd = function () {};
    const s0 = sum();
    if (opts.ending && s0) {
      const endNote = el('p', 'text-[11px] text-slate-500');
      const bEnd = el('button', BTN);
      bEnd.type = 'button';
      bEnd.addEventListener('click', () => { S().conclude(id); dlg.close(); });
      refreshEnd = function () {
        const s = sum();
        const done = s && s.certDownloaded;
        endNote.textContent = done
          ? 'Hai scaricato il resoconto: puoi concludere la sessione.'
          : 'Non hai ancora scaricato il resoconto. Dopo la conclusione resta disponibile per 4 ore, fino alle ' +
            S().clockText(Date.now() + 4 * 60 * 60 * 1000) + '; poi la sessione si cancella.';
        bEnd.textContent = done ? 'Concludi la sessione' : 'Concludi senza scaricare';
        bEnd.className = done ? BTN_MAIN : BTN;
      };
      wrap.append(endNote, bEnd);
    } else if (s0 && s0.status === 'conclusa') {
      wrap.appendChild(el('p', 'text-[11px] text-slate-500', 'Sessione conclusa: il resoconto resta disponibile fino alle ' + S().clockText(s0.expiresAt) + '.'));
    }
    function redraw() { const q = quem(); info.name = q.name || ''; info.pair = !!(q.pair || q.plural); info.summary = sum(); drawResoconto(canvas, info); }
    function scaricato() { if (id) S().markCertDownloaded(id); refreshEnd(); }
    dlg = modal('Il tuo resoconto', wrap, true);
    refreshEnd();
    redraw();
  }

  /* ---------- Traguardo: foglio dorato (viola per Maestro) ---------- */
  function drawTraguardo(canvas, data) {
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    const t = data.traguardo || {};
    const maestro = t.fascia === 'maestro';
    const C = maestro
      ? { sfondo: '#faf7ff', cornice: '#5b2fa0', filetto: '#d9c3ff', marchio: '#5b2fa0', stelle: '#b45309', nome: '#5b2fa0', riga: '#d9c3ff' }
      : { sfondo: '#fffdf5', cornice: '#b45309', filetto: '#f2d27a', marchio: '#8a5200', stelle: '#b45309', nome: '#8a5200', riga: '#ead9a8' };
    ctx.fillStyle = C.sfondo; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = C.cornice; ctx.lineWidth = maestro ? 22 : 14; ctx.strokeRect(50, 50, W - 100, H - 100);
    ctx.strokeStyle = C.filetto; ctx.lineWidth = 4; ctx.strokeRect(80, 80, W - 160, H - 160);
    if (maestro) { ctx.strokeStyle = C.stelle; ctx.lineWidth = 3; ctx.strokeRect(104, 104, W - 208, H - 208); }
    centered(ctx, '◆  SUITE CIRCUITI  ◆', 250, 46, '700', C.marchio, 1200);
    centered(ctx, 'Traguardo ' + (t.fasciaNome || ''), 390, 120, '700', '#0f172a', 1400);
    centered(ctx, maestro ? '★  ★  ★  ★  ★' : '★  ★  ★', 490, 56, '400', C.stelle, 800);
    const name = (data.name || '').trim() || '………………………………';
    centered(ctx, name, 640, 110, '700', C.nome, 1300);
    ctx.strokeStyle = C.riga; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(400, 680); ctx.lineTo(W - 400, 680); ctx.stroke();
    centered(ctx, verbo(data.pair, 'ha raggiunto', 'hanno raggiunto') + ' il Traguardo ' + (t.fasciaNome || ''), 780, 50, '400', '#0f172a', 1350);
    centered(ctx, 'in «' + (t.appTitle || '') + '»', 850, 50, '400', '#0f172a', 1350);
    centered(ctx, 'risolvendo con sicurezza la maggior parte delle ultime prove', 940, 38, '400', '#64748b', 1350);
    centered(ctx, dateText(t.at || Date.now()), 1140, 36, '400', '#64748b', 900);
  }

  function openTraguardo(opts) {
    const sid = opts.id || ((S().summary() || {}).id);
    const t = S().traguardi(sid).filter(x => x.app === opts.app && x.fascia === opts.fascia)[0];
    if (!t) return;
    const sum = sid ? S().summary(sid) : null;
    const quem = () => (sid ? S().summary(sid) : S().getWho()) || {};
    const info = { name: quem().name || '', pair: !!(quem().pair || quem().plural), traguardo: t };
    const wrap = el('div', 'space-y-4');
    const who = whoBlock({ idp: 'trag', legend: 'Nome da scrivere sul Traguardo', value: sum ? sum.who : S().getWho(), onChange: w => {
      S().setWho(w, sid || undefined);
      redraw();
    } });
    const canvas = el('canvas', 'w-full h-auto rounded-xl border border-slate-200');
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Anteprima del Traguardo');
    const base = 'traguardo-' + t.fascia + '-' + t.app;
    wrap.append(who.el, canvas,
      btn('Scarica PNG', BTN_MAIN, () => canvas.toBlob(b => download(b, base + '.png'), 'image/png')));
    function redraw() { const q = quem(); info.name = q.name || ''; info.pair = !!(q.pair || q.plural); drawTraguardo(canvas, info); }
    modal('Il tuo Traguardo', wrap, true);
    redraw();
  }

  /* ---------- Fine del livello: nessun attestato, si sceglie come continuare ---------- */
  function levelEnd(o) {
    const wrap = el('div', 'space-y-4');
    wrap.appendChild(el('p', 'text-sm text-slate-700 leading-relaxed',
      'Hai esaminato tutte le ' + o.total + ' prove del grado di difficoltà ' + o.title + ': ' + o.solved + (o.solved === 1 ? ' risolta' : ' risolte') + '. Come vuoi continuare?'));
    const col = el('div', 'flex flex-col gap-2 items-stretch');
    let dlg;
    const act = (fn) => () => { dlg.close(); fn(); };
    col.appendChild(btn('Altre prove di questo grado di difficoltà', BTN_MAIN, act(o.again)));
    (o.levels || []).forEach(l => col.appendChild(btn('Provo il grado ' + l.title, BTN, act(() => o.go(l.n)))));
    col.appendChild(btn('Scarica il resoconto', BTN, () => openResoconto({})));
    wrap.appendChild(col);
    dlg = modal('Grado di difficoltà completato', wrap);
  }

  return { startDialog, mountPanel, initBanner, openResoconto, openTraguardo, levelEnd, renderLine: riga, whoBlock };
})();
