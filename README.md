# Circuiti

Suite di web app per allenarsi sui concetti base dei circuiti elettrici (breadboard inclusa). Pensata per ragazzi delle scuole medie. HTML + CSS + JavaScript classici, nessuna dipendenza.

## Struttura

- `index.html` – home della suite (legge `apps.json`)
- `apps.json` – elenco delle app (id, titolo, descrizione, stato `existing`/`todo`)
- `shared/css` – colori e componenti comuni (`tokens.css`, `components.css`)
- `shared/js` – moduli comuni: `progress.js` (progressi), `feedback.js` (messaggi gentili), `ui.js` (header, barra livelli, caricamento JSON)
- `apps/_template` – modello da copiare per una nuova app
- `apps/NN-nome` – una cartella per app (`index.html`, `style.css`, `app.js`, `levels.json`)

## Percorso

1. Circuito semplice *(esistente, da caricare)*
2. Componenti base *(esistente, da caricare)*
3. La breadboard
4. LED e resistore su breadboard
5. Serie e parallelo
6. Legge di Ohm
7. Leggere gli schemi
8. Trova l'errore

## Linee guida di progettazione

- Nessun timer, nessun punteggio negativo, nessun rosso: gli errori sono "riprova" in arancione.
- Livelli a difficoltà crescente, sbloccati in sequenza; sempre rigiocabili.
- Suggerimento sempre disponibile.
- Stesso aspetto (token CSS) e stessi moduli JS in tutte le app, così sembrano un unico set.

## Aggiungere un'app

1. Copia `apps/_template` in `apps/NN-nome`.
2. Imposta `APP_ID` in `app.js` e titolo/livelli in `levels.json`.
3. Aggiungi la voce in `apps.json`.

## Provarla in locale

`levels.json` e i moduli usano `fetch`/ES modules, quindi serve un server: `python3 -m http.server` e apri `http://localhost:8000`. Su Netlify funziona direttamente (nessuna build).
