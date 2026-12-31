(() => {
  const popup = document.getElementById("hackathonPopup");
  if (!popup) return;

  // Keep the Interthon advertisement active through 28 January 2027
  // in India Standard Time. Hide it from 00:00 IST on 29 January 2027.
  const campaignEndsAt = new Date("2027-01-29T00:00:00+05:30");
  if (Date.now() >= campaignEndsAt.getTime()) {
    popup.hidden = true;
    document.body.classList.remove("hackathon-popup-open");
    return;
  }

  const closeButtons = popup.querySelectorAll("[data-hackathon-close]");
  const close = () => {
    popup.hidden = true;
    document.body.classList.remove("hackathon-popup-open");
  };

  closeButtons.forEach((button) => button.addEventListener("click", close));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !popup.hidden) close();
  });

  // Show on every fresh page load until the campaign expiry.
  popup.hidden = false;
  document.body.classList.add("hackathon-popup-open");
  const closeButton = popup.querySelector(".hackathon-popup-close");
  if (closeButton) closeButton.focus();
})();
