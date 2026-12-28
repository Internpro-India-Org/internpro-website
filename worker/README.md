# InternPro India — Application API Worker

This directory contains the separate Cloudflare Worker API used by the public website. It is deployed independently from the static website.

- **Worker name:** `internpro-application-api`
- **Worker config:** `wrangler.toml` (this directory)
- **Entry point:** `src/index.js`
- **Website endpoint configuration:** `../js/config.js`

> **Deployment separation:** Do not point the existing `internpro-website` service at this directory. The website and API are separate production services.

## Responsibilities

| Route | Purpose | Primary storage |
| --- | --- | --- |
| `POST /api/applications` | Internship applications | Supabase `applications` |
| `POST /api/contact` | Contact messages | Supabase `contact_messages` |
| `POST /api/quotes` | Free Quote enquiries | Supabase `quote_requests` |

Application records are synchronised to Google Sheets as a secondary copy. Contact messages are not currently synchronised to Google Sheets. Quote notification delivery uses the existing Apps Script integration. Supabase remains the primary data store.

The configured 15-minute Cron Trigger handles the existing retry tasks. Do not change its schedule or retry behavior without testing the production workflow.

## 1. Supabase setup

Apply the SQL migrations to the intended Supabase project, in their documented order.

### Applications

Run the files in `../supabase/migrations/` in timestamp order. These create the applications table and add application fields, idempotency and duplicate-programme protection.

The duplicate protection is intentional: the same applicant (matching email and phone) cannot apply to the same programme twice, but may apply to a different programme. Existing records are not automatically deleted.

### Contact messages and quotes

Run the following files from this directory in the Supabase SQL Editor, in order:

1. `migrations/001_create_contact_messages.sql`
2. `migrations/002_create_quote_requests.sql`
3. `migrations/003_all_form_duplicate_protection.sql`

The third migration adds a unique idempotency key for contact submissions and updates application duplicate matching to normalize email, phone digits and programme names. Quote requests already have a unique idempotency key. Existing records are retained; no rows are deleted or rewritten. Apply each migration once. Do not edit an already-applied production migration; create a new migration for a future schema change.

## 2. Google Sheets application receiver

The Apps Script source is in `../google-apps-script/Code.gs`.

1. Create or select the authorised application spreadsheet.
2. Open Extensions → Apps Script and use the repository's Apps Script source.
3. Configure the required spreadsheet ID, sheet name and shared secret as Script Properties.
4. Deploy the web app using the authorised account and copy its deployed `/exec` URL.
5. Configure the corresponding webhook URL and secret in the API Worker. Keep the secret in Worker Secrets, not in source control.
6. Redeploy the Apps Script web app after changing its code or required permissions.

The receiver deduplicates application sync using the application UUID. Supabase remains the source of truth if the spreadsheet is temporarily unavailable.

## 3. Cloudflare deployment

In Cloudflare, configure the separate API Worker:

1. Create or open the Worker named `internpro-application-api`.
2. Connect the repository `Internpro-India-Org/internpro-website`.
3. Set the API service root directory to `/worker`.
4. Use no build command for this plain JavaScript Worker.
5. Deploy with Wrangler using this directory's configuration: `npx wrangler deploy --config wrangler.toml`.
6. Confirm the deployed service name is `internpro-application-api`.

Keep the API service's deployment settings separate from the website service. Do not alter the website service's root, build command or deploy command to deploy this Worker.

## 4. Worker variables and secrets

Configure the following in the API Worker settings:

**Secrets**
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `GOOGLE_SHEETS_WEBHOOK_SECRET`

**Configuration**
- `ALLOWED_ORIGIN`: exact public website origin, including scheme and hostname, without a path.
- `GOOGLE_SHEETS_WEBHOOK_URL`: deployed Apps Script endpoint.

Use Cloudflare's secret storage for credentials. Do not commit secret values or copy them into browser-side files. Keep the public endpoint URLs in `../js/config.js`.

## 5. Verification

After deployment, test each route with a controlled test submission:

- Application: confirm one row in Supabase `applications` and its secondary Google Sheets copy.
- Contact: confirm the message in Supabase `contact_messages`.
- Quote: confirm the enquiry in Supabase `quote_requests` and verify notification status.

Check the API Worker logs for request errors. A successful deployment alone does not prove that form submission and downstream integrations work.

## Security and cost safeguards

- Keep Supabase service-role credentials and webhook secrets out of Git.
- Restrict Supabase and spreadsheet access to authorised staff.
- Keep rate limiting and input validation enabled for public form routes.
- Do not remove idempotency or duplicate-application protection.
- Check current Cloudflare, Supabase and Apps Script quotas before increasing usage.
- Do not upgrade to a paid plan or enable paid services without the project owner's approval.

## Troubleshooting

- **CORS / failed fetch:** verify the browser endpoint in `../js/config.js` and the API's exact `ALLOWED_ORIGIN`.
- **Missing table:** confirm the relevant SQL migration ran in the same Supabase project used by the Worker.
- **Application missing from Sheets:** first confirm the Supabase application record exists, then inspect Worker logs, Apps Script deployment and sync status.
- **Quote email not received:** inspect Apps Script authorization, notification logs and the Google account's current MailApp quota.


## 6. Free-tier API abuse protection

The Worker configuration defines three Cloudflare Workers Rate Limiting bindings:
- `APPLICATION_RATE_LIMITER`: 20 requests per 60 seconds per client IP and application route.
- `CONTACT_RATE_LIMITER`: 20 requests per 60 seconds per client IP and contact route.
- `QUOTE_RATE_LIMITER`: 20 requests per 60 seconds per client IP and quote route.

The Worker uses Cloudflare's `CF-Connecting-IP` header for the key and does not trust client-supplied forwarding headers. Counters are approximate and local to each Cloudflare location; they are an abuse-reduction measure, not a strict global quota. Confirm the proposed numeric namespace IDs are unused in the Cloudflare account before deployment. Review thresholds against genuine student traffic before tightening them.

A missing or failing rate-limit binding fails closed. Do not deploy until the three bindings are present in the Worker configuration.

## 7. Optional Turnstile form challenge

Turnstile is dormant by default. To enable it later:
1. Create a Turnstile widget for the exact public website hostname.
2. Set its public site key in `js/config.js` as `INTERNPRO_TURNSTILE_SITE_KEY`.
3. Add the matching secret key to the API Worker as the secret `TURNSTILE_SECRET_KEY`.
4. Deploy the website and API only after reviewing and approving their separate deployment changes.
5. Test all three forms, including invalid, expired and reused tokens.

The frontend renders a widget only when the public site key is non-empty. The API verifies tokens with Cloudflare Siteverify and checks that the returned hostname matches `ALLOWED_ORIGIN`. If only one key is configured, requests fail closed. No Turnstile keys are included in this pull request. Never put the secret key in browser code or Git.

## 8. Security event monitoring

The Worker emits structured warning events for origin rejection, rate limiting, honeypot triggers, Turnstile rejection, missing/failing rate-limit configuration and request processing errors. Events intentionally exclude applicant names, emails, phone numbers, message bodies, IP addresses, tokens and secrets. View logs under **Workers & Pages → internpro-application-api → Observability → Logs**. Existing Cloudflare Observability settings are not changed by this pull request.

## 9. Automated tests

Run from `worker/`:
```sh
npm test
```

The tests use Node's built-in test runner and mocked upstream calls. They cover origin and route protection, rate-limit rejection, honeypot behavior, duplicate applications, contact and quote submissions, and Turnstile fail-closed behavior. They do not call production services.
