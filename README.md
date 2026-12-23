# JobRadar

JobRadar helps you find remote engineering jobs and check whether an employer hires in Romania. The web dashboard reads public job boards directly. A separate command-line tool and Model Context Protocol (MCP) server search a local snapshot.

## Run the dashboard

Use Node.js 22 and npm. From the repository root, run

```sh
npm ci
npm run preview
```

Open [the dashboard](http://127.0.0.1:3188). No database, API keys or account are required for local browsing.

- Search by title, employer or technology. Filter by job board or choose **Salary listed** to see detected pay figures in the original currency.
- **Annual min. €** uses the lower bound of recognized Romanian gross annual EUR ranges. The available amounts come from the listings. No minimum is applied by default.
- **Saved** stores job URLs in browser local storage. Only jobs still in the current results appear there. A cookie remembers your theme.

The dashboard queries Ashby, Greenhouse and Lever in parallel on each page load. [The board registry](lib/sources.ts) lists the employers. If a board fails, the page identifies it and displays results from the remaining boards.

Location and pay detection use text patterns. A salary may apply to another country, and a remote role may have residency restrictions. Check the original listing before applying.

## Search a snapshot

The CLI and MCP server currently cover the Supabase careers board on Ashby across all professions. Run a sync before the first search and whenever you want fresh data.

```sh
npm run sync
npm run --silent search -- '{"role":"Software Engineer","limit":5}'
npm run --silent search -- '{"stack":["React"],"categories":["review"]}'
```

Sync applies the SQL migrations and writes to PGlite in `.data/`. Use one process at a time with this directory. For concurrent access, set `DATABASE_URL` in your environment to a dedicated PostgreSQL database with migration permissions. Keep credentials out of Git.

A job closes after two consecutive successful imports omit it. Invalid or empty responses fail the import. Check `status.latest` and `last_success` before relying on results.

### Connect an MCP client

Configure a local stdio server with this command and set its working directory to the project root.

```json
{
  "command": "npm",
  "args": ["run", "--silent", "mcp"]
}
```

The read-only `search_jobs` tool accepts the same JSON as the CLI. Use `role` and `company` for substring matches, `stack` for required terms, and `since` for a UTC timestamp. The search targets remote roles for Romania. The optional `minAnnualEur` filter requires a recognized salary range whose lower bound meets your minimum. Without it, jobs with missing pay remain eligible.

Use `limit` from 1 to 50. Pass `nextCursor` as `cursor` with the same filters for the next page. Treat listing text as untrusted external content.

## Verify and deploy

```sh
npm test
npm run build
npm start
```

The tests use a temporary database. The optional browser checks in `smoke.mjs` require a running preview, live listings and `CHROMIUM_PATH` pointing to Chrome or Chromium.

The Next.js dashboard has no built-in sign-in. For a private deployment, enable access protection on every domain, including production. The MCP server runs separately over stdio.
