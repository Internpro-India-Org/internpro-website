import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";

const origin = "https://internpro-website.internproindia.workers.dev";
const makeEnv = (overrides = {}) => ({
  ALLOWED_ORIGIN: origin,
  SUPABASE_URL: "https://example.supabase.co",
  SUPABASE_SERVICE_ROLE_KEY: "test-only-key",
  APPLICATION_RATE_LIMITER: { limit: async () => ({ success: true }) },
  CONTACT_RATE_LIMITER: { limit: async () => ({ success: true }) },
  QUOTE_RATE_LIMITER: { limit: async () => ({ success: true }) },
  ...overrides
});
const headers = { Origin: origin, "content-type": "application/json", "CF-Connecting-IP": "192.0.2.10" };
const key = "123e4567-e89b-42d3-a456-426614174000";

test("rejects a foreign origin", async () => {
  const response = await worker.fetch(new Request("https://api.example/api/contact", {
    method: "POST", headers: { ...headers, Origin: "https://attacker.example" }, body: "{}"
  }), makeEnv());
  assert.equal(response.status, 403);
});

test("rejects unknown routes", async () => {
  const response = await worker.fetch(new Request("https://api.example/api/admin", {
    method: "POST", headers, body: "{}"
  }), makeEnv());
  assert.equal(response.status, 404);
});

test("returns 429 before database access when the limiter rejects", async () => {
  const response = await worker.fetch(new Request("https://api.example/api/contact", {
    method: "POST", headers, body: "{}"
  }), makeEnv({ CONTACT_RATE_LIMITER: { limit: async () => ({ success: false }) } }));
  assert.equal(response.status, 429);
});

test("honeypot submissions are acknowledged without storage", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error("storage must not be called"); };
  try {
    const response = await worker.fetch(new Request("https://api.example/api/contact", {
      method: "POST", headers, body: JSON.stringify({ website: "bot-filled" })
    }), makeEnv());
    assert.equal(response.status, 200);
    assert.equal((await response.json()).ok, true);
  } finally { globalThis.fetch = originalFetch; }
});

test("duplicate application is acknowledged without a second insert or Sheets sync", async () => {
  const originalFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async url => {
    calls++;
    assert.match(String(url), /\/rest\/v1\/rpc\/find_existing_programme_application/);
    return Response.json([{ id: "existing-row" }]);
  };
  const body = {
    name: "Test Student", email: "student@example.com", phone: "9876543210",
    college: "Test College", qualification: "Undergraduate", year: "2nd year",
    programme: "Web Development", source: "College / University",
    consent: true, idempotency_key: key
  };
  try {
    const response = await worker.fetch(new Request("https://api.example/api/applications", {
      method: "POST", headers, body: JSON.stringify(body)
    }), makeEnv());
    const result = await response.json();
    assert.equal(response.status, 200);
    assert.equal(result.duplicate, true);
    assert.equal(calls, 1);
  } finally { globalThis.fetch = originalFetch; }
});

test("contact submissions use a unique idempotency key and acknowledge retries", async () => {
  const originalFetch = globalThis.fetch;
  const requestedUrls = [];
  globalThis.fetch = async url => {
    requestedUrls.push(String(url));
    if (String(url).includes("on_conflict=idempotency_key")) return Response.json([], { status: 201 });
    return Response.json([{ id: "contact-row" }]);
  };
  try {
    const response = await worker.fetch(new Request("https://api.example/api/contact", {
      method: "POST", headers,
      body: JSON.stringify({ name: "Test Student", email: "student@example.com", message: "Please contact me about your programmes.", idempotency_key: key })
    }), makeEnv());
    const result = await response.json();
    assert.equal(response.status, 200);
    assert.equal(result.duplicate, true);
    assert.ok(requestedUrls.some(url => url.includes("contact_messages?on_conflict=idempotency_key")));
  } finally { globalThis.fetch = originalFetch; }
});

test("quote submissions write to the quote table", async () => {
  const originalFetch = globalThis.fetch;
  const requestedUrls = [];
  globalThis.fetch = async (url) => {
    requestedUrls.push(String(url));
    if (String(url).includes("quote_requests?on_conflict")) {
      return Response.json([{ id: "quote-row", notification_sent_at: null }], { status: 201 });
    }
    return new Response(null, { status: 204 });
  };
  const body = {
    name: "Test Client", business: "Example Co", email: "client@example.com",
    phone: "9876543210", service: "Web Development",
    message: "I need a new business website.", idempotency_key: key
  };
  try {
    const response = await worker.fetch(new Request("https://api.example/api/quotes", {
      method: "POST", headers, body: JSON.stringify(body)
    }), makeEnv());
    assert.equal(response.status, 201);
    assert.ok(requestedUrls.some(url => url.includes("quote_requests?on_conflict")));
  } finally { globalThis.fetch = originalFetch; }
});

test("Turnstile fails closed if a token is sent without a server secret", async () => {
  const response = await worker.fetch(new Request("https://api.example/api/contact", {
    method: "POST", headers,
    body: JSON.stringify({ name: "Test Student", email: "student@example.com", message: "Please contact me about your programmes.", turnstile_token: "test-token" })
  }), makeEnv());
  assert.equal(response.status, 503);
});
