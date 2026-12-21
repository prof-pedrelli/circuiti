# Circuiti

Suite di web app per allenarsi sui concetti base dei circuiti elettrici (breadboard inclusa). Pensata per ragazzi delle scuole medie. HTML + CSS + JavaScript classici, nessuna dipendenza.

**Sito pubblicato:** https://prof-pedrelli.github.io/circuiti/

## Struttura

- `index.html` – home della suite (legge `apps.json`)
- `.nojekyll` – file vuoto: GitHub Pages pubblica la cartella così com'è, senza Jekyll (serve per `apps/_template`)
- `apps.json` – elenco delle app (id, titolo, descrizione, stato `existing`/`todo`)
- `shared/css` – colori e componenti comuni (`tokens.css`, `components.css`)
- `shared/js` – moduli comuni: `settings.js` (impostazioni di suite, compatibili con le app esistenti), `progress.js` (progressi), `feedback.js` (messaggi gentili), `ui.js` (header, barra livelli, caricamento JSON)
- `apps/_template` – modello da copiare per una nuova app
- `apps/NN-nome` – una cartella per app (`index.html`, `style.css`, `app.js`, `levels.json`)

## Percorso

1. Breadboard Trainer *(esistente)*
2. Breadboard Connector *(esistente)*
3. Circuito semplice
4. Componenti base
5. LED e resistore su breadboard
6. Serie e parallelo
7. Legge di Ohm
8. Leggere gli schemi
9. Trova l'errore

## Linee guida di progettazione

- Nessun timer, nessun punteggio negativo, nessun rosso: gli errori sono "riprova" in arancione.
- Sessioni di allenamento (obiettivo, 4 ore, Resoconto di allenamento): modello nel nucleo comune (`shared/core/session.js`, copiato da Logica Lab), interfaccia in `shared/js/session-ui.js`, registro delle app in `shared/js/suite-registry.js`.
- **Nucleo allineato a Logica Lab 1.27.1** (`node tools/sync-core.js` da Logica Lab): `session.js` ha ora anche la **pausa** (`pause()`, campi `pausedAt` e `pauses`; iniziare o riprendere una sessione mette in pausa quella attiva della stessa scheda), `messages.js` e `tiles-core.js` accettano un lessico opzionale (`LogicaLab.lessico`) che qui non c'è: Circuiti continua a dire «schemi». L'interfaccia di Circuiti non è cambiata (non ha ancora il pulsante «Metti in pausa»: la pausa automatica dopo 40 minuti e il riquadro «Hai una sessione in pausa» funzionano come prima). Solo le app 01 e 02 usano il nucleo.
- **Chi si allena** (uno studente o una coppia): i nomi appartengono alla sessione e spariscono con lei (nel nucleo: `getWho()`, `setWho()`, campi `pair`, `names`, `name`). Il blocco con la scelta «Uno studente / Una coppia» e i due campi è `LogicaLab.sessionUI.whoBlock` (`session-ui.js`); lo usano la finestra «Inizia una sessione», il Resoconto, il Traguardo e la scheda «Chi si allena» delle impostazioni di suite (`suite-shell.js`, contenitore `#set-who`). Per una coppia il Resoconto e i Traguardi scrivono al plurale. Il vecchio nome fisso nelle impostazioni (`studentName`) non c'è più: se è rimasto nel dispositivo, viene tolto al primo caricamento.
- Livello suggerito (`shared/js/level-hints.js`, regole e messaggi del nucleo comune): avviso gentile se si sceglie un livello più alto di quello suggerito e, dopo una risposta, invito a provare un livello più alto o più facile. I **Traguardi** (4 sfide su 5 consecutive risolte in una fascia) sostituiscono gli attestati di livello e il Diploma finale; a fine livello una finestra chiede come continuare.
- **Maestro** (livello 4 di Connector, fascia `maestro` in `shared/js/suite-registry.js`) è l'unico livello che si apre con un patto: una sessione con obiettivo raggiunto, 10 sfide Avanzato risolte, un obiettivo nella sessione di questa scheda (`maestroMancano`, nel nucleo comune). Se manca qualcosa, una nota lo spiega con il pulsante «Scegli un obiettivo»; quando è aperto compare un benvenuto con una comparsa morbida. Il Trainer non ha Maestro.
- Livelli a difficoltà crescente, sempre aperti (si sceglie dove andare) e sempre rigiocabili.
- Suggerimento sempre disponibile.
- Stesso aspetto (token CSS) e stessi moduli JS in tutte le app, così sembrano un unico set.

## Aggiungere un'app

1. Copia `apps/_template` in `apps/NN-nome`.
2. Imposta `APP_ID` in `app.js` e titolo/livelli in `levels.json`.
3. Aggiungi la voce in `apps.json`.

## Pubblicazione

Sito statico, nessun build: il CSS compilato (`shared/css/tailwind.css`) e i font sono già nel repo. Tutti i percorsi sono relativi, quindi funziona anche in una sottocartella come `/circuiti/`: non scrivere percorsi che iniziano con `/`.

**GitHub Pages:** Settings → Pages → Source «Deploy from a branch», ramo `main`, cartella `/ (root)`. Si aggiorna da solo a ogni merge su `main`.

Sessioni e impostazioni stanno nel `localStorage` del browser, separato per ogni indirizzo: non si condividono con altre pubblicazioni della suite.

## Provarla in locale

`levels.json` e i moduli usano `fetch`/ES modules, quindi serve un server: `python3 -m http.server` e apri `http://localhost:8000`. Su Netlify funziona direttamente (nessuna build).

## Convenzioni delle app esistenti

- Le app 01 e 02 sono file singoli (Tailwind CDN + Google Fonts) e restano così: non vengono modificate.
- Impostazioni di suite in localStorage alla chiave `circuit_suite_common_settings_v1`; impostazioni di app a `circuit_suite_app_<nome>_v1`.
- Layout a tre fasce (avanzamento | area di lavoro | domanda), livelli da 20 domande, livelli sempre aperti (si può passare a un altro livello con «Provalo»), nessun punteggio, nessuna vita e nessuna ripartenza: una svista è solo un messaggio per riprovare. 
- Nota: le due app usano nomi di campo diversi per le stesse opzioni (`fontScale`/`textSize`, `reducedMotion`/`reduceMotion`, `showShortcuts`/`showKbdHints`); `shared/js/settings.js` li legge e li scrive entrambi.


## Struttura condivisa (ramo `uniformare-app`)

Le app 01 e 02 usano lo stesso guscio:

- `apps/<app>/index.html` — pagina minima con `<div id="suite-root">`
- `apps/<app>/app.js` — motore dell'app e oggetto `APP` (testi, livelli, ganci)
- `shared/js/suite-shell.js` — barra laterale, livelli, sfide in sospeso, impostazioni, fine livello, audio
- `shared/js/breadboard.js` — disegno comune della breadboard
- `shared/css/suite.css` — stile comune; `tailwind.css` e `fonts.css` sono **generati**

Se aggiungi classi Tailwind nuove, rigenera il CSS: `npm install` (una volta) e `npm run build`.
