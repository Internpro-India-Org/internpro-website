document.addEventListener("DOMContentLoaded", () => {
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

  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach(el => revealObserver.observe(el));

  const programmeSelect = document.getElementById("programmeSelect");
  if (programmeSelect) {
    const requested = new URLSearchParams(window.location.search).get("programme");
    if (requested && [...programmeSelect.options].some(o => o.value === requested)) programmeSelect.value = requested;
  }

  const applicationForm = document.getElementById("applicationForm");
  if (applicationForm) {
    applicationForm.addEventListener("submit", event => {
      event.preventDefault();
      const message = document.getElementById("formMessage");
      if (!applicationForm.reportValidity()) return;
      const data = new FormData(applicationForm);
      const firstName = String(data.get("name") || "").trim().split(/\s+/)[0];
      message.textContent = `Thanks${firstName ? ", " + firstName : ""}! Your details passed the demo validation. No application has been sent or stored yet.`;
      message.classList.add("success-message");
      applicationForm.reset();
    });
  }

  const contactForm = document.getElementById("contactForm");
  if (contactForm) {
    contactForm.addEventListener("submit", event => {
      event.preventDefault();
      if (!contactForm.reportValidity()) return;
      document.getElementById("contactMessage").textContent = "Your message is valid in this demo, but has not been sent. Connect an email service or backend to receive it.";
      contactForm.reset();
    });
  }
});
