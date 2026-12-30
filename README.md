# NLP · Materiale interattivo

Esercizi per il corso di Natural Language Processing. Ogni attività ha una propria cartella.

## N-gram Lab — lezioni 3 e 4

1. [Prossimo token](./NGramLab/index.html#token). Individua la storia, conta le occorrenze e calcola una probabilità condizionata.
2. [Frase intera](./NGramLab/index.html#frase). Calcola i singoli fattori, includi la fine e ricava probabilità e perplexity.

I due esercizi condividono il corpus, il modello a bigrammi o trigrammi e la stima MLE o Laplace. Usa una frase per riga, anche con una frequenza come `2 × oggi ho caldo`. La configurazione è salvata nel browser. I calcoli funzionano anche offline aprendo il file HTML. Il vocabolario è chiuso e comprende la fine della frase. Una parola mai vista richiede una gestione separata dagli N-gram con conteggio zero.

## BPE Lab — lezione 2

**[Apri BPE Lab](https://palermoalfio94.github.io/NLP/BPELab/)**

Un solo esercizio con corpus personalizzabile. Incolla le parole separate da spazi, scegli quante fusioni fare e inserisci una parola da tokenizzare con i caratteri del corpus. Puoi anche lasciare vuota la parola e fermarti al vocabolario finale.

Le frequenze sono pesate per il numero di occorrenze. A parità di frequenza massima puoi scegliere qualsiasi coppia e annullare una fusione per provare un percorso diverso. Il simbolo `_` indica la fine della parola. La guida spiega i conteggi e le sovrapposizioni.

Tutti i calcoli avvengono nel browser. Puoi anche aprire `BPELab/index.html` offline dopo aver estratto lo ZIP. Il browser salva l’ultimo esercizio in locale.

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

- `BPELab/` contiene l’interfaccia e il motore BPE in JavaScript.

- `index.html` permette di scegliere il laboratorio.
- `RegexLab/index.html`, `style.css` e `app.js` contengono l’interfaccia.
- `RegexLab/motore.js` contiene le tracce e il correttore Python.
- `RegexLab/browser.js` carica Python in un Web Worker e limita il tempo di esecuzione dei pattern.
