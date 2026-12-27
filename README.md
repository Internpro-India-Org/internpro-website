# InternPro India — Website

Official public website for InternPro India. The site presents internship programmes and business services, including AI automation, web development, digital marketing and HR solutions.

- **Live website:** https://internpro-website.internproindia.workers.dev/
- **Repository:** https://github.com/Internpro-India-Org/internpro-website
- **Production API:** `internpro-application-api` (separate Cloudflare Worker)

## Start here

This is a static HTML/CSS/JavaScript website. No front-end package installation is required.

```bash
git clone https://github.com/Internpro-India-Org/internpro-website.git
cd internpro-website
python3 -m http.server 8000
```

Open http://localhost:8000.

The forms use the configured production API by default. Do not weaken production CORS settings to enable local testing.

## Website pages

| Page | Purpose |
| --- | --- |
| `index.html` | Homepage |
| `about.html` | Organisation and founder |
| `services.html` | Business services overview |
| `ai-automation.html` | AI and business automation |
| `web-development-services.html` | Website and web development services |
| `digital-marketing-services.html` | Digital marketing services |
| `hr-solutions.html` | HR solutions |
| `programmes.html` | Internship programmes |
| `web-development.html` | Web Development programme |
| `digital-marketing.html` | Digital Marketing programme |
| `how-it-works.html` | Programme journey |
| `apply.html` | Internship application |
| `contact.html` | Contact form |
| `terms.html` | Terms and conditions |

## Repository map

```text
.
├── index.html, about.html, ...       # Public pages (kept at root for URL stability)
├── css/                              # Shared stylesheets
├── js/                               # Browser-side configuration and scripts
├── worker/                           # Separate Cloudflare API Worker
│   ├── src/                           # API implementation
│   ├── migrations/                    # Worker-related Supabase SQL
│   └── wrangler.toml                  # Worker deployment configuration
├── supabase/migrations/              # Application database migrations
├── google-apps-script/               # Google Sheets integration
├── docs/                             # Project and deployment documentation
├── .github/                          # Contribution templates and workflows
├── robots.txt, sitemap.xml           # Search engine discovery
├── _headers                          # Static asset cache headers
└── favicon.svg                       # Site icon
```

See [Repository structure and file ownership](docs/REPOSITORY-STRUCTURE.md) for the fuller guide and [deployment boundaries](docs/DEPLOYMENT-BOUNDARIES.md) before changing hosting configuration.

## Forms and data flow

The browser-side endpoints are configured in `js/config.js`. The API is deployed separately from the static website.

- **Applications:** `apply.html` → `POST /api/applications` → Supabase `applications` table → secondary Google Sheets sync.
- **Contact messages:** `contact.html` → `POST /api/contact` → Supabase `contact_messages` table.
- **Free Quote requests:** website quote form → `POST /api/quotes` → Supabase `quote_requests` table, with notification handling through the existing Apps Script integration.

Supabase is the primary data store. Google Sheets is a secondary copy for applications, not the source of truth. Contact messages are not currently copied to Google Sheets.

### Database migrations

Apply each migration once, in order, to the intended Supabase project:

- Application table and application changes: `supabase/migrations/`
- Contact and quote tables: `worker/migrations/`

Do not delete or rewrite already-applied migrations. Add a new timestamped migration for future schema changes.

## Deployment overview

- **Website:** keep using the existing Cloudflare website service and its current repository root.
- **API:** deploy the separate Worker `internpro-application-api` from the `worker/` directory using `worker/wrangler.toml`.
- **API secrets:** configure credentials in Cloudflare Worker Secrets, never in browser JavaScript or committed files.

Detailed steps and safeguards are in [worker/README.md](worker/README.md) and [docs/DEPLOYMENT-BOUNDARIES.md](docs/DEPLOYMENT-BOUNDARIES.md).

## Security and cost guardrails

- Never commit Supabase service-role keys, webhook secrets, API tokens, private applicant data or local `.dev.vars` files.
- Keep the public API URLs in `js/config.js`; keep credentials server-side.
- Restrict Supabase and spreadsheet access to authorised staff.
- Continue using the existing free-tier setup unless the project owner explicitly approves a change. Check current quotas before increasing usage or enabling paid services.
- Do not remove duplicate-application protection or idempotency safeguards without a reviewed replacement.

## SEO files

- `robots.txt` — crawler instructions and sitemap reference.
- `sitemap.xml` — public landing pages.
- `llms.txt` — concise site information for AI-assisted discovery.
- `BingSiteAuth.xml` — Bing Webmaster verification file.

Keep canonical URLs, sitemap URLs, structured data and verification files aligned with the actual production hostname. SEO metadata does not guarantee indexing or rankings.

## Before opening a pull request

- [ ] Preserve existing public page URLs and asset paths unless URL migration is explicitly planned.
- [ ] Check all affected navigation links, form endpoints and responsive layouts.
- [ ] Do not change Worker names, root directories, build commands or deploy commands as part of a documentation-only cleanup.
- [ ] Do not commit secrets or personal data.
- [ ] Document any database migration and its execution order.
- [ ] Explain how the change was tested.

All production changes should be reviewed and merged through a pull request.