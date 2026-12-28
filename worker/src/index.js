const MAX_REQUEST_BYTES = 16 * 1024;

const ALLOWED_QUALIFICATIONS = new Set([
  "Higher Secondary", "Diploma", "Undergraduate", "Postgraduate", "Other"
]);
const ALLOWED_YEARS = new Set([
  "1st year", "2nd year", "3rd year", "4th year", "Graduated"
]);
const ALLOWED_SOURCES = new Set([
  "LinkedIn", "Naukri", "Job4U", "College / University", "Other"
]);
const ALLOWED_PROGRAMMES = new Set(["Web Development", "Digital Marketing"]);

function supabaseBaseUrl(env) {
  return env.SUPABASE_URL.endsWith("/")
    ? env.SUPABASE_URL.slice(0, -1)
    : env.SUPABASE_URL;
}

function json(data, status = 200, origin = "*") {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "access-control-allow-origin": origin,
      "access-control-allow-methods": "POST, OPTIONS",
      "access-control-allow-headers": "content-type",
      "vary": "Origin"
    }
  });
}

function clean(value, max) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

async function readLimitedBody(request, maxBytes) {
  if (!request.body) return "";
  const reader = request.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(body);
}

function validate(body) {
  const application = {
    full_name: clean(body.name, 120),
    email: clean(body.email, 254).toLowerCase(),
    phone: clean(body.phone, 10),
    college: clean(body.college, 160),
    qualification: clean(body.qualification, 40),
    current_year: clean(body.year, 30),
    programme: clean(body.programme, 60),
    source_of_application: clean(body.source, 40),
    message: clean(body.message, 2000),
    consent: body.consent === true
  };

  if (application.full_name.length < 2) throw new Error("Please enter your full name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(application.email)) throw new Error("Please enter a valid email address.");
  if (!/^[6-9][0-9]{9}$/.test(application.phone)) throw new Error("Please enter a valid 10-digit Indian mobile number.");
  if (!application.college) throw new Error("Please enter your college or university.");
  if (!ALLOWED_QUALIFICATIONS.has(application.qualification)) throw new Error("Please select a valid qualification.");
  if (!ALLOWED_YEARS.has(application.current_year)) throw new Error("Please select a valid current year.");
  if (!ALLOWED_PROGRAMMES.has(application.programme)) throw new Error("Please select a valid programme.");
  if (!ALLOWED_SOURCES.has(application.source_of_application)) throw new Error("Please select where you heard about INTERNPRO INDIA.");
  if (!application.consent) throw new Error("Consent is required to submit the application.");
  return application;
}

async function findExistingProgrammeApplication(env, application) {
  const response = await fetch(supabaseBaseUrl(env) + "/rest/v1/rpc/find_existing_programme_application", {
    method: "POST",
    headers: {
      "apikey": env.SUPABASE_SERVICE_ROLE_KEY,
      "authorization": "Bearer " + env.SUPABASE_SERVICE_ROLE_KEY,
      "content-type": "application/json"
    },
    body: JSON.stringify({
      p_email: application.email,
      p_phone: application.phone,
      p_programme: application.programme
    })
  });
  if (!response.ok) throw new Error("Could not check for an existing application.");
  const rows = await response.json();
  return rows[0] || null;
}

async function saveToSupabase(env, application, idempotencyKey) {
  // A person may apply to another programme, but not submit the same
  // programme again with a new browser submission key.
  const existingApplication = await findExistingProgrammeApplication(env, application);
  if (existingApplication) return { record: existingApplication, duplicate: true };

  const response = await fetch(supabaseBaseUrl(env) + "/rest/v1/applications?on_conflict=idempotency_key", {
    method: "POST",
    headers: {
      "apikey": env.SUPABASE_SERVICE_ROLE_KEY,
      "authorization": "Bearer " + env.SUPABASE_SERVICE_ROLE_KEY,
      "content-type": "application/json",
      "prefer": "resolution=ignore-duplicates,return=representation"
    },
    body: JSON.stringify({ ...application, idempotency_key: idempotencyKey })
  });
  if (!response.ok) {
    const detail = await response.text();
    // A concurrent request may have inserted the same programme application
    // after the pre-check. The database trigger serializes this check.
    const duplicate = await findExistingProgrammeApplication(env, application);
    if (duplicate) return { record: duplicate, duplicate: true };
    throw new Error("Database save failed: " + detail.slice(0, 300));
  }
  const rows = await response.json();
  if (rows[0]?.id) return { record: rows[0], duplicate: false };

  // A unique idempotency key means this submission was already saved.
  const existingResponse = await fetch(supabaseBaseUrl(env) +
    "/rest/v1/applications?idempotency_key=eq." + encodeURIComponent(idempotencyKey) + "&select=*&limit=1", {
    headers: {
      "apikey": env.SUPABASE_SERVICE_ROLE_KEY,
      "authorization": "Bearer " + env.SUPABASE_SERVICE_ROLE_KEY
    }
  });
  if (!existingResponse.ok) throw new Error("Could not verify the previous application submission.");
  const existingRows = await existingResponse.json();
  if (!existingRows[0]?.id) throw new Error("Database did not confirm the application save.");
  return { record: existingRows[0], duplicate: true };
}

async function saveContactToSupabase(env, contact, idempotencyKey) {
  const response = await fetch(supabaseBaseUrl(env) + "/rest/v1/contact_messages?on_conflict=idempotency_key", {
    method: "POST",
    headers: {
      "apikey": env.SUPABASE_SERVICE_ROLE_KEY,
      "authorization": "Bearer " + env.SUPABASE_SERVICE_ROLE_KEY,
      "content-type": "application/json",
      "prefer": "resolution=ignore-duplicates,return=representation"
    },
    body: JSON.stringify({ ...contact, idempotency_key: idempotencyKey })
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error("Contact message save failed: " + detail.slice(0, 300));
  }
  const rows = await response.json();
  if (rows[0]?.id) return { duplicate: false };
  const existing = await fetch(supabaseBaseUrl(env) +
    "/rest/v1/contact_messages?idempotency_key=eq." + encodeURIComponent(idempotencyKey) + "&select=id&limit=1", {
    headers: {
      "apikey": env.SUPABASE_SERVICE_ROLE_KEY,
      "authorization": "Bearer " + env.SUPABASE_SERVICE_ROLE_KEY
    }
  });
  if (!existing.ok) throw new Error("Could not verify the previous contact submission.");
  const found = await existing.json();
  if (!found[0]?.id) throw new Error("Database did not confirm the contact message save.");
  return { duplicate: true };
}

function validateContact(body) {
  const contact = {
    name: clean(body.name, 120),
    email: clean(body.email, 254).toLowerCase(),
    message: clean(body.message, 4000)
  };
  if (contact.name.length < 2) throw new Error("Please enter your name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email)) throw new Error("Please enter a valid email address.");
  if (contact.message.length < 10) throw new Error("Please enter a message of at least 10 characters.");
  return contact;
}

function safeDiagnosticMessage(error) {
  // Never log request bodies, credentials, or full upstream responses.
  return String(error?.message || error || "Unknown error")
    .replace(/(service[_ -]?role[_ -]?key|authorization|bearer)\s*[:=]?\s*[^\s,;]+/gi, "$1=[REDACTED]")
    .replace(/eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g, "[REDACTED_TOKEN]")
    .slice(0, 500);
}

function validateQuote(body) {
  const quote = { full_name: clean(body.name, 120), business_name: clean(body.business, 160), email: clean(body.email, 254).toLowerCase(), phone: clean(body.phone, 30), service: clean(body.service, 60), project_details: clean(body.message, 2500) };
  if (quote.full_name.length < 2) throw new Error('Please enter your name.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(quote.email)) throw new Error('Please enter a valid email address.');
  if (!['Web Development','Digital Marketing','HR Solutions','AI & Automation','Multiple Services','Not sure yet'].includes(quote.service)) throw new Error('Please select a valid service.');
  if (quote.project_details.length < 10) throw new Error('Please describe your requirement in at least 10 characters.');
  return quote;
}

async function saveQuoteToSupabase(env, quote, idempotencyKey) {
  const response = await fetch(supabaseBaseUrl(env) + '/rest/v1/quote_requests?on_conflict=idempotency_key', { method:'POST', headers:{ apikey:env.SUPABASE_SERVICE_ROLE_KEY, authorization:'Bearer '+env.SUPABASE_SERVICE_ROLE_KEY, 'content-type':'application/json', prefer:'resolution=ignore-duplicates,return=representation' }, body:JSON.stringify({ ...quote, idempotency_key:idempotencyKey }) });
  if (!response.ok) throw new Error('Quote database save failed: ' + (await response.text()).slice(0,250));
  const rows = await response.json(); if (rows[0]?.id) return { record:rows[0], duplicate:false };
  const existing = await fetch(supabaseBaseUrl(env) + '/rest/v1/quote_requests?idempotency_key=eq.'+encodeURIComponent(idempotencyKey)+'&select=*&limit=1', { headers:{apikey:env.SUPABASE_SERVICE_ROLE_KEY, authorization:'Bearer '+env.SUPABASE_SERVICE_ROLE_KEY} });
  if (!existing.ok) throw new Error('Could not verify the previous quote submission.');
  const found = await existing.json(); if (!found[0]?.id) throw new Error('Database did not confirm the quote save.');
  return { record:found[0], duplicate:true };
}

async function notifyQuoteByEmail(env, quote) {
  if (!env.GOOGLE_SHEETS_WEBHOOK_URL || !env.GOOGLE_SHEETS_WEBHOOK_SECRET) throw new Error('Email notification service is not configured.');
  const response = await fetch(env.GOOGLE_SHEETS_WEBHOOK_URL, { method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify({secret:env.GOOGLE_SHEETS_WEBHOOK_SECRET, quoteNotification:quote}) });
  if (!response.ok) throw new Error('Email notification service returned HTTP '+response.status);
  const result = await response.json(); if (!result.ok) throw new Error(result.error || 'Email notification was not confirmed.');
  const update = await fetch(supabaseBaseUrl(env)+'/rest/v1/quote_requests?id=eq.'+encodeURIComponent(quote.id), { method:'PATCH', headers:{apikey:env.SUPABASE_SERVICE_ROLE_KEY, authorization:'Bearer '+env.SUPABASE_SERVICE_ROLE_KEY, 'content-type':'application/json', prefer:'return=minimal'}, body:JSON.stringify({notification_sent_at:new Date().toISOString(), notification_error:null}) });
  if (!update.ok) throw new Error('Email sent, but notification status could not be saved.');
}

async function retryPendingQuoteNotifications(env, limit=20) {
  const response = await fetch(supabaseBaseUrl(env)+'/rest/v1/quote_requests?select=*&notification_sent_at=is.null&order=created_at.asc&limit='+limit, {headers:{apikey:env.SUPABASE_SERVICE_ROLE_KEY, authorization:'Bearer '+env.SUPABASE_SERVICE_ROLE_KEY}});
  if (!response.ok) throw new Error('Could not load pending quote notifications.');
  for (const quote of await response.json()) { try { await notifyQuoteByEmail(env,quote); } catch(error) { await fetch(supabaseBaseUrl(env)+'/rest/v1/quote_requests?id=eq.'+encodeURIComponent(quote.id), {method:'PATCH',headers:{apikey:env.SUPABASE_SERVICE_ROLE_KEY,authorization:'Bearer '+env.SUPABASE_SERVICE_ROLE_KEY,'content-type':'application/json',prefer:'return=minimal'},body:JSON.stringify({notification_error:String(error.message).slice(0,500)})}); } }
}
async function syncOneToSheet(env, record) {
  if (!env.GOOGLE_SHEETS_WEBHOOK_URL || !env.GOOGLE_SHEETS_WEBHOOK_SECRET) {
    throw new Error("Google Sheets integration is not configured.");
  }
  const response = await fetch(env.GOOGLE_SHEETS_WEBHOOK_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ secret: env.GOOGLE_SHEETS_WEBHOOK_SECRET, application: record })
  });
  if (!response.ok) throw new Error("Google Sheets returned HTTP " + response.status);
  const result = await response.json();
  if (!result.ok) throw new Error(result.error || "Google Sheets did not confirm the sync.");
  const update = await fetch(supabaseBaseUrl(env) +
    "/rest/v1/applications?id=eq." + encodeURIComponent(record.id), {
    method: "PATCH",
    headers: {
      "apikey": env.SUPABASE_SERVICE_ROLE_KEY,
      "authorization": "Bearer " + env.SUPABASE_SERVICE_ROLE_KEY,
      "content-type": "application/json",
      "prefer": "return=minimal"
    },
    body: JSON.stringify({ google_sheet_synced_at: new Date().toISOString(), google_sheet_last_error: null })
  });
  if (!update.ok) throw new Error("Sheet updated, but sync status could not be saved.");
}

async function syncPending(env, limit = 50) {
  const url = supabaseBaseUrl(env) +
    "/rest/v1/applications?select=*&google_sheet_synced_at=is.null&order=created_at.asc&limit=" + limit;
  const response = await fetch(url, {
    headers: {
      "apikey": env.SUPABASE_SERVICE_ROLE_KEY,
      "authorization": "Bearer " + env.SUPABASE_SERVICE_ROLE_KEY
    }
  });
  if (!response.ok) throw new Error("Could not load pending Sheets sync records.");
  const records = await response.json();
  for (const record of records) {
    try {
      await syncOneToSheet(env, record);
    } catch (error) {
      await fetch(supabaseBaseUrl(env) +
        "/rest/v1/applications?id=eq." + encodeURIComponent(record.id), {
        method: "PATCH",
        headers: {
          "apikey": env.SUPABASE_SERVICE_ROLE_KEY,
          "authorization": "Bearer " + env.SUPABASE_SERVICE_ROLE_KEY,
          "content-type": "application/json",
          "prefer": "return=minimal"
        },
        body: JSON.stringify({ google_sheet_last_error: String(error.message).slice(0, 500) })
      });
    }
  }
}


const RATE_LIMITERS = {
  "/api/applications": "APPLICATION_RATE_LIMITER",
  "/api/contact": "CONTACT_RATE_LIMITER",
  "/api/quotes": "QUOTE_RATE_LIMITER"
};

function securityEvent(event, route, reason, status) {
  // Never log applicant data, IP addresses, tokens or secrets.
  console.warn(JSON.stringify({ event, route, reason, status }));
}

async function enforceRateLimit(request, env, pathname) {
  const limiter = env[RATE_LIMITERS[pathname]];
  if (!limiter || typeof limiter.limit !== "function") {
    securityEvent("security_configuration_error", pathname, "rate_limiter_missing", 503);
    return false;
  }
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const result = await limiter.limit({ key: pathname + ":" + ip });
  if (!result.success) securityEvent("rate_limit_rejected", pathname, "per_ip_limit", 429);
  return result.success;
}

async function verifyTurnstile(request, body, env) {
  const secret = env.TURNSTILE_SECRET_KEY || "";
  const token = clean(body.turnstile_token, 2048);
  if (!secret && !token) return { ok: true };
  if (!secret || !token) return { ok: false, status: 503, reason: "turnstile_misconfigured" };
  try {
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ secret, response: token, remoteip: request.headers.get("CF-Connecting-IP") || undefined })
    });
    if (!response.ok) return { ok: false, status: 503, reason: "turnstile_unavailable" };
    const result = await response.json();
    if (!result.success || result.hostname !== new URL(env.ALLOWED_ORIGIN).hostname) {
      return { ok: false, status: 403, reason: "turnstile_invalid" };
    }
    return { ok: true };
  } catch (_) {
    return { ok: false, status: 503, reason: "turnstile_unavailable" };
  }
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowedOrigin = env.ALLOWED_ORIGIN || "";
    const corsOrigin = origin && origin === allowedOrigin ? origin : allowedOrigin || "null";
    const pathname = new URL(request.url).pathname;

    if (!allowedOrigin) return json({ error: "The application service is not configured yet." }, 503, "null");

    if (request.method === "OPTIONS") {
      if (!origin || origin !== allowedOrigin) { securityEvent("origin_rejected", pathname, "origin_mismatch", 403); return json({ error: "Origin not allowed." }, 403, corsOrigin); }
      return new Response(null, { status: 204, headers: {
        "access-control-allow-origin": corsOrigin,
        "access-control-allow-methods": "POST, OPTIONS",
        "access-control-allow-headers": "content-type",
        "vary": "Origin"
      }});
    }
    if (!["/api/applications", "/api/contact", "/api/quotes"].includes(pathname) || request.method !== "POST") {
      return json({ error: "Not found." }, 404, corsOrigin);
    }
    if (!origin || origin !== allowedOrigin) { securityEvent("origin_rejected", pathname, "origin_mismatch", 403); return json({ error: "Origin not allowed." }, 403, corsOrigin); }
    let rateAllowed = false;
    try { rateAllowed = await enforceRateLimit(request, env, pathname); }
    catch (_) { securityEvent("rate_limiter_error", pathname, "binding_error", 503); }
    if (!rateAllowed) return json({ error: "Too many requests or security protection is temporarily unavailable. Please wait and try again." }, 429, corsOrigin);
    if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
      return json({ error: "The application service is not configured yet." }, 503, corsOrigin);
    }
    try {
      const contentType = (request.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
      if (contentType !== "application/json") return json({ error: "Content-Type must be application/json." }, 415, corsOrigin);
      const declaredLength = Number(request.headers.get("content-length") || 0);
      if (declaredLength > MAX_REQUEST_BYTES) return json({ error: "Submission is too large." }, 413, corsOrigin);
      const rawBody = await readLimitedBody(request, MAX_REQUEST_BYTES);
      if (rawBody === null) return json({ error: "Submission is too large." }, 413, corsOrigin);
      const body = JSON.parse(rawBody);
      if (!body || typeof body !== "object" || Array.isArray(body)) return json({ error: "Invalid submission." }, 400, corsOrigin);
      // Honeypot: silently accept bot submissions without storing them.
      if (clean(body.website, 200)) { securityEvent("honeypot_triggered", pathname, "hidden_field_filled", 200); return json({ ok: true }, 200, corsOrigin); }
      const botCheck = await verifyTurnstile(request, body, env);
      if (!botCheck.ok) {
        securityEvent("turnstile_rejected", pathname, botCheck.reason, botCheck.status);
        return json({ error: botCheck.status === 403 ? "Please complete the security check and try again." : "Security verification is temporarily unavailable. Please try again shortly." }, botCheck.status, corsOrigin);
      }
      if (pathname === "/api/contact") {
        const contact = validateContact(body);
        const key = clean(body.idempotency_key, 64);
        if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(key)) throw new Error("A valid submission key is required. Please refresh the page and try again.");
        const saved = await saveContactToSupabase(env, contact, key);
        return json({
          ok: true,
          duplicate: saved.duplicate,
          message: saved.duplicate
            ? "We have already received this message. You do not need to send it again."
            : "Your message has been received. Thank you for contacting INTERNPRO INDIA."
        }, saved.duplicate ? 200 : 201, corsOrigin);
      }
      if (pathname === "/api/quotes") {
        const quote = validateQuote(body);
        const key = clean(body.idempotency_key, 64);
        if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(key)) throw new Error("A valid submission key is required. Please refresh the page and try again.");
        const saved = await saveQuoteToSupabase(env, quote, key);
        let notificationSent = Boolean(saved.record.notification_sent_at);
        if (!notificationSent) {
          try { await notifyQuoteByEmail(env, saved.record); notificationSent = true; }
          catch(error) {
            await fetch(supabaseBaseUrl(env)+"/rest/v1/quote_requests?id=eq."+encodeURIComponent(saved.record.id), {method:"PATCH",headers:{apikey:env.SUPABASE_SERVICE_ROLE_KEY,authorization:"Bearer "+env.SUPABASE_SERVICE_ROLE_KEY,"content-type":"application/json",prefer:"return=minimal"},body:JSON.stringify({notification_error:String(error.message).slice(0,500)})});
          }
        }
        return json({ok:true,duplicate:saved.duplicate,notificationSent,message:saved.duplicate?"We have already received this quote request.":"Your quote request has been saved. Our team will contact you soon."}, saved.duplicate?200:201, corsOrigin);
      }
      const application = validate(body);
      const idempotencyKey = clean(body.idempotency_key, 64);
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(idempotencyKey)) {
        throw new Error("A valid submission key is required. Please refresh the page and try again.");
      }
      const saveResult = await saveToSupabase(env, application, idempotencyKey);
      const saved = saveResult.record;

      let googleSheetsSynced = false;
      let syncMessage = "Saved securely. A Google Sheets copy is queued for automatic retry.";
      // Never send an already-existing application to Sheets again.
      if (!saveResult.duplicate) {
        try {
          await syncOneToSheet(env, saved);
          googleSheetsSynced = true;
          syncMessage = "Saved successfully.";
        } catch (error) {
          await fetch(supabaseBaseUrl(env) +
            "/rest/v1/applications?id=eq." + encodeURIComponent(saved.id), {
            method: "PATCH",
            headers: {
              "apikey": env.SUPABASE_SERVICE_ROLE_KEY,
              "authorization": "Bearer " + env.SUPABASE_SERVICE_ROLE_KEY,
              "content-type": "application/json",
              "prefer": "return=minimal"
            },
            body: JSON.stringify({ google_sheet_last_error: String(error.message).slice(0, 500) })
          });
        }
      }
      return json({
        ok: true,
        duplicate: saveResult.duplicate,
        googleSheetsSynced,
        message: saveResult.duplicate
          ? "Application already received. We have already received your application for this programme. You do not need to submit it again."
          : syncMessage
      }, saveResult.duplicate ? 200 : 201, corsOrigin);
    } catch (error) {
      const message = error instanceof SyntaxError ? "Invalid submission." : error.message;
      if (!(error instanceof SyntaxError) && !/^(Please |Consent|A valid submission key is required|Invalid submission)/.test(message)) {
        securityEvent("api_request_failed", pathname, "request_processing_error", 500);
      }
      // Log bounded, redacted diagnostics for quote failures without logging submitted personal data.
      if (pathname === "/api/quotes" && !(error instanceof SyntaxError) &&
          !/^(Please |Consent|A valid submission key is required|Invalid submission)/.test(message)) {
        console.error("[quote-api] request failed", JSON.stringify({
          name: String(error?.name || "Error").slice(0, 80),
          message: safeDiagnosticMessage(error)
        }));
      }
      // Return client/input errors with 4xx statuses instead of misreporting them as server failures.
      let status = 500;
      if (message === "Content-Type must be application/json.") status = 415;
      else if (message === "Submission is too large.") status = 413;
      else if (
        error instanceof SyntaxError ||
        /^(Please |Consent|A valid submission key is required|Invalid submission)/.test(message)
      ) status = 400;

      const publicMessage = status >= 500
        ? (pathname === "/api/quotes"
            ? "We could not save your quote request. Please try again."
            : pathname === "/api/contact"
              ? "We could not save your contact message. Please try again."
              : "We could not save your application. Please try again.")
        : message;
      return json({ error: publicMessage }, status, corsOrigin);
    }
  },

  async scheduled(_event, env, ctx) {
    ctx.waitUntil(Promise.all([syncPending(env), retryPendingQuoteNotifications(env)]));
  }
};
