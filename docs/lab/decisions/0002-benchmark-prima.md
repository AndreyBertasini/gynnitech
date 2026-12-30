# ADR 0002: preparare il benchmark delle 500 domande senza risultati

Contesto: l'autore dà priorità allo studio 05. In questo ambiente non c'è una credenziale per eseguire modelli.

Decisione: costruire dataset, riferimenti, runner, punteggio e statistica; pubblicare il metodo dichiarando che non ci sono risultati.

Scartate:
- risultati simulati o di esempio: diventerebbero numeri citabili e falsi;
- far rispondere degli agenti di questa sessione: nessun controllo su contesto e fuga delle risposte, nessuna misura di token e costo;
- fallback automatico su un altro modello: mescolerebbe i modelli misurati.
