# Things to carry – South edition

A shared packing checklist. Anyone with the link can add, edit, assign, tick and delete items, with no login. Data is stored in Postgres.

- `public/index.html` is the whole page: plain HTML, CSS and JS, no build step.
- `api/items.js` handles list, add, edit, tick and delete for items.
- `api/ticks.js` stores private ticks for "Everyone" items: each person ticks their own copy.
- `lib/db.js` connects to Postgres, creates the tables on the first request, and adds the starting 24 items once.

## Deploy on Vercel

1. Unzip this folder and push it to a new GitHub repo. You can also drag the folder into Vercel, or run `npx vercel` inside it.
2. In Vercel, click **Add New → Project**, import the repo and keep the defaults. Framework preset: **Other**. No build command is needed.
3. Open the project, go to **Storage → Create Database**, pick **Neon** (Postgres) and connect it to the project. This adds `DATABASE_URL` to the project's environment variables.
4. Go to **Deployments** and **Redeploy** so the new variable is picked up.
5. Open the site. The tables are created and the list is filled on the first visit.

Any other Postgres works too. Add its connection string as `DATABASE_URL` in **Settings → Environment Variables**, then redeploy.

## Run locally

```bash
npm install
npm i -g vercel
vercel link          # link to your Vercel project
vercel env pull .env.local
vercel dev           # http://localhost:3000
```

## API

| Method | Path | Body | Does |
|---|---|---|---|
| GET | `/api/items` | | List all items |
| POST | `/api/items` | `{name, who}` | Add an item (`who` blank means Everyone) |
| PATCH | `/api/items?id=12` | `{name?, who?, done?}` | Edit, reassign or tick a shared item |
| DELETE | `/api/items?id=12` | | Delete an item |
| GET | `/api/ticks?person=Manasi` | | Item ids that person has ticked |
| POST | `/api/ticks` | `{person, itemId, done}` | Tick or untick an Everyone item for one person |

## How it behaves

- **Shared items** (with a name in "Bringing"): one tick shows as packed for everybody.
- **Everyone items** (no name): each person ticks their own copy. The page asks "Who are you?" once and remembers it on that phone.
- **Updates:** the page checks for changes every 4 seconds, so other people's edits appear without reloading.
- **Safety:** there is no login, so anyone with the link can change the list. Only share it with your group.
