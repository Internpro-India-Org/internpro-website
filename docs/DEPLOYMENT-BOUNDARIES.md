# Deployment boundaries and change-safety guide

InternPro India has two separate Cloudflare services. A repository cleanup must not accidentally deploy the API as the public website or replace the API with static-site output.

## 1. Public website

- Existing service: `internpro-website`
- Public origin: `https://internpro-website.internproindia.workers.dev`
- Source: static HTML, CSS, JavaScript and public metadata in this repository.
- Preserve the current website root and root-level HTML page paths.
- Preserve `css/`, `js/`, `robots.txt`, `sitemap.xml`, `_headers` and favicon paths.

Do not change the website service's root directory, build command or deploy command as part of repository organization.

## 2. Application API

- Existing service: `internpro-application-api`
- Source directory: `worker/`
- Wrangler configuration: `worker/wrangler.toml`
- Entry point: `worker/src/index.js`
- Cron trigger: every 15 minutes, as currently configured.

The API service must continue to use its own Cloudflare configuration and secrets. Its deployment settings are managed separately from the website's settings.

## 3. Browser-to-API configuration

`js/config.js` contains public endpoint URLs for:

- `/api/applications`
- `/api/contact`
- `/api/quotes`

These are endpoint addresses, not credentials. Never place a Supabase service-role key or webhook secret in this file.

The API's `ALLOWED_ORIGIN` must match the exact production website origin. Change it only when the production origin changes and verify the website/API pair together.

## 4. Database and integration boundaries

- Supabase is the primary database.
- Application schema changes live in `supabase/migrations/`.
- Contact and quote migrations live in `worker/migrations/`.
- Google Sheets is a secondary application-data destination.
- Apps Script notification delivery has its own Google authorization and quota requirements.

Do not change table names, API payload fields, duplicate-application checks, idempotency behavior, cron retry logic or Apps Script property names in a repository-organization PR.

## 5. Safe release checklist

Before merging a production-affecting PR:

- [ ] Confirm which Cloudflare service will deploy the change.
- [ ] Confirm the service root and Wrangler configuration are unchanged unless explicitly intended.
- [ ] Check relative asset paths and navigation URLs.
- [ ] Check application, contact and quote endpoint URLs.
- [ ] Review SQL migrations for order and production impact.
- [ ] Confirm no secrets or personal data are included.
- [ ] Test affected forms and confirm records reach the intended destination.
- [ ] Check Cloudflare and Supabase usage against existing plan limits.

A documentation-only or repository-organization PR should not require a database migration or a change to either Cloudflare deployment configuration.