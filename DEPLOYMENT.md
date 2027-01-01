# Deploying Attested

Attested is a static site with one small Worker. `npm run build` runs Vite, then `scripts/prerender.mjs`, which writes a ready-made page for every chapter and passage, plus `sitemap.xml` and `robots.txt`. Everything lands in `dist/`.

## Cloudflare

The live site is a Cloudflare Worker named `attested`, connected to this repository. `wrangler.jsonc` holds its settings: it serves `dist/`, and `worker/index.js` answers `/api/count`.

| Setting (Settings > Builds) | Value |
|---|---|
| Production branch | `main` |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |
| Other branches | `npx wrangler preview` (a test link) |
| Node | 22 (`.nvmrc`) |

`main` goes live. Work happens on `dev` or a branch, which gets a test link, and is merged when it's ready. GitHub Actions lints, builds and checks the data on every push and pull request.

To roll back, open the Worker's **Deployments** and choose an earlier version.

## Anonymous counts

The Worker keeps four daily totals for each site: Read opened, a word tapped, Parallels opened, feedback clicked. It keeps nothing about the reader. Without a database, the site works the same and nothing is counted.

1. In Cloudflare, create a D1 database named `attested-counts` and copy its ID.
2. Add it to `wrangler.jsonc`:

```jsonc
"d1_databases": [{ "binding": "COUNTS", "database_name": "attested-counts", "database_id": "the ID" }],
```

The first count makes the table. To read the totals:

```sql
SELECT day, site, event, n FROM counts ORDER BY day DESC, site, event;
```

Opening the site once with `?count=off` leaves that browser out; `?count=on` brings it back.

## Your own copy

Change the addresses and links in `src/config.js`, the sites in `worker/index.js`, and the name in `wrangler.jsonc`. The hosted audio (the Old Testament, the computer voices and the background sounds) is set in `src/data/books.js`.
