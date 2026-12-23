/* Tema e finestra «Personalizza» di Circuiti (solo stile: niente accessibilità né difficoltà).
   Script classico da mettere nel <head>, così il tema è applicato al primo disegno.
   I computer sono condivisi: la scelta torna Chiaro dopo 4 ore senza usare le app.
   Per aggiungere una scheda: Temi.aggiungiScheda({ id, titolo, crea })   // crea() restituisce un nodo */
window.Temi = (function () {
  'use strict';
  const KEY = 'circuit_suite_theme_v1';
  const TEMI = [['chiaro', 'Chiaro'], ['scuro', 'Scuro'], ['caldo', 'Caldo']];
  const DURATA = 4 * 60 * 60 * 1000;
  const COLORI = ['sfondo', 'riquadri', 'testo', 'pulsanti', 'accento'];
  const schede = [];

  function salvato() {
    let t = null;
    try { t = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* ignora */ }
    return t && TEMI.some(x => x[0] === t.id) && Date.now() - t.at <= DURATA ? t.id : null;
  }
  const get = () => salvato() || 'chiaro';
  function scrivi(id) { try { localStorage.setItem(KEY, JSON.stringify({ id: id, at: Date.now() })); } catch (e) { /* ignora */ } }
  function applica() { document.documentElement.dataset.tema = get(); }
  function set(id) {
    if (!TEMI.some(x => x[0] === id)) return;
    scrivi(id);
    document.documentElement.dataset.tema = id;
  }
  /* Finché si usa l'app il tema resta; se è scaduto la pagina torna Chiaro. */
  let ultimoUso = 0;
  function uso() {
    if (Date.now() - ultimoUso < 60000) return;
    ultimoUso = Date.now();
    const t = salvato();
    if (t) scrivi(t);
    else {
      try { localStorage.removeItem(KEY); } catch (e) { /* ignora */ }
      applica();
    }
  }

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function aggiungiScheda(s) { schede.push(s); }

  /* La schermata di esempio: titolo, schema, pulsante e avanzamento. È solo un disegno. */
  function esempio() {
    const box = el('div', 'tema-esempio tema-campione');
    box.setAttribute('role', 'img');
    const testa = el('strong', '', 'Circuiti');
    testa.prepend(el('span', 'tema-logo', '⚡'));
    const card = el('div', 'tema-riquadro');
    const fori = el('div', 'tema-fori');
    for (let i = 0; i < 18; i++) fori.appendChild(el('span'));
    const avanti = el('div', 'tema-avanzamento');
    [['fatta', '✓'], ['fatta', '✓'], ['ora', '▶'], ['', ''], ['', '']].forEach(x => avanti.appendChild(el('span', x[0], x[1])));
    card.append(el('strong', '', 'Collega i due punti'), fori, el('span', 'tema-bottone', 'Verifica'), avanti);
    box.append(testa, card);
    return box;
  }

  function aspetto() {
    const wrap = el('div');
    wrap.appendChild(el('p', 'tema-nota', 'Scegli un tema: cambia subito. In ogni fila i colori sono, in ordine: ' + COLORI.join(', ') + '.'));
    if (document.documentElement.classList.contains('suite-high-contrast')) {
      wrap.appendChild(el('p', 'tema-nota', 'È acceso «Alto contrasto» (in Impostazioni): il tema scelto si vedrà sulla pagina quando lo spegni.'));
    }
    const riga = el('div', 'tema-aspetto');
    const scelte = el('fieldset', 'tema-scelte');
    scelte.setAttribute('aria-label', 'Tema');
    const prova = esempio();
    function mostra(id, nome) {
      prova.dataset.tema = id;
      prova.setAttribute('aria-label', 'Schermata di esempio con il tema ' + nome);
    }
    TEMI.forEach(function (t) {
      const id = t[0], nome = t[1];
      const lab = el('label', 'tema-scelta');
      const r = el('input');
      r.type = 'radio'; r.name = 'tema'; r.value = id; r.checked = get() === id;
      r.addEventListener('change', () => { set(id); mostra(id, nome); });
      const fila = el('span', 'tema-tessere tema-campione');
      fila.dataset.tema = id;
      fila.setAttribute('aria-hidden', 'true');
      COLORI.forEach(function (c) {
        const q = el('span', 'tema-tessera');
        q.style.background = 'var(--tema-' + c + ')';
        q.title = c;
        fila.appendChild(q);
      });
      lab.append(r, document.createTextNode(nome), fila);
      scelte.appendChild(lab);
      if (r.checked) mostra(id, nome);
    });
    riga.append(scelte, prova);
    wrap.appendChild(riga);
    return wrap;
  }
  aggiungiScheda({ id: 'aspetto', titolo: 'Aspetto', crea: aspetto });

  function open() {
    applica();
    const dlg = el('dialog', 'tema-finestra');
    dlg.setAttribute('aria-labelledby', 'tema-titolo');
    dlg.setAttribute('data-suite-modal', '');       // il guscio non usa Invio finché la finestra è aperta
    const testa = el('div', 'tema-testa');
    const titolo = el('h2', '', 'Personalizza');
    titolo.id = 'tema-titolo';
    const x = el('button', 'tema-x', '✕');
    x.type = 'button';
    x.setAttribute('aria-label', 'Chiudi');
    testa.append(titolo, x);
    const barra = el('div', 'tema-schede');
    barra.setAttribute('role', 'tablist');
    dlg.append(testa, barra);
    const pannelli = schede.map(function (s) {
      const b = el('button', 'tema-scheda', s.titolo);
      b.type = 'button';
      b.setAttribute('role', 'tab');
      const pane = el('div');
      pane.setAttribute('role', 'tabpanel');
      pane.appendChild(s.crea());
      b.addEventListener('click', () => scegli(b));
      barra.appendChild(b);
      dlg.appendChild(pane);
      return { b: b, pane: pane };
    });
    function scegli(b) {
      pannelli.forEach(p => {
        p.b.setAttribute('aria-selected', p.b === b ? 'true' : 'false');
        p.pane.hidden = p.b !== b;
      });
    }
    scegli(pannelli[0].b);
    const piede = el('div', 'tema-piede');
    const chiudi = el('button', 'tema-chiudi', 'Chiudi');
    chiudi.type = 'button';
    piede.appendChild(chiudi);
    dlg.appendChild(piede);
    [x, chiudi].forEach(b => b.addEventListener('click', () => dlg.close()));
    dlg.addEventListener('close', () => dlg.remove());
    document.body.appendChild(dlg);
    dlg.showModal();
    return dlg;
  }

  uso();
  applica();
  ['pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, uso, { passive: true }));
  window.addEventListener('storage', e => { if (e.key === KEY) applica(); });

  return { TEMI, get, set, open, aggiungiScheda };
})();
