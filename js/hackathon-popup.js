(() => {
  const popup = document.getElementById("hackathonPopup");
  if (!popup) return;

  const closeButtons = popup.querySelectorAll("[data-hackathon-close]");
  const close = () => {
    popup.hidden = true;
    document.body.classList.remove("hackathon-popup-open");
  };

  closeButtons.forEach((button) => button.addEventListener("click", close));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !popup.hidden) close();
  });

  // Show on every fresh page load; dismissal only lasts until navigation/reload.
  popup.hidden = false;
  document.body.classList.add("hackathon-popup-open");
  const closeButton = popup.querySelector(".hackathon-popup-close");
  if (closeButton) closeButton.focus();
})();
