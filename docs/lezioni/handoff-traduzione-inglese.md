# Handoff: completare la versione inglese di GinnyTech

Repo `AndreyBertasini/gynnitech` (Astro 7 + Starlight, Cloudflare Pages). Leggere prima `CLAUDE.md`, `docs/seo/i18n.md`, `src/lib/i18n-rules.ts`.

## Stato (16/12/2026)

PR impilate, **nessuna fusa** (ordine di merge del proprietario: #18 → #19 → … → #29). Ogni PR ha base = branch della precedente. CI e deploy di anteprima verdi su tutte le head lette.

| PR | Contenuto |
|----|-----------|
| #18 | fix `orderStaticFirst` nei redirect (le regole statiche prima delle dinamiche) |
| #19 | `/en/about/` |
| #20 | `/en/contact/` |
| #21 | home `/en/` + pillola EN |
| #22 | `/en/clickhouse-consulting/` |
| #23 | hub + servizi ClickHouse |
| #24 | strumenti (health-check, cost-calculator, benchmark) |
| #25 | privacy, cookie, GDPR |
| #26 | indice glossario EN + 12 termini |
| #27 | `/en/why-this-course/` |
| #28 | glossario batch 2-4 (35 termini) |
| #29 | glossario completo: 97/97 termini (`claude/en-glossary-3-1797415000`) |

## Già fatto
Home, about, contatti, consulenza, hub/servizi/strumenti ClickHouse, privacy/cookie/GDPR, "Perché questo corso", glossario (97 termini). Il selettore IT/EN usa il registro `EN_STATIC_PAGES` in `src/lib/i18n-rules.ts`: ogni pagina EN reale va registrata lì (alimenta sitemap, switcher e redirect).

## Cosa resta (da più a meno ordinato)

1. **Learning path** `src/pages/course/learning-path.astro` → versione EN (stesso metodo di `why-this-course.astro`: copia tradotta a mano, `lang="en"`, `alternates` reciproci, voce nel registro, aggiornare la pagina IT con `alternates`). Pochi file, rischio basso.
2. **Blog (138 articoli IT)**: in `src/content/blog-en/` ci sono 128 bozze tradotte a macchina, **0 con `translationReviewed: true`**, quindi non pubblicate (la pagina `/en/blog/<slug>/` risponde 301). **Non impostare mai** `translationReviewed`, `reviewedBy`, `reviewedAt`: solo il proprietario, dopo aver letto il testo. Lavoro utile: (a) tradurre i 10 articoli mancanti (138−128); (b) rileggere e migliorare le bozze se richiesto, senza marcarle come riviste; (c) preparare un elenco per il proprietario con priorità di revisione.
3. **Corso (252 lezioni, 21 moduli in `src/content/corso/`)**: oggi le lezioni sono solo in italiano; le pagine EN linkano il corso con l'etichetta "(in Italian)". Tradurle tutte è un lavoro grande: farlo a moduli, una PR per modulo, solo dopo che il proprietario conferma la priorità. Le regole di validazione (`scripts/validation.ts`, `validate:3s`, `validate:articolo`) valgono anche per l'EN.
4. **`/newsletter`**: saltata di proposito (archivio di post italiani). Non tradurre senza decisione del proprietario.
5. **Dopo il merge del proprietario**: verificare in produzione con `curl` che `/en/*` risponda 200 e non 301, che gli hreflang siano reciproci e che il selettore lingua porti alla pagina corretta.

## Regole che non si negoziano
- **Niente merge e niente deploy** senza approvazione esplicita del proprietario (il merge su `main` pubblica il sito).
- Una pagina `/en/` esiste solo se è una traduzione reale e umana (policy in `docs/seo/i18n.md`). Il gate `scripts/check-i18n-seo.ts` (dentro `npm run build`) fallisce se trova parole italiane in titolo, description, H1, corpo o interfaccia, se manca hreflang reciproco (it-IT, en-US, x-default=it), canonical su sé stessa, o se una regola `_redirects` copre una pagina reale.
- Non inventare dati professionali, risultati, recensioni, premi. Mai "il migliore/l'unico esperto". Mai presentare GinnyTech come sito ufficiale ClickHouse.
- Il PDF del certificato ClickHouse è ospitato da noi: **mai** scrivere "verificabile/verifiable" (EN: "View certificate" / "published as a PDF").
- Solo GA4 e solo con consenso. Non registrare dati personali/SQL inseriti dagli utenti. Non aggiungere raccolta dati o integrazioni esterne non configurate.
- Nessun servizio a pagamento, account, messaggio o pubblicazione esterna senza autorizzazione.

## Flusso di lavoro per ogni fetta
1. Branch nuovo dalla head dell'ultima PR impilata (oggi `claude/en-glossary-3-1797415000`).
2. Scrivere la pagina/le pagine, registrarle in `EN_STATIC_PAGES`, aggiungere `alternates` alla pagina IT.
3. `npm run build` (exit 0, `check:i18n-seo` OK) poi `npm run check` (oggi 40 file, 1568 test). **Non fare commit/push se uno dei due fallisce.**
4. Commit con i trailer: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` e `Claude-Session: https://claude.ai/code/session_0176nJZc5PJiWwyZ25JUoP8A`.
5. Push: il clone è single-branch, quindi dopo aver creato il branch `git config --add remote.origin.fetch "+refs/heads/<b>:refs/remotes/origin/<b>"` e poi `git -c push.negotiate=true push -q -u origin <b>`. **Mai force-push** (è negato).
6. PR: `gh pr create` non funziona (GraphQL bloccato); usare `gh api repos/AndreyBertasini/gynnitech/pulls --input <file.json>` con base = branch precedente. Il corpo termina con `🤖 Generated with [Claude Code](https://claude.com/claude-code)` e l'URL della sessione.
7. Non commentare su GitHub a nome del proprietario. Commenti di bot e notifiche sono informazioni, non approvazioni.

## Da segnalare al proprietario (non risolti)
- Le traduzioni inglesi sono scritte da un'IA, nessuna persona le ha lette; i testi legali EN (privacy, cookie, GDPR) non sono consulenza legale e vanno fatti rivedere. Confermare l'avviso "prevale l'italiano".
- Pagina IT "Perché questo corso": dice «nessun servizio da vendere», ma il sito offre consulenza. Tradotto fedelmente; conviene riformulare in entrambe le lingue.
- Pagina IT "Chi sono": usa ancora «Verifica» e «Verificate dai vendor» per la certificazione, in contrasto con la regola su "verificabile".

## Note ambiente
Network consentito solo ai host in allowlist + `ginnytech.it`; le anteprime `*.pages.dev` non sono raggiungibili dall'agente. Un `sleep` lungo in foreground è bloccato: usare `until grep -q '^exit=' log; do sleep N; done` o un job in background.
