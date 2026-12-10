# Application API deployment

The static site posts only the Apply form to this Worker. Supabase is the source of truth; Google Sheets is a secondary copy. A 15-minute Cron Trigger retries rows whose `google_sheet_synced_at` is still null. The Apps Script receiver deduplicates by application UUID, so retries do not create duplicate rows.

## 1. Supabase

1. Create a Supabase project.
2. Open **SQL Editor** and run `supabase/migrations/202612110001_create_applications.sql`.
3. Copy the project URL and the **service_role** key from Project Settings → API. Never put the service-role key in website JavaScript or commit it.

## 2. Google Sheets receiver

1. Create a Google spreadsheet for applications.
2. Open Extensions → Apps Script and paste `google-apps-script/Code.gs`.
3. In Apps Script → Project Settings → Script Properties, add:
   - `SPREADSHEET_ID`: the ID from the spreadsheet URL
   - `SHEET_NAME`: `Applications` (or your preferred tab name)
   - `GOOGLE_SHEETS_WEBHOOK_SECRET`: a long random secret
4. Deploy → New deployment → Web app. Execute as **Me** and allow access to **Anyone**. Copy the Web App URL ending in `/exec`.
5. The secret is checked inside the script; do not put it in the page.

## 3. Cloudflare Worker

From the repository root:

```sh
cd worker
npx wrangler secret put SUPABASE_URL
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
npx wrangler secret put GOOGLE_SHEETS_WEBHOOK_URL
npx wrangler secret put GOOGLE_SHEETS_WEBHOOK_SECRET
npx wrangler deploy
```

For each prompt, enter the corresponding value. Set `ALLOWED_ORIGIN` in `worker/wrangler.toml` to the exact site origin (scheme + hostname, no path), then deploy again. If using a custom domain, use that public origin. Configure the Worker route for `YOUR_DOMAIN/api/*` if the site is served on a custom domain; alternatively expose the Worker at the same origin path through Cloudflare routing.

The Worker Cron Trigger retries unsynced Sheets rows every 15 minutes. Check Worker logs after the first test submission.

## 4. Verify

1. Submit a test application using a real email address you control.
2. Confirm one row appears in Supabase → Table Editor → applications.
3. Confirm the matching row appears in the Google Sheet.
4. If Sheets is temporarily unavailable, the application remains safely stored in Supabase and is retried automatically.

## Security notes

- The public site contains only the API path, never Supabase credentials or the Sheets secret.
- RLS is enabled and no visitor read/write policies are created. The Worker alone uses the service-role key.
- Add a Cloudflare WAF rate-limiting rule for `POST /api/applications` before public launch. The form includes a honeypot field, but it is not a replacement for rate limiting or CAPTCHA.
- Restrict access to the Supabase project and Google spreadsheet to authorized staff. These records contain personal information.
