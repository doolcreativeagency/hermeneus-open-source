# Contributing to Hermeneus

Thank you for considering a contribution.

## Development setup

1. Install Node.js 20 or newer.
2. Install Docker if you want to use the bundled PostgreSQL service.
3. Install dependencies:

```bash
npm install
```

4. Create a local environment file:

```bash
cp .env.example .env
```

5. Replace all placeholder values in `.env`.
6. Start PostgreSQL:

```bash
docker compose up -d
```

7. Run migrations:

```bash
npm run db:migrate
```

8. Start the development server:

```bash
npm run dev
```

## Before opening a pull request

Run:

```bash
npm run lint
npm run test
npm run build
```

Also run a local secret scan if your changes touch configuration, deployment, authentication, or infrastructure files.

## Code style

- Use TypeScript.
- Keep browser-facing code free of server-only secrets.
- Validate request payloads with Zod.
- Keep production values in environment variables, not committed files.
- Keep comments in English.

## Pull request guidance

A good pull request should include:

- a concise description of the change;
- testing performed;
- configuration changes, if any;
- migration notes, if database schema changes are included.
