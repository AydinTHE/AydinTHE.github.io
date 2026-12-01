# Aydin Akbarov's website

The homepage is `index.html`. The Training Log is a React app served at `/gym/` by the same GitHub Pages site.

## Development

Run `pnpm install --frozen-lockfile` and `pnpm dev` from `gym-app/` with Node 24 and pnpm. Run `pnpm build` to update the static files under `gym/`. Commit the source and the generated output together so the existing GitHub Pages deployment can publish them.

## Accounts and data

- `gym-app/public/config.json` holds the project URL and its browser-safe Supabase **publishable** key. Keep all server-side keys out of the repository.
- `supabase/migrations/` creates the workout and routine tables. Row-level security permits signed-in users to access their own records.
- Set the Auth site URL to `https://aydinakbarov.me/gym/` and allow that exact redirect URL. Allow a local redirect separately if testing account flows locally.
- For public email sign-ups, connect a custom SMTP provider in Supabase Auth. To offer OAuth, configure Google or GitHub in Supabase and set `oauthProvider` to `google` or `github` in `config.json`.
- Guest workouts and in-progress drafts are stored in the current browser. Completed workouts and custom routines for signed-in users are stored in Supabase.
