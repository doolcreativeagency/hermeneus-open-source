# Hermeneus

Hermeneus is a mobile-first real-time simultaneous audio translation web app powered by OpenAI Realtime Translation and browser WebRTC.

It provides a controlled web interface for live translated audio, user access management, usage tracking, and server-side creation of short-lived OpenAI realtime client secrets.

## Features

- Secure admin and user roles with session-based authentication
- Admin panel for users, encrypted OpenAI settings, and usage analytics
- Mobile-first translator UI focused on live translated audio
- WebRTC microphone capture with translated audio playback
- Optional live translated text output
- Per-session active minute limits with warnings and automatic shutdown
- Short-lived OpenAI translation client secrets created server-side
- PostgreSQL persistence through Prisma

## Tech stack

- Next.js App Router + TypeScript
- PostgreSQL + Prisma
- Tailwind CSS
- iron-session, bcryptjs, Zod
- Vitest

## Local setup

### 1. Prerequisites

- Node.js 20+
- Docker, recommended for local PostgreSQL
- An OpenAI API key with Realtime Translation access

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment

Copy the example environment file and replace every placeholder value:

```bash
cp .env.example .env
```

Required variables:

- `DATABASE_URL` – PostgreSQL connection string
- `SESSION_SECRET` – at least 32 random characters
- `ENCRYPTION_KEY` – 64-character hex string or 32-byte base64 value used to encrypt the OpenAI API key at rest
- `SAFETY_SALT` – optional salt for OpenAI safety identifier hashing
- `NEXT_PUBLIC_APP_URL` – public app URL for local or production browser access

Never commit real `.env` files.

### 4. Start PostgreSQL

```bash
docker compose up -d
```

### 5. Run database migrations

```bash
npm run db:migrate
```

### 6. Start the app

```bash
npm run dev
```

Open `http://localhost:3000`.

### 7. First-run setup

1. Create the first admin account at `/setup`.
2. Sign in and open **Admin → Settings**.
3. Add your OpenAI API key and test the OpenAI connection.
4. Configure default and allowed target languages, output modes, and max active minutes per session.
5. Create users in **Admin → Users**.

Users can then sign in at `/login` and start live translation from `/translator` on a mobile browser. Safari and Chrome are recommended.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start development server |
| `npm run build` | Generate Prisma client and build production bundle |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm run test` | Run Vitest unit tests |
| `npm run db:migrate` | Apply Prisma migrations in development |
| `npm run db:push` | Push Prisma schema changes without creating a migration |
| `npm run seed:admin` | Create or update an admin user from environment variables |

## Security notes

- The OpenAI API key is encrypted at rest and never returned to the browser.
- Translation sessions use short-lived client secrets created by server-side API routes.
- Login and session creation endpoints are rate limited.
- Transcripts are not shown to normal users; optional debug output is admin-only.
- Runtime secrets must be supplied through environment variables or a secret manager.
- Do not publish historical workflow logs or deployment artefacts.

See [`SECURITY.md`](SECURITY.md) and [`docs/PUBLIC_RELEASE_CHECKLIST.md`](docs/PUBLIC_RELEASE_CHECKLIST.md) before any public release.

## API overview

- `POST /api/realtime/translation/session` – create local session and OpenAI client secret
- `POST /api/realtime/translation/session/:id/end` – end session
- `POST /api/realtime/translation/session/:id/heartbeat` – update active duration
- `GET /api/admin/usage` – admin usage overview

## Testing

```bash
npm run lint
npm run test
npx tsc --noEmit
npm run build
```

## Production deployment

Hermeneus can run anywhere that supports Node.js, PostgreSQL, HTTPS, and environment variables.

At minimum:

1. Provision PostgreSQL and set `DATABASE_URL`.
2. Set strong `SESSION_SECRET`, `ENCRYPTION_KEY`, and `SAFETY_SALT` values.
3. Run `npm run build` and `npm run start`, or use your preferred deployment platform.
4. Serve over HTTPS so secure session cookies and microphone permissions work reliably on mobile browsers.

The included `scripts/deploy-tarball.sh` is an optional generic SSH/PM2 deployment helper. It requires deployment values to be supplied externally through environment variables and intentionally does not contain production hostnames, credentials, or private infrastructure details.

## Contributing

See [`CONTRIBUTING.md`](CONTRIBUTING.md).

## Licence

MIT. See [`LICENSE`](LICENSE).
