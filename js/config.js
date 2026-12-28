// Set this to the deployed Cloudflare Worker URL ending in /api/applications.
// Example: https://internpro-application-api.YOUR_SUBDOMAIN.workers.dev/api/applications
window.INTERNPRO_APPLICATION_API_URL = "https://internpro-application-api.internproindia.workers.dev/api/applications";

// Contact form endpoint handled by the same Cloudflare Worker.
window.INTERNPRO_CONTACT_API_URL = "https://internpro-application-api.internproindia.workers.dev/api/contact";

// Dedicated endpoint for Free Quote requests and client enquiry notifications.
window.INTERNPRO_QUOTES_API_URL = 'https://internpro-application-api.internproindia.workers.dev/api/quotes';

// Optional public Turnstile site key. Keep blank until a widget is created for
// the public website hostname and its matching secret is configured on the API.
window.INTERNPRO_TURNSTILE_SITE_KEY = "";
