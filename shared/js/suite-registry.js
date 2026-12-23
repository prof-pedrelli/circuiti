/* Suite Circuiti – registro delle app per le sessioni (nucleo comune: shared/core/session.js).
   `fasce` dice quale livello di ogni app corrisponde a Passeggiata (id 'base'), Sfida ('intermedio'), Impresa ('avanzato') e Leggenda ('maestro', dove c'è).
   Chiavi e identificatori restano quelli di sempre: cambiano solo i nomi che si leggono (scala comune in shared/core/levels.js).
   Gli identificatori dei livelli sono i numeri come testo ('1', '2', ...), gli stessi che il guscio passa a `record()`.
   Gli `id` sono quelli di `APP.id` in apps/<app>/app.js. */
window.LogicaLab = window.LogicaLab || {};

LogicaLab.apps = [
  {
    id: 'trainer',
    title: 'Breadboard Trainer',
    fasce: {
      base: { livello: '1', significato: '1–2 fili blu · 1 resistenza' },
      intermedio: { livello: '2', significato: '2–4 fili blu · 1–2 resistenze' },
      avanzato: { livello: '3', significato: '4–5 fili blu · 2–3 resistenze' }
    }
  },
  {
    id: 'connector',
    title: 'Breadboard Connector',
    fasce: {
      base: { livello: '1', significato: '1–2 collegamenti blu già presenti' },
      intermedio: { livello: '2', significato: '3–4 collegamenti blu, percorsi multi-tratto' },
      avanzato: { livello: '3', significato: '5–6 collegamenti blu, reti articolate' },
      maestro: { livello: '4', significato: 'Due fili verdi e nodi intermedi' }
    }
  }
];

/* Le parole che il nucleo comune (session.js, tiles-core.js, messages.js) legge da qui. Come in Logica Lab, ciò che si conta è la
   «prova» (un esercizio da fare): «Sfida» è il nome di un grado di difficoltà, quindi non si usa per le prove.
   Senza questo oggetto il nucleo direbbe «schema/schemi». I testi sono gli stessi di Logica Lab (shared/js/session-text.js). */
LogicaLab.lessico = {
  conta: n => n + (n === 1 ? ' prova' : ' prove'),
  fatte: n => n + (n === 1 ? ' prova fatta' : ' prove fatte'),
  messaggi: {
    'suggerisci-su': {
      guidata: 'Le ultime prove di {fascia} ti sono andate bene. Ti va di provare {prossima}?',
      libera:  'Le ultime prove di {fascia} sono andate bene. Se vuoi, c\u2019è anche {prossima}.'
    },
    'maestro-benvenuto': {
      guidata: 'Benvenuto nella Leggenda! Qui ti aspettano prove più grandi e più impegnative: prenditi tutto il tempo che ti serve.',
      libera:  'Benvenuto nella Leggenda: prove più grandi e impegnative. Nessuna fretta.'
    }
  },
  elementi: { 'schemi-avanzato': 'risolvere qualche prova in più al grado di difficoltà Impresa' }
};
