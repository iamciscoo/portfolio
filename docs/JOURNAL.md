# Running the portfolio and journal

The app uses Next.js, Supabase Auth, Postgres and a private Storage bucket. The public journal is at /en/blog. Sign in at /en/admin. The public interface supports the five portfolio languages. Posts keep the language in which you write them. The editor uses English.

## Use the existing hosted project

This checkout has an ignored .env.blog.hosted file for project zpsbbodqbphrnklnlvwa. In PowerShell, from the repository root, run

```powershell
$env:PORTFOLIO_PORT = "3001"
$env:BLOG_ENV = ".env.blog.hosted"
docker compose up -d --build --wait
```

Open [the editor](http://127.0.0.1:3001/en/admin) with the hosted admin account. Changes here affect the real project. The Docker image contains no environment files. Compose loads the existing .env.local at runtime for the contact form and then the selected journal file. The port defaults to 3000 when available. Run `docker compose down` to stop the app.

## Test against an isolated database

Use Docker Desktop and Node 22.12 or newer on the host. This setup uses the Supabase CLI to run only the required services. Its local development keys and database ports are intended for a trusted development machine. Keep ports 55421 and 55422 off public networks.

```powershell
npm ci --ignore-scripts
npm run blog:local
$env:BLOG_ENV = ".env.blog.local"
$env:PORTFOLIO_PORT = "3001"
docker compose up -d --build --wait
$env:PLAYWRIGHT_BASE_URL = "http://127.0.0.1:3001"
npm run test:blog
docker compose run --build --rm test
npm run test:e2e
```

Local setup generates a separate random editor password in .env.blog-test.local and settings in .env.blog.local. It checks the CLI port before creating a user. The browser test needs Chrome on Windows or PLAYWRIGHT_CHROMIUM_EXECUTABLE pointing to Chromium. It creates and removes temporary posts and images. It disables traces for the credentialed flow. The regular browser suite skips that flow without local credentials. The Docker test stage runs lint, type checking and unit tests.

To keep the database and stop the services, run `docker compose down` and `npx --yes supabase@3.4.0 stop`. Repeat the start commands to resume. To apply subsequent migrations locally, run `npx --yes supabase@3.4.0 migration up`.

For native development, start the chosen database first, then use `node --env-file=.env.blog.local node_modules/next/dist/bin/next dev --hostname 127.0.0.1 --port 3001`. Substitute .env.blog.hosted for the hosted database. Run `npm run pricing:pdf` first on a clean checkout.

## Write and moderate

1. Select **New post** and enter a title. Use Markdown or the formatting buttons. Preview the text before saving. Save a draft manually before leaving the editor or signing out. Sessions expire with the Supabase access token.
2. Upload up to ten photos, one at a time. JPEG, PNG and WebP files up to 25 MB are supported. The browser reduces large images to fit a 3.5 MB upload limit. The server verifies each file, resizes to a maximum of 2,000 pixels per side and writes only WebP to Storage. Supply alt text for each photo before publishing. The first photo is the social preview. The image library allows deletion after removing references from saved posts.
3. Publish now or schedule using the browser's local time. Postgres compares the stored timestamp to its clock on each read. A new request after that time shows the post. Moving a published post to drafts hides it. Previously shared or cached copies can remain outside the site.
4. Comments wait for approval and cannot contain web links. Hide or delete them from **Comments**. Remove individual likes and emoji under **Reactions**. Post totals include pending comments. Reactions are associated with a browser cookie, so totals measure interactions rather than verified people.

## Readership

The Posts screen reports 7 or 30 calendar days in UTC. Views count visible article opens, including repeats. Reads estimate engagement from ten seconds with the article visible and at least 75% scroll depth. Share actions count successful copies and social link clicks. These numbers cannot confirm a completed share or identify individual readers. Feed previews and visits with the editor cookie are excluded. Comments and reactions are lifetime counts.

Apply migration 20261212190000 after 20261212120000 on existing databases. Only the owner can fetch reports. Each visit uses a temporary random identifier with no persistent reader cookie. Activity older than 31 days is removed on subsequent writes. Measurement begins when the updated app and schema are both running.

## Vercel and project configuration

The existing Vercel build command stays unchanged. Set these server-side environment variables in the intended environment before deploying. Use the values from the private .env.blog.hosted file. Keep preview environments separate if they should not write to the real project.

| Variable | Purpose |
| --- | --- |
| SUPABASE_URL | Project API origin |
| SUPABASE_PUBLISHABLE_KEY | Public project key used with RLS |
| BLOG_SECRET | Random server credential whose SHA-256 digest matches the database settings |

Never put a password or service-role key in the build. The app verifies the Auth user and checks the owner's immutable UUID. Anonymous requests can select published posts and approved comments. The server calls a rate-limited database function for feedback. Limits per ten minutes are five comments, ten sign-in attempts, and 90 additions or removals per action. Local Docker uses a shared development quota. Vercel uses a keyed digest of the forwarded client address.

The hosted schema was applied through the dashboard SQL editor. All three migrations have been applied there. Do not replay them. Reconcile versions 20261212090000, 20261212120000 and 20261212190000 with the project's migration history before a future CLI push. For a fresh project only, apply the migration, create a confirmed Auth user, generate a random secret of at least 32 bytes, and insert its lowercase hexadecimal SHA-256 digest and the user's UUID into portfolio_private.settings (key_hash, owner_id). The local setup command handles this for the isolated stack.

The project uses [Supabase row-level security](https://supabase.com/docs/guides/database/postgres/row-level-security) and [Storage policies](https://supabase.com/docs/guides/storage/security/access-control).
