# INTERNPRO INDIA — Website redesign

A responsive multi-page front-end redesign with a separate stylesheet and JavaScript file.

## Structure
- `index.html` — home page
- `programmes.html` — programme overview
- `web-development.html` — Web Development details
- `digital-marketing.html` — Digital Marketing details
- `about.html` — About
- `how-it-works.html` — learner journey
- `apply.html` — application form
- `contact.html` — contact page
- `css/style.css` — all styling
- `js/script.js` — mobile navigation, reveal animations and Apply form submission
- `js/config.js` — public Cloudflare Worker endpoint configuration
- `worker/` — Cloudflare application API and deployment configuration
- `supabase/migrations/` — application database schema
- `google-apps-script/Code.gs` — secure Google Sheets receiver

## Run locally
Open `index.html` in a browser, or serve this folder with a local static web server.

## Important before publishing
The Apply form is wired to a Cloudflare Worker, Supabase and Google Sheets. It will not accept real submissions until the deployment and secrets are configured; follow [worker/README.md](worker/README.md). The Contact form remains a front-end demo and does not send or store messages. Replace placeholder contact details and confirm programme duration, fees, delivery format, eligibility and certificate criteria before launch. Do not imply government or university accreditation unless formally authorised. Use the word “internship” only where the opportunity is a genuine supervised work placement; otherwise describe it accurately as a training or skill-development programme.
