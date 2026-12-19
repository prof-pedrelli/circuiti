/* Suite Circuiti – registro delle app per le sessioni (nucleo comune: shared/core/session.js).
   `fasce` dice quale livello di ogni app corrisponde a Base, Intermedio, Avanzato (e Maestro, dove c'è).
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
