document.addEventListener("DOMContentLoaded", () => {

  // Discourage casual right-click copying on non-editable page content.
  // Keep native context menus in form controls so paste and assistive workflows work.
  document.addEventListener("contextmenu", event => {
    const target = event.target;
    if (target instanceof Element && target.closest(
      'input, textarea, select, [contenteditable="true"], [role="textbox"]'
    )) return;
    event.preventDefault();
  });

  const menuButton = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".nav");
  if (menuButton && nav) {
    menuButton.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      menuButton.setAttribute("aria-expanded", String(open));
      menuButton.textContent = open ? "×" : "☰";
    });
  }

  document.querySelectorAll("[data-year]").forEach(el => el.textContent = new Date().getFullYear());

  // Reveal animations are progressive enhancement: never let unsupported
  // IntersectionObserver prevent navigation or form handlers from initialising.
  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll(".reveal").forEach(el => revealObserver.observe(el));
  } else {
    document.querySelectorAll(".reveal").forEach(el => el.classList.add("visible"));
  }

  const programmeSelect = document.getElementById("programmeSelect");
  if (programmeSelect) {
    const requested = new URLSearchParams(window.location.search).get("programme");
    if (requested && [...programmeSelect.options].some(o => o.value === requested)) programmeSelect.value = requested;
  }

  const termsDialog = document.getElementById("applicationTermsDialog");
  const openTermsLink = document.getElementById("openApplicationTerms");
  const closeTermsButtons = [
    document.getElementById("closeApplicationTerms"),
    document.getElementById("acceptTermsClose")
  ];
  if (termsDialog && openTermsLink) {
    openTermsLink.addEventListener("click", event => {
      event.preventDefault();
      if (typeof termsDialog.showModal === "function") termsDialog.showModal();
    });
    closeTermsButtons.filter(Boolean).forEach(button => {
      button.addEventListener("click", () => termsDialog.close());
    });
    termsDialog.addEventListener("click", event => {
      if (event.target === termsDialog) termsDialog.close();
    });
  }

  
  // Turnstile remains dormant until the public site key is configured.
  const turnstileSiteKey = window.INTERNPRO_TURNSTILE_SITE_KEY || "";
  let turnstileScriptPromise;
  function attachTurnstile(form) {
    if (!form || !turnstileSiteKey) return { token: async () => "", reset: () => {} };
    const container = document.createElement("div");
    container.className = "turnstile-widget";
    const submit = form.querySelector('button[type="submit"]');
    if (submit) form.insertBefore(container, submit);
    let widgetId = null;
    let currentToken = "";
    const ready = new Promise((resolve, reject) => {
      if (window.turnstile) return resolve();
      if (!turnstileScriptPromise) {
        turnstileScriptPromise = new Promise((ok, fail) => {
          const script = document.createElement("script");
          script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
          script.async = true;
          script.defer = true;
          script.onload = ok;
          script.onerror = fail;
          document.head.appendChild(script);
        });
      }
      turnstileScriptPromise.then(resolve, reject);
    }).then(() => {
      widgetId = window.turnstile.render(container, {
        sitekey: turnstileSiteKey,
        callback: token => { currentToken = token; },
        "expired-callback": () => { currentToken = ""; },
        "error-callback": () => { currentToken = ""; }
      });
    });
    return {
      token: async () => {
        await ready;
        if (!currentToken) throw new Error("Please complete the security check before submitting.");
        return currentToken;
      },
      reset: () => {
        currentToken = "";
        if (widgetId !== null && window.turnstile) window.turnstile.reset(widgetId);
      }
    };
  }

  const applicationForm = document.getElementById("applicationForm");
  const applicationTurnstile = attachTurnstile(applicationForm);
  if (applicationForm) {
    applicationForm.addEventListener("submit", async event => {
      event.preventDefault();
      const message = document.getElementById("formMessage");
      if (!applicationForm.reportValidity()) return;

      const submitButton = applicationForm.querySelector('button[type="submit"]');
      const originalButtonText = submitButton.innerHTML;
      const formData = new FormData(applicationForm);
      const payload = {
        name: String(formData.get("name") || "").trim(),
        email: String(formData.get("email") || "").trim(),
        phone: String(formData.get("phone") || "").trim(),
        college: String(formData.get("college") || "").trim(),
        qualification: String(formData.get("qualification") || ""),
        year: String(formData.get("year") || ""),
        programme: String(formData.get("programme") || ""),
        source: String(formData.get("source") || ""),
        message: String(formData.get("message") || "").trim(),
        consent: formData.get("consent") === "yes",
        website: String(formData.get("website") || "")
      };

      // Reuse the same key for retries of an unchanged submission, including after a page refresh.
      const fingerprint = JSON.stringify(payload);
      const storageKey = "internpro-application-pending";
      let pending = null;
      try { pending = JSON.parse(sessionStorage.getItem(storageKey) || "null"); } catch (_) {}
      if (!pending || pending.fingerprint !== fingerprint || !pending.key) {
        pending = { fingerprint, key: crypto.randomUUID() };
        try { sessionStorage.setItem(storageKey, JSON.stringify(pending)); } catch (_) {}
      }
      payload.idempotency_key = pending.key;

      submitButton.disabled = true;
      submitButton.textContent = "Submitting…";
      message.classList.remove("success-message");
      message.textContent = "Submitting your application securely…";

      try {
        const challengeToken = await applicationTurnstile.token();
        if (challengeToken) payload.turnstile_token = challengeToken;
        const endpoint = window.INTERNPRO_APPLICATION_API_URL;
        if (!endpoint || endpoint.includes("YOUR_")) {
          throw new Error("The application service has not been configured yet. Please try again later.");
        }
        const response = await fetch(endpoint, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(payload)
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result.ok) {
          throw new Error(result.error || "We could not submit your application. Please try again.");
        }

        try { sessionStorage.removeItem(storageKey); } catch (_) {}
        message.classList.add("success-message");
        if (result.duplicate) {
          // Keep the applicant's entries visible and clearly acknowledge the existing application.
          message.textContent = result.message ||
            "Application already received. We have already received your application for this programme. You do not need to submit it again. Our team will review it and contact you if you are shortlisted.";
        } else {
          applicationForm.reset();
          message.textContent = result.googleSheetsSynced
            ? "Thank you! Your application has been received successfully."
            : "Thank you! Your application is safely received. The spreadsheet copy is pending and will be retried automatically.";
        }
      } catch (error) {
        message.textContent = error.message || "A network error occurred. Please try again.";
      } finally {
        applicationTurnstile.reset();
        submitButton.disabled = false;
        submitButton.innerHTML = originalButtonText;
      }
    });
  }

  const contactForm = document.getElementById("contactForm");
  const contactTurnstile = attachTurnstile(contactForm);
  if (contactForm) {
    contactForm.addEventListener("submit", async event => {
      event.preventDefault();
      if (!contactForm.reportValidity()) return;

      const message = document.getElementById("contactMessage");
      const submitButton = contactForm.querySelector('button[type="submit"]');
      const originalButtonText = submitButton.textContent;
      const formData = new FormData(contactForm);
      const payload = {
        name: String(formData.get("name") || "").trim(),
        email: String(formData.get("email") || "").trim(),
        message: String(formData.get("message") || "").trim(),
        website: String(formData.get("website") || "")
      };
      // Persist one key for retries of this exact message, including after a lost response.
      const fingerprint = JSON.stringify(payload);
      const storageKey = "internpro-contact-pending";
      let pending = null;
      try { pending = JSON.parse(sessionStorage.getItem(storageKey) || "null"); } catch (_) {}
      if (!pending || pending.fingerprint !== fingerprint || !pending.key) {
        pending = { fingerprint, key: crypto.randomUUID() };
        try { sessionStorage.setItem(storageKey, JSON.stringify(pending)); } catch (_) {}
      }
      payload.idempotency_key = pending.key;

      submitButton.disabled = true;
      submitButton.textContent = "Sending…";
      message.textContent = "Sending your message securely…";

      try {
        const challengeToken = await contactTurnstile.token();
        if (challengeToken) payload.turnstile_token = challengeToken;
        const endpoint = window.INTERNPRO_CONTACT_API_URL;
        if (!endpoint || endpoint.includes("YOUR_")) {
          throw new Error("The contact service is not configured yet. Please try again later.");
        }
        const response = await fetch(endpoint, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(payload)
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result.ok) {
          throw new Error(result.error || "We could not send your message. Please try again.");
        }
        try { sessionStorage.removeItem(storageKey); } catch (_) {}
        contactForm.reset();
        message.textContent = result.message || "Your message has been received. Thank you!";
      } catch (error) {
        message.textContent = error.message || "A network error occurred. Please try again.";
      } finally {
        contactTurnstile.reset();
        submitButton.disabled = false;
        submitButton.textContent = originalButtonText;
      }
    });
  }

  
  // Free Quote requests use a dedicated database table and email alert workflow.
  const serviceEnquiryForm = document.getElementById('serviceEnquiryForm');
  const quoteTurnstile = attachTurnstile(serviceEnquiryForm);
  if (serviceEnquiryForm) {
    serviceEnquiryForm.addEventListener('submit', async event => {
      event.preventDefault();
      if (!serviceEnquiryForm.reportValidity()) return;
      const message = document.getElementById('serviceFormMessage');
      const submitButton = serviceEnquiryForm.querySelector('button[type="submit"]');
      const originalButtonText = submitButton.innerHTML;
      const formData = new FormData(serviceEnquiryForm);
      const payload = { name:String(formData.get('name')||'').trim(), business:String(formData.get('business')||'').trim(), email:String(formData.get('email')||'').trim(), phone:String(formData.get('phone')||'').trim(), service:String(formData.get('service')||''), message:String(formData.get('message')||'').trim(), website:String(formData.get('website')||'') };
      const fingerprint = JSON.stringify(payload);
      const storageKey = 'internpro-quote-pending';
      let pending = null; try { pending = JSON.parse(sessionStorage.getItem(storageKey)||'null'); } catch (_) {}
      if (!pending || pending.fingerprint !== fingerprint || !pending.key) { pending = {fingerprint,key:crypto.randomUUID()}; try {sessionStorage.setItem(storageKey,JSON.stringify(pending));} catch (_) {} }
      payload.idempotency_key = pending.key;
      submitButton.disabled = true; submitButton.textContent = 'Submitting…';
      message.classList.remove('success-message'); message.textContent = 'Saving your quote request securely…';
      try {
        const challengeToken = await quoteTurnstile.token();
        if (challengeToken) payload.turnstile_token = challengeToken;
        const endpoint = window.INTERNPRO_QUOTES_API_URL;
        if (!endpoint || endpoint.includes('YOUR_')) throw new Error('The quote service is not configured yet. Please try again later.');
        const response = await fetch(endpoint,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload)});
        const result = await response.json().catch(()=>({}));
        if (!response.ok || !result.ok) throw new Error(result.error || 'We could not submit your quote request. Please try again.');
        try {sessionStorage.removeItem(storageKey);} catch (_) {}
        serviceEnquiryForm.reset(); message.classList.add('success-message');
        message.textContent = result.message || 'Your quote request has been received.';
        if (!result.notificationSent) message.textContent += ' Your request is safely saved; our email alert will be retried automatically.';
      } catch (error) { message.textContent = error.message || 'A network error occurred. Please try again.'; }
      finally { quoteTurnstile.reset(); submitButton.disabled = false; submitButton.innerHTML = originalButtonText; }
    });
  }
  document.querySelectorAll(".business-select").forEach(button => {
    button.addEventListener("click", () => {
      const service = button.closest("[data-service]")?.dataset.service;
      const select = document.getElementById("serviceSelect");
      if (service && select) select.value = service;
      document.getElementById("service-enquiry")?.scrollIntoView({ behavior: "smooth" });
    });
  });

  document.querySelectorAll(".services-faq details").forEach(item => {
    item.addEventListener("toggle", () => {
      if (item.open) document.querySelectorAll(".services-faq details").forEach(other => {
        if (other !== item) other.open = false;
      });
    });
  });

  // Load optional marketing measurement only through visitor-controlled consent.
  const metaConsentModule = document.createElement("script");
  metaConsentModule.src = new URL("js/meta-pixel.js", document.baseURI).href;
  metaConsentModule.defer = true;
  document.head.appendChild(metaConsentModule);

});