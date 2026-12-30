# Definizioni ufficiali delle metriche (database bench, anno 2025, EUR)

- Ricavi lordi: somma di quantity * unit_price delle righe di ordini con status = 'completed', per order_date.
- Sconti: somma di orders.discount degli ordini completati.
- Ricavi netti: ricavi lordi - sconti - rimborsi (refunds.amount). Il rimborso si attribuisce alla data dell'ordine, non a refund_date.
- AOV (scontrino medio): ricavi lordi / numero di ordini completati.
- Clienti attivi: clienti distinti con almeno un ordine completato nel periodo.
- Clienti nuovi: clienti con signup_date nel periodo.
- Clienti registrati: tutte le righe di customers.
- Tasso di riacquisto: quota di clienti attivi con almeno 2 ordini completati nel periodo.
- Tasso di annullamento: ordini 'cancelled' / tutti gli ordini.
- Tasso di rimborso: ordini completati con almeno un rimborso / ordini completati.
- ARPU: ricavi lordi / clienti attivi.
- Costo marketing per nuovo cliente: spesa marketing totale del periodo / clienti nuovi del periodo.
- I canali marketing (search, social, email, display) non sono i canali di vendita (web, app, marketplace).
- Le percentuali si riportano da 0 a 100. Gli importi in euro.
