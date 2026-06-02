# Public release checklist

Use this checklist before making Hermeneus public or copying it into a fresh public repository.

## Recommended release method

The safest method is to publish a fresh public repository from a clean working tree rather than changing this private repository's visibility. This avoids exposing old commits, private deployment history, and previous GitHub Actions logs.

```bash
git clone git@github.com:doolcreativeagency/hermeneus.git hermeneus-public
cd hermeneus-public
git checkout open-source-readiness
rm -rf .git
git init
git add .
git commit -m "Initial public open-source release"
```

Then push that new Git history to the public repository.

## Required manual checks

- Delete old GitHub Actions workflow runs and artefacts if you decide to make this exact repository public.
- Rotate any production credentials that may have been used by historical deployment workflows:
  - SSH deploy keys;
  - Tailscale auth keys;
  - GitHub Actions secrets;
  - production admin password;
  - database password;
  - OpenAI API key if it was ever used in CI or copied into logs.
- Confirm no real `.env` file exists anywhere in the repository tree.
- Confirm no generated admin credential file exists in the repository tree.
- Confirm no production tarball, log file, or private key exists in the repository tree.
- Run local secret scanning:

```bash
gitleaks detect --source . --redact --report-format json --report-path gitleaks-report.json
trufflehog git file://$(pwd) --only-verified
```

- Review README, deployment docs, screenshots, and examples for production domains, IPs, emails, usernames, private hostnames, and internal operational details.
- Confirm the chosen licence is correct for the release.
- Confirm dependency licences are acceptable for your intended distribution.

## Files intentionally kept generic

- `.env.example` contains placeholder values only.
- `ecosystem.config.cjs` reads runtime values from environment variables.
- `scripts/deploy-tarball.sh` requires deployment values to be supplied externally.
- `.github/workflows/ci.yml` validates only; it does not deploy.

## Do not publish until this is true

- A clean secret scan returns no verified secrets.
- Old workflow logs have been removed or the project has been copied into a new public repository with fresh history.
- Production credentials have been rotated if there is any uncertainty about historical exposure.
