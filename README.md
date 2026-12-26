# NLP · Materiale interattivo

Esercizi per il corso di Natural Language Processing. Ogni attività ha una propria cartella.

## RegexLab — lezioni 1 e 2

**[Inizia i 25 esercizi di RegexLab](https://palermoalfio94.github.io/NLP/RegexLab/index.html)**

Per studiare sul tuo computer, scarica il [repository in ZIP](https://github.com/palermoalfio94/NLP/archive/refs/heads/main.zip), estrailo e apri `index.html` nel browser. Serve una connessione a Internet per caricare [Pyodide 0.27.7](https://cdn.jsdelivr.net/pyodide/v0.27.7/full/) da jsDelivr. Python viene eseguito nel browser. Non occorre installare nulla.

| Esercizi | Argomenti |
| --- | --- |
| 01–05 | Classi di caratteri, negazione, alternative e punto |
| 06–10 | Quantificatori, caratteri letterali e ancore |
| 11–15 | Parole intere, sostituzioni e gruppi di cattura |
| 16–20 | Backreference, gruppi non catturanti, lookahead ed ELIZA |
| 21–25 | Pulizia di un corpus e tokenizzazione di abbreviazioni, parole e prezzi |

Le tracce sono ispirate alle slide del corso. Gli approfondimenti sono contrassegnati con «+ Python». La simulazione propone tre domande di allenamento. Il correttore valuta i risultati su una serie finita di esempi. Confronta la tua spiegazione scritta con la soluzione commentata.

I progressi rimangono nel browser sul dispositivo in uso. Cambiando browser, indirizzo o percorso del file locale potresti ritrovarti con un percorso di studio nuovo.

## Struttura

- `index.html` apre la prima attività.
- `RegexLab/index.html`, `style.css` e `app.js` contengono l’interfaccia.
- `RegexLab/motore.js` contiene le tracce e il correttore Python.
- `RegexLab/browser.js` carica Python in un Web Worker e limita il tempo di esecuzione dei pattern.
