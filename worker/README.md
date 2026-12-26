# Application API deployment

The static site posts the Apply form and Contact form to this separate Cloudflare Worker. Supabase is the source of truth; Google Sheets is a secondary copy. A 15-minute Cron Trigger retries rows whose `google_sheet_synced_at` is still null. The Apps Script receiver deduplicates by application UUID, so retries do not create duplicate rows.

> **Important deployment separation:** Do not change the existing `internpro-website` Worker or point it at this folder. It is the website's existing production service. Create a second Worker named `internpro-application-api` and connect that new service to this same GitHub repository. Its root directory must be `/worker`, so Wrangler uses `worker/wrangler.toml` and deploys `src/index.js` without replacing the website Worker.

## 1. Supabase

1. Create a Supabase project.
2. Open **SQL Editor** and run `supabase/migrations/202612110001_create_applications.sql` from the repository.
3. Run `supabase/migrations/202612260001_add_application_source.sql` in the SQL Editor to add the referral-source column. This migration preserves older rows with an unknown source.
4. Copy the project URL and the **service_role** key from Project Settings → API. Never put the service-role key in website JavaScript or commit it.

## Contact messages\n\nBefore enabling the Contact form endpoint, run `worker/migrations/001_create_contact_messages.sql` once in the Supabase SQL Editor. It creates `public.contact_messages` with row-level security enabled and no public policies. The Worker writes using the existing `SUPABASE_SERVICE_ROLE_KEY` secret. Contact messages are stored separately and are not copied to Google Sheets.\n\n## 2. Google Sheets receiver

1. Create a Google spreadsheet for applications.
2. Open Extensions → Apps Script and paste `google-apps-script/Code.gs` from the repository.
3. In Apps Script → Project Settings → Script Properties, add:
   - `SPREADSHEET_ID`: the ID from the spreadsheet URL
   - `SHEET_NAME`: `Applications` (or your preferred tab name)
   - `GOOGLE_SHEETS_WEBHOOK_SECRET`: a long random secret
4. Deploy → New deployment → Web app. Execute as **Me** and allow access to **Anyone**. Copy the Web App URL ending in `/exec`.
5. The secret is checked inside the script; do not put it in the page.

## 3. Create the separate Cloudflare Worker

1. In Cloudflare, open **Workers & Pages** → **Create** → **Worker** and create a new service named `internpro-application-api`. Do not reuse or rename `internpro-website`.
2. Open the new Worker’s **Settings → Builds** and connect the GitHub repository `Internpro-India-Org/internpro-website`.
3. Set the production branch to `main`.
4. Set **Root directory** to `/worker`.
5. Set **Build command** to `None` (leave empty).
6. Set **Deploy command** to `npx wrangler deploy --config wrangler.toml`.
7. Save and trigger the first deployment. Confirm the service being deployed is `internpro-application-api`, not `internpro-website`.

The Wrangler config is in this directory: `worker/wrangler.toml`. It sets the Worker name, entry point, and 15-minute Cron Trigger. Do not move this config to the repository root.

### Configure Worker secrets

In the new `internpro-application-api` Worker, open **Settings → Variables and Secrets** and add these as **Secrets** (not plain text variables):

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `GOOGLE_SHEETS_WEBHOOK_URL`
- `GOOGLE_SHEETS_WEBHOOK_SECRET`

Set `ALLOWED_ORIGIN` in `worker/wrangler.toml` to the exact public website origin (scheme + hostname, no path), for example `https://www.example.com`. Do not guess this value; use the actual URL serving `apply.html`. Commit that configuration change and allow the new Worker to redeploy.

The Worker URL will be `https://internpro-application-api.<your-workers-subdomain>.workers.dev`. Copy the exact URL shown by Cloudflare and update `js/config.js` so `window.INTERNPRO_APPLICATION_API_URL` ends with `/api/applications` and `window.INTERNPRO_CONTACT_API_URL` ends with `/api/contact`. Commit that change to `main` so the website hosting deployment publishes it.

If the website must call the API on its own custom domain (same-origin path), configure a suitable Worker route separately. For the simpler initial setup, use the Worker `workers.dev` URL and set CORS to the exact website origin.

## 4. Verify

1. Submit a test application using a real email address you control.
2. Confirm one row appears in Supabase → Table Editor → `applications`.
3. Confirm the matching row appears in the Google Sheet.
4. If Sheets is temporarily unavailable, the application remains safely stored in Supabase and is retried automatically.
5. Check the new API Worker logs and confirm a successful request. Do not treat a green deployment status alone as proof that form submissions work.

## Security notes

- The public site contains only the API URL, never Supabase credentials or the Sheets secret.
- RLS is enabled and no visitor read/write policies are created. The Worker alone uses the service-role key.
- Add a Cloudflare WAF rate-limiting rule for `POST /api/applications and POST /api/contact` before public launch. The form includes a honeypot field, but it is not a replacement for rate limiting or CAPTCHA.
- Restrict access to the Supabase project and Google spreadsheet to authorized staff. These records contain personal information.


## Applicant acknowledgement email and screening

The Apps Script receiver can send an automatic receipt email using Google Apps Script's built-in `MailApp`; no SMS gateway or paid email API is required. The email is sent from the Google account that owns the Apps Script deployment, with `internproindia@gmail.com` as the reply-to address.

After updating `google-apps-script/Code.gs`:

1. In the Apps Script editor, select `authorizeEmailSending` and click **Run** once. Complete Google's permission prompt. This checks the daily sending quota but does not send an email.
2. Save the project, then Deploy → Manage deployments → Edit → **New version** → Deploy. Keep the existing Web App deployment URL and existing Script Properties.
3. Submit one test application using an email address you control. Confirm the Applications sheet shows `Acknowledgement Email Status = SENT` and a sent timestamp, and check the inbox/spam folder.
4. If a message is marked `FAILED`, fix the reported cause and use the spreadsheet menu **InternPro Tools → Retry failed acknowledgement emails**.

Only newly received applications are automatically acknowledged. Existing historical rows with blank email status are not automatically emailed. Google Apps Script email quotas apply and vary by account.

For a small screening team, use the Applications sheet as a lightweight tracker. Add team-only columns such as `Assigned Reviewer`, `Screening Status`, `Screening Score`, `Screening Notes`, `Interview Date`, and `Last Contacted`. Suggested status values: `New`, `Under Review`, `Shortlisted`, `Interview Scheduled`, `Selected`, `Not Selected`, and `On Hold`. Share the spreadsheet only with the team members who need applicant data; do not make it public.
