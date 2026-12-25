# Circuiti

Suite di web app per allenarsi sui concetti base dei circuiti elettrici (breadboard inclusa). Pensata per ragazzi delle scuole medie. HTML + CSS + JavaScript classici, nessuna dipendenza.

**Sito pubblicato:** https://prof-pedrelli.github.io/circuiti/

## Struttura

- `index.html` – home della suite (legge `apps.json`)
- `.nojekyll` – file vuoto: GitHub Pages pubblica la cartella così com'è, senza Jekyll (serve per `apps/_template`)
- `apps.json` – elenco delle app (id, titolo, descrizione, stato `existing`/`todo`)
- `shared/css` – colori e componenti comuni (`tokens.css`, `components.css`)
- `shared/css/temi-suite.css` – i colori dei temi, **copiato da Logica Lab** (non si modifica qui); `temi.css` li collega a Circuiti
- `shared/js/temi.js` – tema e finestra «Personalizza» (test: `node shared/js/temi.test.js`)
- `shared/js` – moduli comuni: `settings.js` (impostazioni di suite, compatibili con le app esistenti), `progress.js` (progressi), `feedback.js` (messaggi gentili), `ui.js` (header, barra dei gradi di difficoltà, caricamento JSON)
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
- **Nucleo, Logica Lab 1.37.0** (`session.js`): le prove ricordano aiuti, risposte da rivedere e soluzione se la suite li passa, e le sessioni di un’«attività» della modalità lezione di Logica Lab (stesso indirizzo su GitHub Pages, stesso archivio) qui non compaiono e non vengono cancellate prima del tempo. Per Circuiti non cambia nulla a schermo.
- **Nucleo allineato a Logica Lab 1.35.0** (ultimo cambiamento: vocabolario dei gradi di difficoltà, `levels.js` e `messages.js`; `session.js` e `tiles-core.js` sono rimasti uguali dalla 1.27.1; `LogicaLab.lessico` in `shared/js/suite-registry.js` dà il nome «prova/prove» a ciò che si conta) — versione precedente: **1.27.1** (`node tools/sync-core.js` da Logica Lab): `session.js` ha ora anche la **pausa** (`pause()`, campi `pausedAt` e `pauses`; iniziare o riprendere una sessione mette in pausa quella attiva della stessa scheda), `messages.js` e `tiles-core.js` accettano un lessico opzionale (`LogicaLab.lessico`) che qui non c'è: Circuiti continua a dire «schemi». L'interfaccia di Circuiti non è cambiata (non ha ancora il pulsante «Metti in pausa»: la pausa automatica dopo 40 minuti e il riquadro «Hai una sessione in pausa» funzionano come prima). Solo le app 01 e 02 usano il nucleo.
- **Scheda della sessione (come in Logica Lab 1.33.0)**: nella card «La tua sessione» (`#session-panel`, colonna di sinistra) c'è una **fila di tessere numerate**, una per prova: ✓ risolta (indaco pieno), ✓ con aiuto e ○ esaminata (indaco chiaro con bordo), ▶ la prova in corso (bordo spesso e numero in grassetto), tratteggiata = da fare, e due tessere sfumate quando l'obiettivo non ha fine. Dopo una risposta la tessera successiva diventa «da fare» fino a «Prossima prova» (segnale `html[data-schema-concluso]` e evento `logicalab:schema`, impostati da `suite-shell.js`); un clic su una tessera conclusa ne scrive il dettaglio nella didascalia. Il codice è in `session-ui.js` (`disegnaTessere`) sopra `LogicaLab.tilesCore` (`shared/core/tiles-core.js`, caricato dalle app 01 e 02); gli stili `ll-*` sono in `shared/css/suite.css`, scritti a mano perché `tailwind.css` è generato. Gli **avvisi** («Hai una sessione in pausa… Riprendila» e «Obiettivo raggiunto… Concludi la sessione / Continua») stanno dentro la card, non più in un riquadro a tutta larghezza sopra l'area di lavoro; non c'è più «Più tardi» né l'invito a iniziare una sessione (nella card vuota c'è il pulsante «Inizia una sessione»).
- **Pulsanti non disponibili e colonne ferme (come in Logica Lab 1.31.0 e 1.34.0)**: un pulsante che adesso non serve («Verifica collegamento» senza fili, «Annulla» senza fili o a prova conclusa, «Lascia in sospeso» sull'ultima prova) non è più `disabled` ma resta visibile, tratteggiato e con `aria-disabled="true"`; se lo si preme (o si preme Invio per verificare), sotto i pulsanti compare la nota ««X» adesso non è disponibile. [motivo] Puoi usare: …». Il meccanismo è in `suite-shell.js` (`segnaDisponibile`, `mostraNotaNonDisponibile`, clic intercettato in fase di cattura): ogni pulsante porta `data-ll-name` e, se non disponibile, `data-ll-reason`; le app possono dare `verifyReason(q)` (motivo di «Verifica») e `altActions` (azioni che non sono pulsanti, es. «una delle risposte» nel Trainer). Gli stili sono `.ll-unavail`, `.ll-action-note` in `suite.css`. Su schermi da 1024 px in su le tre colonne (`.ll-col`) restano ferme sotto l'intestazione con altezza massima e, se il contenuto è più alto, scorrono dentro la colonna; sotto 1024 px resta una colonna sola. In Circuiti non ci sono la scala dei tre aiuti né «Mostra la soluzione»: dopo la risposta la spiegazione e, dopo un errore, l'esempio svolto (impostazione «Mostra aiuto in caso di svista»).
- **Chi si allena** (uno studente o una coppia): i nomi appartengono alla sessione e spariscono con lei (nel nucleo: `getWho()`, `setWho()`, campi `pair`, `names`, `name`). Il blocco con la scelta «Uno studente / Una coppia» e i due campi è `LogicaLab.sessionUI.whoBlock` (`session-ui.js`); lo usano la finestra «Inizia una sessione», il Resoconto, il Traguardo e la scheda «Chi si allena» delle impostazioni di suite (`suite-shell.js`, contenitore `#set-who`). Per una coppia il Resoconto e i Traguardi scrivono al plurale. Il vecchio nome fisso nelle impostazioni (`studentName`) non c'è più: se è rimasto nel dispositivo, viene tolto al primo caricamento.
- Livello suggerito (`shared/js/level-hints.js`, regole e messaggi del nucleo comune): avviso gentile se si sceglie un grado di difficoltà più alto di quello suggerito e, dopo una risposta, invito a provarne uno più alto o più facile. I **Traguardi** (4 prove su 5 consecutive risolte in una fascia) sostituiscono gli attestati di livello e il Diploma finale; a fine grado una finestra chiede come continuare.
- **Leggenda** (livello 4 di Connector, fascia `maestro` in `shared/js/suite-registry.js`) è l'unico grado di difficoltà che si apre con un patto: una sessione con obiettivo raggiunto, 10 prove di Impresa risolte, un obiettivo nella sessione di questa scheda (`maestroMancano`, nel nucleo comune). Se manca qualcosa, una nota lo spiega con il pulsante «Scegli un obiettivo»; quando è aperto compare un benvenuto con una comparsa morbida. Il Trainer non ha la Leggenda.
- Gradi di difficoltà crescenti, sempre aperti (si sceglie dove andare) e sempre rigiocabili. **Vocabolario comune con Logica Lab (nucleo 1.35.0):** la scala è Passeggiata, Sfida, Impresa, Leggenda (id interni `base`, `intermedio`, `avanzato`, `maestro`: non si rinominano, e i numeri `'1'…'4'` dei livelli restano quelli che il guscio passa a `record()`); nei testi visibili non si scrive «livello» ma «grado di difficoltà» (la parola «Livello» è riservata a un futuro Livello vero, di competenze); l'unità è la **prova** (non «sfida»: Sfida è un grado). Sessioni salvate con i nomi vecchi continuano a funzionare (`fasciaDiLivello` conosce sia i numeri sia i nomi).
- Suggerimento sempre disponibile.
- Stesso aspetto (token CSS) e stessi moduli JS in tutte le app, così sembrano un unico set.

## Temi («Personalizza»)

Pulsante «🎨 Personalizza» nella home e nella barra delle app: scheda «Aspetto» con i temi Chiaro (predefinito), Scuro e Caldo, applicati al clic. La scelta vale per Circuiti (chiave `circuit_suite_theme_v1`) e torna Chiaro dopo 4 ore senza usare le app. «Alto contrasto» prevale sul tema. I colori con un significato non cambiano. Le app 01 e 02 usano classi Tailwind: `shared/css/temi-app.css` le collega al tema. **Se si usa una classe di colore nuova, va aggiunta lì.** La breadboard resta chiara in tutti i temi; il Resoconto e i Traguardi in PNG tengono i loro colori.

## Aggiungere un'app

1. Copia `apps/_template` in `apps/NN-nome`.
2. Imposta `APP_ID` in `app.js` e titolo/gradi di difficoltà in `levels.json`.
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
- Layout a tre fasce (avanzamento | area di lavoro | domanda), gradi di difficoltà da 20 prove, sempre aperti (si può passare a un altro grado con «Provalo»), nessun punteggio, nessuna vita e nessuna ripartenza: una svista è solo un messaggio per riprovare. 
- Nota: le due app usano nomi di campo diversi per le stesse opzioni (`fontScale`/`textSize`, `reducedMotion`/`reduceMotion`, `showShortcuts`/`showKbdHints`); `shared/js/settings.js` li legge e li scrive entrambi.


## Struttura condivisa (ramo `uniformare-app`)

Le app 01 e 02 usano lo stesso guscio:

- `apps/<app>/index.html` — pagina minima con `<div id="suite-root">`
- `apps/<app>/app.js` — motore dell'app e oggetto `APP` (testi, livelli, ganci)
- `shared/js/suite-shell.js` — barra laterale, gradi di difficoltà, prove in sospeso, impostazioni, fine grado, audio
- `shared/js/breadboard.js` — disegno comune della breadboard
- `shared/css/suite.css` — stile comune; `tailwind.css` e `fonts.css` sono **generati**

Se aggiungi classi Tailwind nuove, rigenera il CSS: `npm install` (una volta) e `npm run build`.

## Carico ed esercizi

I criteri comuni alle suite stanno in [`metaprogetto01/didattica/carico-ed-esercizi.md`](https://github.com/prof-pedrelli/metaprogetto01/blob/main/didattica/carico-ed-esercizi.md) (repo privato): leggerlo prima di progettare una prova, senza copiarlo qui.

- **App:** dichiara che cos'è una mossa e quali sono i vincoli (o perché le misure non si applicano).
- **Prova:** ha i propri valori di Volume, Coordinazione, Spunti e Catena.
