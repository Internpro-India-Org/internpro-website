# Repository structure and file ownership

This document explains where code and operational files belong. The directory layout is intentionally conservative: public pages and asset URLs remain where they are so the current static-site deployment continues to serve the same routes.

## Root-level public pages

The HTML files at the repository root are the public website routes. Keep them at the root while Cloudflare serves the repository root as the website's static asset directory.

Do not move these files into a `pages/` or `public/` directory without a separately reviewed URL and Cloudflare configuration migration.

## Front-end assets

| Location | Ownership |
| --- | --- |
| `css/style.css` | Shared website styling |
| `css/business-services.css` | Business-services page styling |
| `js/script.js` | Shared browser interactions and form behavior |
| `js/config.js` | Public API endpoint URLs only |
| `js/services-chatbot.js` | Services chatbot browser behavior |
| `favicon.svg` | Browser tab and bookmark icon |
| `_headers` | Static asset cache policy |

Keep CSS and JavaScript paths stable unless every page reference is updated and tested.

## Back-end and integrations

| Location | Responsibility |
| --- | --- |
| `worker/src/index.js` | Cloudflare API routes and request handling |
| `worker/wrangler.toml` | API Worker name, entry point, cron and non-secret variables |
| `worker/package.json` | Wrangler scripts and development dependency |
| `worker/migrations/` | Contact and quote database migrations |
| `supabase/migrations/` | Application database migrations |
| `google-apps-script/Code.gs` | Apps Script receiver and notification integration |

The website Worker and API Worker are separate services. Keep API deployment configuration inside `worker/`; do not copy it to the repository root or point the website service at the API directory.

## Documentation and GitHub collaboration

- `README.md`: project overview, setup, architecture and contributor checklist.
- `worker/README.md`: API setup, secrets, database preparation and troubleshooting.
- `docs/`: focused architecture, repository and deployment notes.
- `.github/`: pull request templates and future repository automation.

## Database migration rules

1. Use a new, timestamped SQL file for each schema change.
2. Keep application migrations in `supabase/migrations/`.
3. Keep API-specific contact and quote migrations in `worker/migrations/`, matching the current deployment guide.
4. Never silently edit a migration that may already have run in production.
5. Explain the target project and execution order in the PR description.
6. Never include production records, credentials or real applicant details in fixtures or commits.

## Safe organization principles

- Prefer clearer documentation and small additions over moving production files.
- Keep public URLs, form endpoint paths and Cloudflare service names stable.
- Keep secrets in Cloudflare secret storage and local-only environment files.
- Review the website and API as separate deployable services.
