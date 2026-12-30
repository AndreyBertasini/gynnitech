# Architettura del laboratorio

```mermaid
flowchart LR
  G[generator.py seed 42] --> K[(Kafka 4.1, 4 partizioni)]
  K --> Q[Kafka engine]
  Q --> R[raw: MergeTree + partizione/offset]
  Q --> D[dedup: ReplacingMergeTree]
  Q --> A[daily: SummingMergeTree]
  Q --> X[dead: messaggi scartati]
  G -.verità.-> V[confronto in run.py]
  R & D & A --> V
```

Nodo singolo, senza replica. Per la produzione servono almeno tabelle replicate, più broker e monitoraggio del lag: questa parte è riferimento, non è stata testata.

Il modello dati condiviso (ordini sintetici) è il punto di partenza per gli articoli 01 e 09. Le altre entità del brief (clienti, campagne, rimborsi) si aggiungono quando un esperimento le usa.
