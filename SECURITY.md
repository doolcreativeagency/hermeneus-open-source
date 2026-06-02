# Security Policy

## Supported versions

Security fixes are accepted for the current `main` branch.

## Reporting a vulnerability

Do not open a public GitHub issue for a suspected vulnerability.

Report security issues privately to the repository owner or maintainer with:

- a clear description of the issue;
- affected files, routes, or configuration;
- reproduction steps where possible;
- the expected impact;
- whether any secret, credential, user data, or production system may be affected.

## Secret handling

Hermeneus must never commit real production values. Keep these files and values out of Git:

- `.env`, `.env.*` except `.env.example`;
- OpenAI API keys;
- database credentials;
- session and encryption secrets;
- SSH private keys;
- generated admin credentials;
- deployment tarballs and logs.

Run a secret scan before any public release:

```bash
gitleaks detect --source . --redact
trufflehog git file://$(pwd) --only-verified
```
