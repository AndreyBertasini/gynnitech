# AI Data Analyst: benchmark su 500 domande

**Stato: nessun modello eseguito. Non esistono ancora risultati.**

## Prepara (non serve alcuna chiave)
```bash
docker compose up -d
pip install -r requirements.txt
python3 build.py                          # carica i dati, verifica 350 riferimenti SQL contro Python
python3 -m unittest tests/test_bench.py
python3 tests/smoke_runner.py             # runner contro un finto server API
```

## Misure senza modello
```bash
python3 mutations.py   # inietta un errore alla volta nel SQL di riferimento: results/mutations.json
python3 plausibility.py # chi si accorge dell'errore? tre controlli a basso costo: results/plausibility.json
```
Misura due cose: se lo scorer si accorge dell'errore e di quanto cambia il numero. Vale solo per questi dati sintetici.
Le strategie costanti (chiedere chiarimento, correggere la premessa, astenersi sempre) sono il punteggio di partenza da battere.

## Esegui
Serve una credenziale Claude API: `ant auth login`, oppure la variabile `ANTHROPIC_API_KEY`. Ha un costo.
```bash
python3 runner.py --model claude-haiku-5-5 --max-usd 1 --limit 50     # pilota
python3 runner.py --model claude-haiku-5-5 --max-usd 10               # completo
python3 report.py                                                     # results/summary.json
```

Senza un computer a portata di mano: salva la chiave nel secret `ANTHROPIC_API_KEY` del repository, poi **Actions > AI benchmark > Run workflow**.
Parte solo a mano, con 50 domande e un tetto di 1 dollaro come valori predefiniti. Il programma si ferma prima del tetto: tiene da parte il costo massimo delle richieste ancora in corso.

## Metodo
| Condizione | Contesto | Accesso ai dati |
|---|---|---|
| basic | schema | no |
| rag | schema + 3 definizioni recuperate per parole in comune | no |
| tools | schema | SELECT in sola lettura |
| semantic | schema + glossario completo delle metriche (un file di testo nel prompt) | no |
| verify | come semantic | vede il risultato della propria query e può correggere |

Stesso modello, stesso effort, stesso formato di uscita. Confronti appaiati (McNemar), intervalli di Wilson e bootstrap per template.
La condizione `tools` usa il tool use dell'API, non un server MCP.

## Limiti da pubblicare insieme ai risultati
- Le premesse su canali, paesi e categorie inesistenti valgono sia `correct_premise` sia `abstain`.
- Domande in italiano generate da pochi template: la varietà linguistica è bassa e i casi dello stesso template non sono indipendenti.
- SQL e Python di riferimento sono scritti dalla stessa mano: controllano l'implementazione, non le definizioni.
- Alcune premesse false si scoprono solo leggendo i dati: senza accesso il modello non può saperlo. È voluto, e va detto.
- Per `clarify`, `correct_premise`, `abstain` si valuta la scelta, non la qualità della spiegazione.
- Domande e riferimenti sono pubblici: un modello addestrato dopo la pubblicazione potrebbe averli visti.
- Il modello riceve solo la domanda; i riferimenti restano nel file e non vengono inviati.
