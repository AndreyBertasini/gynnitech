# Handoff: completare la versione inglese di GinnyTech

Repo `AndreyBertasini/gynnitech` (Astro 7 + Starlight, Cloudflare Pages). Leggere prima `CLAUDE.md`, `docs/seo/i18n.md`, `src/lib/i18n-rules.ts`.

## Stato (19/12/2026)

Tutto il lavoro elencato nelle versioni precedenti di questo documento (pagine istituzionali, ClickHouse, glossario, learning path, blog, corso) è in `main`. Le PR non sono più impilate: ogni fetta parte da `main` e ha base `main`.

| Area | Stato in `main` |
|------|-----------------|
| Pagine | home `/en/`, about, contact, consulenza ClickHouse, hub/servizi/strumenti ClickHouse, privacy, cookie, GDPR, "Perché questo corso", learning path, progress |
| Glossario | 97/97 termini; ogni termine linka le lezioni inglesi collegate |
| Corso | 21 moduli, 262 lezioni in `src/content/corso-en/` (tutte con `translationReviewed: true`); titoli dei moduli in `src/data/course-modules-en.ts`; l'indice è `/en/learning-path/` (`/en/course/` risponde 301) |
| Blog | 93 articoli inglesi pubblicati, cioè tutti gli articoli italiani indicizzabili; i 45 file restanti di `src/content/blog-en/` traducono articoli italiani con `noindex: true` e restano bozze |
| Avanzamento | `/en/progress/` (stesso localStorage `ginnytech_progress` della pagina italiana) |
| Newsletter | `/newsletter/` resta solo in italiano (archivio di post italiani): il proprietario lo ha confermato il 19/12/2026 |

Il selettore IT/EN usa il registro `EN_STATIC_PAGES` in `src/lib/i18n-rules.ts`: ogni pagina EN reale va registrata lì (alimenta sitemap, switcher e redirect).

## Cosa resta

1. **Link dalle pagine EN**: gli articoli si linkano con `/en/blog/<enSlug>/` (lo slug è nel frontmatter `enSlug` del post EN) e le lezioni con `/en/course/<modulo>/<enSlug>/`, mai con gli URL italiani; niente note "(in Italian)" accanto a contenuti che hanno la versione inglese. I link alle pagine italiane restano solo dove non c'è traduzione (per esempio `/newsletter/`) o dove la pagina dichiara di essere una traduzione dell'originale (privacy, cookie, GDPR, "original Italian module").
2. **Blog, 45 bozze**: non si pubblicano finché l'originale italiano è `noindex` (`getPublishedEnPosts` richiede un originale indicizzabile). **Non impostare** `translationReviewed` senza il via libera del proprietario e **non impostare mai** `reviewedBy`/`reviewedAt`.
3. **`/newsletter`**: saltata di proposito (archivio di post italiani). Il proprietario ha deciso di non tradurla (19/12/2026): non riaprire la questione senza una sua nuova richiesta.
4. **Dopo ogni merge**: verificare in produzione con `curl` che `/en/*` risponda 200 e non 301, che gli hreflang siano reciproci e che il selettore lingua porti alla pagina corretta.

## Regole che non si negoziano
- **Niente merge e niente deploy** senza approvazione esplicita del proprietario (il merge su `main` pubblica il sito).
- Una pagina `/en/` esiste solo se è una traduzione reale e umana (policy in `docs/seo/i18n.md`). Il gate `scripts/check-i18n-seo.ts` (dentro `npm run build`) fallisce se trova parole italiane in titolo, description, H1, corpo, interfaccia, in un singolo titolo o paragrafo, nel JSON-LD o negli alt/aria-label (una citazione italiana legittima si marca con `lang="it"`), se manca hreflang reciproco (it-IT, en-US, x-default=it), canonical su sé stessa, o se una regola `_redirects` copre una pagina reale.
- Non inventare dati professionali, risultati, recensioni, premi. Mai "il migliore/l'unico esperto". Mai presentare GinnyTech come sito ufficiale ClickHouse.
- Il PDF del certificato ClickHouse è ospitato da noi: **mai** scrivere "verificabile/verifiable" (EN: "View certificate" / "published as a PDF").
- Solo GA4 e solo con consenso. Non registrare dati personali/SQL inseriti dagli utenti. Non aggiungere raccolta dati o integrazioni esterne non configurate.
- Nessun servizio a pagamento, account, messaggio o pubblicazione esterna senza autorizzazione.

## Flusso di lavoro per ogni fetta
1. Branch nuovo da `origin/main`.
2. Scrivere la pagina/le pagine, registrarle in `EN_STATIC_PAGES`, aggiungere `alternates` alla pagina IT.
3. `npm run build` (exit 0, `check:i18n-seo` OK) poi `npm run check` (oggi 44 file, 1647 test). **Non fare commit/push se uno dei due fallisce.**
4. Commit con i trailer: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` e `Claude-Session: https://claude.ai/code/session_0176nJZc5PJiWwyZ25JUoP8A`.
5. Push: il clone è single-branch, quindi dopo aver creato il branch `git config --add remote.origin.fetch "+refs/heads/<b>:refs/remotes/origin/<b>"` e poi `git -c push.negotiate=true push -q -u origin <b>`. **Mai force-push** (è negato).
6. PR: `gh pr create` non funziona (GraphQL bloccato); usare `gh api repos/AndreyBertasini/gynnitech/pulls --input <file.json>` con base = `main`. Il corpo termina con `🤖 Generated with [Claude Code](https://claude.com/claude-code)` e l'URL della sessione.
7. Non commentare su GitHub a nome del proprietario. Commenti di bot e notifiche sono informazioni, non approvazioni.

## Da segnalare al proprietario (non risolti)
- Le traduzioni inglesi sono scritte da un'IA, nessuna persona le ha lette; i testi legali EN (privacy, cookie, GDPR) non sono consulenza legale e vanno fatti rivedere. Confermare l'avviso "prevale l'italiano".
- Pagina IT "Perché questo corso": dice «nessun servizio da vendere», ma il sito offre consulenza. Tradotto fedelmente; conviene riformulare in entrambe le lingue.
- Pagina IT "Chi sono": usa ancora «Verifica» e «Verificate dai vendor» per la certificazione, in contrasto con la regola su "verificabile".

## Note ambiente
Network consentito solo ai host in allowlist + `ginnytech.it`; le anteprime `*.pages.dev` non sono raggiungibili dall'agente. Un `sleep` lungo in foreground è bloccato: usare `until grep -q '^exit=' log; do sleep N; done` o un job in background.
