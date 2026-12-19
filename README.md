# JobRadar

Prototip local pentru [Supabase](https://supabase.com/careers), board Ashby verificat pe 17 decembrie 2026. Node.js 22 și npm. Rulează din directorul proiectului.

```sh
npm ci
npm test
npm run sync
npm run --silent search -- '{"role":"Software Engineer","limit":5}'
npm run --silent search -- '{"stack":["React"],"categories":["review"]}'
```

Prima sincronizare aplică automat migrations/001.sql și 002.sql. PGlite păstrează baza în .data. Folosește un singur proces odată și oprește serverul înainte de sincronizare. Pentru procese simultane setează DATABASE_URL în mediu pentru o bază PostgreSQL dedicată, cu drepturi de creare a tabelelor. Nu salva credențiale în proiect. Testele folosesc o bază temporară separată.

## MCP

Configurează un client stdio cu executabilul npm, argumentele ["run","--silent","mcp"] și directorul de lucru al proiectului. Pornește după prima sincronizare. Serverul așteaptă mesaje MCP pe stdin. Nu există endpoint HTTP public.

search_jobs acceptă același JSON ca linia de comandă. Filtrele role și company caută fragmente, stack cere toate fragmentele în descriere, since acceptă ISO UTC pentru publicare sau prima observare când lipsește publicarea. country acceptă RO și remoteOnly acceptă true. Pentru pagina următoare trimite nextCursor drept cursor, cu aceleași filtre. Limita este 1–50. Rezultatele sunt ordonate după URL. Verifică status.latest și last_success înainte să interpretezi lista.

## Limite

Geographic and pay filters are heuristic. Verify each listing with the employer.

Sincronizarea validează răspunsul înainte de actualizare. Un răspuns gol, invalid sau cu hasMore=true e tratat ca eșec. Două absențe din importuri valide închid rolul. O omisiune nesemnalată de furnizor nu poate fi detectată automat. Istoricul se păstrează în events. Căutările nu contactează Ashby.

## Acces la date

Drizzle ORM folosește PGlite local și node-postgres pentru DATABASE_URL. Schema TypeScript este în schema.ts. Migrațiile sunt SQL manual, fără Drizzle Kit. La modificarea structurii actualizează atât schema cât și migrațiile. Tranzacțiile, blocarea tabelului, verificarea absențelor și sumarul sincronizărilor folosesc SQL direct pe aceeași conexiune.

## Dashboard web

Pentru date locale folosește npm run sync (sau npm run migrate dacă ai deja date), apoi npm run preview la http://127.0.0.1:3188. Preview este exclusiv pentru dezvoltare pe loopback cu PGlite și nu cere login. Oprește-l înainte de utilizarea simultană a CLI cu același director. Testul smoke.mjs necesită CHROMIUM_PATH și roluri active nesalvate.

În producție configurează variabilele din .env.example în mediul privat de pe Vercel. Folosește o bază dedicată, URL PostgreSQL cu TLS, rol de migrare proprietar, Supabase Auth cu un singur utilizator confirmat și înscrieri publice dezactivate. Nu folosi cheia service_role pentru autentificare. Rulează npm run sync cu DATABASE_URL în mediu pentru inițializare. Cele patru tabele au RLS activ și nu oferă acces direct browserului. Favoritele sunt filtrate pe ID-ul contului, iar sesiunea necesită reautentificare la expirarea tokenului.

Build prin npm run build. Endpointul GET /api/sync acceptă Authorization Bearer cu CRON_SECRET. Programarea externă nu este activată. Dashboardul afișează rolurile de engineering din boardul Supabase, cu eligibilitate de verificat unde lipsesc dovezile. Backendul MCP local este independent de aplicația web.
