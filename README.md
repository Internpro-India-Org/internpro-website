# INTERNPRO INDIA — Website

The INTERNPRO INDIA website is a responsive, multi-page static front end hosted on Cloudflare. The Apply form is connected to a separate Cloudflare Worker API, with Supabase as the primary application database and Google Sheets as a secondary copy.

## Website pages

- `index.html` — home page
- `programmes.html` — programme overview
- `web-development.html` — Web Development programme
- `digital-marketing.html` — Digital Marketing programme
- `about.html` — about INTERNPRO INDIA and its founder
- `how-it-works.html` — learner journey
- `apply.html` — internship/programme application form
- `contact.html` — contact information and contact form

## Project structure

| Path | Purpose |
| --- | --- |
| `css/style.css` | Shared website styling |
| `js/script.js` | Front-end interactions, navigation, animations and Apply-form handling |
| `js/config.js` | Public application and contact API endpoint configuration |
| `worker/` | Separate Cloudflare API Worker for applications and contact messages |
| `supabase/migrations/` | SQL schema/migrations for application records |\n| `worker/migrations/` | SQL migration for contact messages |
| `google-apps-script/Code.gs` | Google Apps Script endpoint that receives the Sheets copy |
| `robots.txt` | Search-engine crawling instructions |
| `sitemap.xml` | Public website sitemap |

## Application submission flow

1. A visitor submits the form on `apply.html`.
2. The browser sends the application to the Cloudflare Worker endpoint configured in `js/config.js`.
3. The Worker validates the request and stores the application in the Supabase `applications` table.
4. The Worker sends a secondary copy to Google Sheets.
5. A scheduled Worker task retries Sheets synchronisation when a saved application has not yet synced. The receiver uses the application UUID to avoid duplicate rows.

Supabase is the source of truth. A temporary Google Sheets outage should not discard an application already saved in Supabase.

**API endpoint currently configured:** `https://internpro-application-api.internproindia.workers.dev/api/applications`

## Contact message flow\n\n1. A visitor submits the form on `contact.html`.\n2. The browser sends the message to `/api/contact` on the same Cloudflare API Worker.\n3. The Worker validates the fields, checks the website origin and honeypot, and stores the message in the Supabase `contact_messages` table.\n4. Contact messages are kept separate from internship applications and are not sent to Google Sheets.\n\nBefore deploying this endpoint, run `worker/migrations/001_create_contact_messages.sql` once in the Supabase SQL Editor. The Worker uses the existing server-side `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` secrets; never expose them in front-end code.\n\n## Run the website locally

This is a static HTML/CSS/JavaScript project; no front-end package installation is required.

1. Clone or download this repository.
2. Open the project folder.
3. Start any local static web server, or open `index.html` in a browser.

For example, if Python is installed:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

The live application form submits to the configured Cloudflare API. Local testing requires the API to allow the local origin; do not weaken production CORS settings just to test locally.

## Deployment

The public website and application API are separate Cloudflare services:

- **Website:** deploy the site using the existing website hosting configuration. Do not replace or rename the website Worker when deploying the API.
- **Application API:** create/connect a separate Cloudflare Worker named `internpro-application-api`, with its root directory set to `/worker`. Its Wrangler configuration is `worker/wrangler.toml`.

Detailed Supabase, Google Sheets, Cloudflare Worker, secret configuration, deployment and verification steps are documented in [`worker/README.md`](worker/README.md).

The API endpoint in `js/config.js` must match the deployed API URL and end with `/api/applications`. The API's `ALLOWED_ORIGIN` must match the exact public website origin.

## Required server-side configuration

Configure these as **secrets** in the application API Worker, not in front-end JavaScript:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `GOOGLE_SHEETS_WEBHOOK_URL`
- `GOOGLE_SHEETS_WEBHOOK_SECRET`

Never commit secret values, service-role keys, private credentials or personal application data to this repository. Only the public API URL belongs in `js/config.js`.

## Forms and current limitations

- The **Apply form** is intended to submit application records through the separate API described above. A successful deployment alone does not prove submissions are working; verify the record in Supabase and its corresponding Google Sheets row.
- The **Contact form** posts to `/api/contact` and stores messages in the separate Supabase `contact_messages` table after its migration has been applied.
- There is no admin dashboard in this project.

## Pre-launch checklist

- Confirm the website and API are deployed as separate Cloudflare services.
- Verify the API URL and `ALLOWED_ORIGIN`.
- Confirm all four API secrets are configured in Cloudflare.
- Submit a test application and verify it in Supabase and Google Sheets.
- Review Cloudflare, Supabase and Google Apps Script usage against their current plan limits.
- Check all public contact details, programme descriptions, eligibility, fees, duration and certificate claims before publishing.

Use accurate descriptions of each programme and opportunity. Do not claim government or university accreditation unless it has been formally authorised. Protect applicant information and restrict database and spreadsheet access to authorised people.


## SEO and search indexing

- Public content pages have page-specific titles, meta descriptions, canonical URLs and social metadata.
- The home page describes the organisation and website with Schema.org structured data; the About page references the same organisation entity and founder profile.
- `robots.txt` allows crawling and points crawlers to `sitemap.xml`.
- The application form is marked `noindex,follow` and is intentionally excluded from the XML sitemap because it is a transactional form rather than a useful search landing page.
- A branded SVG favicon is provided at `favicon.svg`.
- Main page content remains visible when JavaScript is unavailable, and pages include skip navigation and keyboard focus styles.

### Before expecting search growth

1. Prefer a branded custom domain over the temporary `workers.dev` hostname when one is available. If the public domain changes, update every canonical URL, Open Graph URL, structured-data URL, `robots.txt` sitemap URL and sitemap entry together, then configure permanent redirects from the old host where possible.
2. Verify the preferred domain in Google Search Console, submit `/sitemap.xml`, and inspect the home page and each important programme page. Request indexing after the final production deployment.
3. Publish genuinely useful, original programme information: syllabus, intended learner, delivery format, duration, fees, eligibility, support, project expectations and completion criteria. Only publish details that INTERNPRO INDIA can substantiate.
4. Keep programme details, contact information and founder information accurate and current. Earn relevant mentions and links through legitimate partnerships and useful resources; do not buy links or use keyword stuffing.
5. Monitor Search Console indexing, queries, clicks and Core Web Vitals over time. Search rankings and indexing are not guaranteed by metadata or structured data alone.
