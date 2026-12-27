# INTERNPRO INDIA — Website

INTERNPRO INDIA is a responsive, multi-page website for an AI-powered business solutions and talent ecosystem. It presents business automation, technology development, HR services, digital solutions and practical internship programmes. The public website is hosted separately from its server-side form API.

## Website pages

- `index.html` — hybrid ecosystem homepage and primary business/student entry point
- `services.html` — business services overview and enquiry flow
- `ai-automation.html` — agentic AI, automation, ERP integrations and business analytics
- `hr-solutions.html` — HR and workforce solutions
- `web-development-services.html` — business technology and website development
- `digital-marketing-services.html` — digital marketing and SEO services
- `programmes.html` — internship and career development programme overview
- `web-development.html` — Web Development programme
- `digital-marketing.html` — Digital Marketing programme
- `about.html` — organisation and founder information
- `how-it-works.html` — learner journey
- `apply.html` — programme application form
- `contact.html` — contact information and contact form

## Project structure

| Path | Purpose |
| --- | --- |
| `css/style.css` | Shared website styling |
| `js/script.js` | Front-end interactions, navigation and form handling |
| `js/config.js` | Public application and contact API endpoint configuration |
| `worker/` | Separate Cloudflare Worker API for application and contact submissions |
| `supabase/migrations/` | SQL migrations for application records |
| `worker/migrations/` | SQL migration for contact messages |
| `google-apps-script/Code.gs` | Google Apps Script endpoint for application-sheet synchronisation |
| `robots.txt` | Search-engine crawling instructions |
| `sitemap.xml` | Public website sitemap |
| `favicon.svg` | Website favicon |

## Form architecture

The website sends form submissions to the separate Cloudflare Worker configured in `js/config.js`.

### Apply form

1. A visitor submits `apply.html`.
2. The browser sends the application to `/api/applications`.
3. The Worker validates the submission and stores it in the Supabase `applications` table.
4. The Worker sends a secondary copy to Google Sheets.
5. A scheduled Worker task retries Google Sheets synchronisation for application records that have not synced.

Supabase is the primary application database. Google Sheets is a secondary copy and should not be treated as the source of truth.

### Contact form

1. A visitor submits `contact.html`.
2. The browser sends the message to `/api/contact`.
3. The Worker validates the name, email and message, checks the allowed website origin and honeypot field, and inserts the message into Supabase's `contact_messages` table.
4. Contact messages are separate from applications and are not copied to Google Sheets.

The contact email validation rule has been corrected to accept standard valid email addresses. Verify successful submissions by checking for the new record in Supabase.

Before using the contact endpoint, apply `worker/migrations/001_create_contact_messages.sql` in the Supabase SQL Editor. This migration creates the `contact_messages` table and restricts direct access to the server-side service role.

### Production API endpoints

- Applications: `https://internpro-application-api.internproindia.workers.dev/api/applications`
- Contact messages: `https://internpro-application-api.internproindia.workers.dev/api/contact`

The API's `ALLOWED_ORIGIN` must exactly match the public website origin:
`https://internpro-website.internproindia.workers.dev`

## Run locally

This is a static HTML, CSS and JavaScript project; no front-end package installation is required.

1. Clone or download the repository.
2. Open the project directory.
3. Start a local static web server. For example, with Python:

```bash
python3 -m http.server 8000
```

4. Open `http://localhost:8000`.

The forms use the configured production API by default. Local form testing requires the API to explicitly allow the local origin. Do not weaken production CORS settings just to test locally.

## Deployment

The website and API are separate Cloudflare services:

- **Website:** deploy the static website using the existing Cloudflare website configuration.
- **API:** deploy the separate Cloudflare Worker named `internpro-application-api`, using `worker/wrangler.toml` as its Wrangler configuration.

The API endpoint values in `js/config.js` must match the deployed API URL. The API's `ALLOWED_ORIGIN` must match the exact public website origin.

For detailed API setup, database migrations, Google Sheets integration, deployment and troubleshooting instructions, see [`worker/README.md`](worker/README.md).

## Server-side configuration and secrets

Configure the following as secrets or environment values in the API Worker, as appropriate for the existing Worker configuration:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `GOOGLE_SHEETS_WEBHOOK_URL`
- `GOOGLE_SHEETS_WEBHOOK_SECRET`
- `ALLOWED_ORIGIN`

Never commit secret values, service-role keys, private credentials or personal applicant data. The browser-side `js/config.js` should contain only public endpoint URLs, never database credentials.

## Data and privacy notes

- Application records are stored in Supabase's `applications` table.
- Contact messages are stored in Supabase's `contact_messages` table.
- Application records are synchronised to Google Sheets as a secondary copy.
- Contact messages are not currently synchronised to Google Sheets.
- This repository does not include an admin dashboard.

After testing either form, verify the corresponding record in Supabase. For applications, also verify the secondary Google Sheets copy and sync status.

## Pre-launch checklist

- [ ] Confirm the website and API are deployed as separate Cloudflare services.
- [ ] Confirm both API URLs in `js/config.js`.
- [ ] Confirm `ALLOWED_ORIGIN` matches the exact production website origin.
- [ ] Confirm the required Supabase and Google Sheets configuration is present in the API Worker.
- [ ] Confirm the application and contact SQL migrations have been applied in the intended Supabase project.
- [ ] Submit a test application and verify it in Supabase and Google Sheets.
- [ ] Submit a test contact message and verify it in `contact_messages`.
- [ ] Review Cloudflare, Supabase and Google Apps Script usage against their current plan limits.
- [ ] Check public contact details, programme descriptions, eligibility, fees, duration and certificate claims before publishing.

Protect applicant and contact information. Restrict database and spreadsheet access to authorised people. Do not claim government or university accreditation unless it has been formally authorised.

## SEO and search indexing

- Public content pages use page-specific titles, meta descriptions, canonical URLs and social metadata.
- The home page includes organisation structured data; the About page provides organisation and founder information.
- `robots.txt` allows crawling and points crawlers to `sitemap.xml`.
- The application form is intended to be `noindex,follow` and is excluded from the XML sitemap because it is a transactional form rather than a search landing page.
- A branded SVG favicon is provided at `favicon.svg`.
- Pages include skip navigation and keyboard-focus support.

### Ongoing SEO work

1. Verify the preferred website property in Google Search Console, submit `/sitemap.xml`, and inspect the home page and important programme pages.
2. If moving to a custom domain, update canonical URLs, Open Graph URLs, structured-data URLs, the sitemap and `robots.txt` together. Configure redirects from the previous hostname where possible.
3. Publish original, useful programme information, including syllabus, intended learners, delivery format, duration, fees, eligibility and completion criteria. Only publish details the organisation can substantiate.
4. Keep programme, contact and founder information accurate and current.
5. Earn relevant links through legitimate partnerships and useful resources; avoid purchased links and keyword stuffing.
6. Monitor Search Console indexing, search queries, clicks and Core Web Vitals. Metadata and structured data do not guarantee indexing or rankings.

## Free-tier and cost policy

The project is intended to use the existing free-tier services. Check current Cloudflare, Supabase and Google Apps Script quotas and usage before increasing traffic or changing plans. Do not upgrade a service or enable paid features without approval from the project owner.
