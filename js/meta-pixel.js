/* InternPro India — consent-gated Meta Pixel. Add the Pixel ID after creating it in Meta Events Manager. */
(() => {
  "use strict";
  const PIXEL_ID = ""; // Add the numeric Meta Pixel ID after creation.
  const CONSENT_KEY = "internpro-cookie-consent-v1";
  const validPixelId = /^\d{5,25}$/.test(PIXEL_ID);
  function readConsent() { try { const v = localStorage.getItem(CONSENT_KEY); return v === "accepted" || v === "rejected" ? v : null; } catch (_) { return null; } }
  function loadMetaPixel() {
    if (!validPixelId || window.__internproMetaPixelLoaded) return;
    window.__internproMetaPixelLoaded = true;
    !(function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version="2.0";n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)})(window,document,"script","https://connect.facebook.net/en_US/fbevents.js");
    window.fbq("init", PIXEL_ID);
    // Generic PageView only: never pass form values or customer details.
    window.fbq("track", "PageView");
  }
  function init() {
    if (document.getElementById("internpro-cookie-consent")) { if (readConsent() === "accepted") loadMetaPixel(); return; }
    const style = document.createElement("style");
    style.textContent = `
      #internpro-cookie-consent{position:fixed;z-index:99999;left:20px;right:20px;bottom:20px;max-width:760px;margin:auto;background:#fff;color:#17213d;border:1px solid #d9e0ef;border-radius:16px;box-shadow:0 18px 55px rgba(4,16,43,.24);padding:20px;font:14px/1.55 system-ui,-apple-system,Segoe UI,sans-serif}
      #internpro-cookie-consent[hidden]{display:none}#internpro-cookie-consent h2{font-size:17px;line-height:1.3;margin:0 0 7px;color:#07142f}#internpro-cookie-consent p{margin:0 0 14px;color:#536078}#internpro-cookie-consent a{color:#075ec8;text-decoration:underline}
      #internpro-cookie-consent .ipc-actions{display:flex;gap:9px;flex-wrap:wrap}#internpro-cookie-consent button,#internpro-cookie-settings{border:1px solid #c8d2e4;border-radius:9px;padding:10px 14px;font:600 13px system-ui;cursor:pointer}#internpro-cookie-consent button[data-choice=accept]{background:#0b1c43;color:#fff;border-color:#0b1c43}#internpro-cookie-consent button[data-choice=reject]{background:#fff;color:#17213d}
      #internpro-cookie-settings{position:fixed;z-index:99998;left:14px;bottom:14px;background:#fff;color:#17213d;box-shadow:0 3px 14px rgba(4,16,43,.16);font-size:12px;padding:8px 11px}@media(max-width:520px){#internpro-cookie-consent{left:10px;right:10px;bottom:10px;padding:16px}#internpro-cookie-consent .ipc-actions button{flex:1}}
    `;
    document.head.appendChild(style);
    const panel = document.createElement("section"); panel.id="internpro-cookie-consent"; panel.setAttribute("role","dialog"); panel.setAttribute("aria-modal","false"); panel.setAttribute("aria-labelledby","internpro-cookie-title");
    panel.innerHTML = `<h2 id="internpro-cookie-title">Your privacy choices</h2><p>We use essential storage to make this website work. With your permission, we would also like to use the Meta Pixel to measure website visits and help us reach interested audiences on Facebook and Instagram. You can accept or reject optional advertising cookies. <a href="terms.html">Read our privacy and cookie information</a>.</p><div class="ipc-actions"><button type="button" data-choice="reject">Reject optional cookies</button><button type="button" data-choice="accept">Accept optional cookies</button></div>`;
    document.body.appendChild(panel);
    const settings=document.createElement("button"); settings.id="internpro-cookie-settings"; settings.type="button"; settings.textContent="Cookie settings"; settings.setAttribute("aria-label","Reopen cookie settings"); document.body.appendChild(settings);
    function saveChoice(choice){try{localStorage.setItem(CONSENT_KEY,choice);}catch(_){} panel.hidden=true; if(choice==="accepted") loadMetaPixel();}
    panel.querySelectorAll("button[data-choice]").forEach(button=>button.addEventListener("click",()=>saveChoice(button.dataset.choice==="accept"?"accepted":"rejected")));
    settings.addEventListener("click",()=>{panel.hidden=false;});
    const choice=readConsent(); panel.hidden=Boolean(choice); if(choice==="accepted") loadMetaPixel();
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",init,{once:true}); else init();
})();
