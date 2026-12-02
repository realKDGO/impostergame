# BLENDIN: Who's the Impostor?

Standard Vite + React + TypeScript version of the pass-the-phone social deduction game.

## Requirements

- Node.js 20.19 or newer
- npm

## Local development

```bash
npm install
npm run dev
```

For access from another device on the same network:

```bash
npm run dev -- --host 0.0.0.0
```

## Production build

```bash
npm run build
npm run preview
```

The production files are generated in `dist`.

## Vercel

Import the repository into Vercel. Choose Vite, use `npm run build`, and set the output directory to `dist`.

## Admin dashboard (`/admin`)

1. Create a Supabase project and run `admin-setup/schema.sql` (table is locked down with RLS; only the server key can use it).
2. In Vercel → Settings → Environment Variables, set everything in `.env.example`. Never prefix them with `VITE_`.
3. Deploy, open `/admin`, sign in with `ADMIN_BOOTSTRAP_EMAIL/PASSWORD` (creates the first Super Admin), then change the password and remove the bootstrap variables.
4. Optional: create a Vercel Edge Config store, link it to the project, and set `EDGE_CONFIG_ID` + `VERCEL_API_TOKEN`; maintenance settings are then mirrored to Edge Config.

Roles: Super Admin (everything), Content Manager (words, categories, announcements, changelog), Moderator (announcements), Analyst (read-only + logs).

Local testing of `/api` needs `vercel dev`; plain `npm run dev` runs the game normally without the backend.
Game hook: call `window.blendinTrack?.("round",{mode,category,language})` when a round starts to feed the analytics charts. Gameplay settings and flags are exposed to the game as `window.__BLENDIN__.config` and `.flag("key")`.
