/* Suite Circuiti – livello suggerito (Tailwind). Stesse regole di Logica Lab (fasce, soglie, messaggi in shared/core).
   - checkChoice(n): avviso gentile quando si sceglie un livello più alto di quello suggerito (una volta per sessione
     e per fascia). Il livello parte comunque: i livelli non si bloccano mai.
   - afterAnswer(): dopo la risposta, annuncia un Traguardo appena ottenuto e, se serve, suggerisce di provare un livello
     più alto o più facile, con un pulsante. Decide sempre lo studente.
   Il guscio (suite-shell.js) chiama init(), checkChoice(), afterAnswer() e clear(). */
window.LogicaLab = window.LogicaLab || {};

LogicaLab.levelHints = (function () {
  const KEY = 'logicalab.hints.v1';
  let cfg = null, app = null, memo = { warned: {}, suggested: {}, traguardi: {} };

  const S = () => LogicaLab.session, L = () => LogicaLab.levels, M = () => LogicaLab.messages;
  function salva() { try { sessionStorage.setItem(KEY, JSON.stringify(memo)); } catch (e) { /* ignora */ } }
  function sessioneId() { const s = S().summary(); return s ? s.id : '-'; }
  function el(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; }
  const BTN = 'px-3 py-1.5 rounded-lg border border-indigo-300 bg-white text-indigo-900 text-xs font-bold hover:bg-indigo-100 transition';
  const BTN_SOFT = 'px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-indigo-100 transition';

  function init(c) {
    cfg = c;
    app = (LogicaLab.apps || []).filter(a => a.id === c.appId)[0] || null;
    try { memo = Object.assign(memo, JSON.parse(sessionStorage.getItem(KEY)) || {}); } catch (e) { /* ignora */ }
  }
  function ok() { return Boolean(cfg && app && app.fasce && S() && L() && M()); }

  /* «Intermedio (Avventuriero)»: la fascia comune e il nome che ha in questa app (se è diverso) */
  function etichetta(fasciaId) {
    const f = L().fascia(fasciaId);
    if (!f) return '';
    const n = cfg.levelName(Number(L().livelloDiFascia(app, fasciaId)));
    return n && n !== f.nome ? f.nome + ' (' + n + ')' : f.nome;
  }
  function box(testo, azione, extraCls) {
    const b = el('div', 'rounded-2xl border border-indigo-200 bg-indigo-50/90 p-3 text-xs text-indigo-950 space-y-2 ' + (extraCls || ''));
    b.setAttribute('role', 'status');
    b.appendChild(el('p', 'leading-relaxed', testo));
    const row = el('div', 'flex flex-wrap gap-2');
    if (azione) {
      const a = el('button', BTN, azione.testo); a.type = 'button';
      a.addEventListener('click', azione.fai); row.appendChild(a);
    }
    b.appendChild(row);
    return { box: b, row: row };
  }

  /* ---------- Maestro: l'unico livello che si apre con un patto (regole in shared/core/levels.js) ---------- */
  function maestroLevel() { return ok() ? L().livelloDiFascia(app, 'maestro') : null; }
  function isMaestro(n) { const m = maestroLevel(); return Boolean(m) && String(n) === String(m); }
  function isLocked(n) { return isMaestro(n) && S().maestroMancano(cfg.appId).length > 0; }
  function scegliObiettivo() { const s = S().summary(); LogicaLab.sessionUI.startDialog(s ? { edit: s.id } : undefined); }

  function noteBox(testo, azione, extraCls) {
    const holder = document.getElementById('level-note');
    if (!holder) return;
    holder.textContent = '';
    const b = box(testo, azione, extraCls);
    const okBtn = el('button', BTN_SOFT, 'Ho capito'); okBtn.type = 'button';
    okBtn.addEventListener('click', () => { holder.textContent = ''; });
    b.row.appendChild(okBtn);
    holder.appendChild(b.box);
  }

  /* Prima di cambiare livello: si può entrare? Per Maestro con il patto incompleto no, e una nota dice che cosa manca. */
  function canEnter(n) {
    if (!ok() || !isMaestro(n)) return true;
    const mancano = S().maestroMancano(cfg.appId);
    if (!mancano.length) return true;
    noteBox(M().say('maestro-manca', S().tone(), { mancano: mancano }),
      mancano.indexOf('obiettivo') >= 0 ? { testo: 'Scegli un obiettivo', fai: scegliObiettivo } : null);
    return false;
  }
  /* Dopo il via libera: benvenuto in Maestro, oppure l'avviso gentile del livello forzato. */
  function announce(n) {
    if (!ok()) return;
    if (isMaestro(n)) noteBox(M().say('maestro-benvenuto', S().tone()), null, 'maestro-in');
    else checkChoice(n);
  }

  /* ---------- Avviso gentile quando si sceglie un livello più alto di quello suggerito ---------- */
  function checkChoice(levelNum) {
    const holder = document.getElementById('level-note');
    if (!holder) return;
    holder.textContent = '';
    if (!ok()) return;
    const c = S().levelCheck(cfg.appId, String(levelNum));
    if (!c.forzato || !c.fascia || !c.suggerita) return;
    const k = sessioneId() + '|' + cfg.appId + '|' + c.fascia;
    if (memo.warned[k]) return;
    memo.warned[k] = 1; salva();
    const b = box(M().say('livello-forzato', S().tone(), { fascia: etichetta(c.fascia), consigliata: etichetta(c.suggerita) }));
    const okBtn = el('button', BTN_SOFT, 'Ho capito'); okBtn.type = 'button';
    okBtn.addEventListener('click', () => { holder.textContent = ''; });
    b.row.appendChild(okBtn);
    holder.appendChild(b.box);
  }

  /* ---------- Dopo la risposta: Traguardo e suggerimento ---------- */
  function clear() { const h = document.getElementById('level-hint-box'); if (h) { h.textContent = ''; delete h.dataset.n; } }

  function afterAnswer() {
    const holder = document.getElementById('level-hint-box');
    if (!holder || !ok()) return;
    // Il guscio ridisegna il messaggio più volte per la stessa risposta: i suggerimenti si calcolano una volta sola.
    const n = String((S().summary() || {}).total || 0);
    if (holder.dataset.n === n) return;
    holder.dataset.n = n;
    holder.textContent = '';
    const sid = sessioneId();

    const nuovo = S().traguardi().filter(t => t.app === cfg.appId && !memo.traguardi[sid + '|' + t.app + '|' + t.fascia])[0];
    if (nuovo) {
      memo.traguardi[sid + '|' + nuovo.app + '|' + nuovo.fascia] = 1; salva();
      const b = box(M().say('traguardo-raggiunto', S().tone(), { traguardo: nuovo.fasciaNome + ': ' + nuovo.appTitle.replace(/:.*$/, '') }),
        { testo: 'Scarica il Traguardo', fai: () => LogicaLab.sessionUI.openTraguardo({ app: nuovo.app, fascia: nuovo.fascia }) });
      holder.appendChild(b.box);
    }

    const info = S().levelInfo(cfg.appId);
    if (!info.fascia || !info.suggerimento) { delete memo.suggested[cfg.appId]; salva(); return; }
    const k = sid + '|' + info.fascia + '|' + info.suggerimento;
    if (memo.suggested[cfg.appId] === k) return;           // già detto: non si ripete finché non cambia la situazione
    const su = info.suggerimento === 'su';
    const dest = su ? L().successiva(info.fascia) : L().precedente(info.fascia);
    const livello = dest && L().livelloDiFascia(app, dest.id);
    if (!livello) return;
    memo.suggested[cfg.appId] = k; salva();
    const testo = su
      ? M().say('suggerisci-su', S().tone(), { fascia: etichetta(info.fascia), prossima: etichetta(dest.id) })
      : M().say('suggerisci-giu', S().tone(), { precedente: etichetta(dest.id) });
    const b = box(testo, { testo: su ? 'Provalo' : 'Passa a ' + dest.nome, fai: () => cfg.goTo(Number(livello)) });
    holder.appendChild(b.box);
  }

  return { init: init, checkChoice: checkChoice, canEnter: canEnter, announce: announce, isLocked: isLocked, afterAnswer: afterAnswer, clear: clear };
})();
