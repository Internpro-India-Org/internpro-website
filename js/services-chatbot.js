(() => {
  "use strict";
  if (document.getElementById("servicesChatbotLauncher")) return;
  const services = [
    {name:"Digital Marketing & SEO",url:"digital-marketing-services.html",keywords:["digital marketing","seo","local seo","google ads","social media","instagram","facebook","content marketing","branding","email marketing","youtube","marketing analytics"],answer:"Our Digital Marketing services include SEO, local SEO, social media management, Google Ads and paid campaigns, content marketing, branding, video, email, WhatsApp campaigns and marketing analytics."},
    {name:"HR Solutions",url:"hr-solutions.html",keywords:["hr","human resource","recruitment","hiring","payroll","employee","onboarding","attendance","hrms","leave management","training","workforce"],answer:"Our HR Solutions cover recruitment coordination, onboarding, HR administration, payroll-input coordination, attendance and leave workflows, performance, learning, employee engagement, HRMS and workforce analytics."},
    {name:"Website Development",url:"web-development-services.html",keywords:["website","web development","web design","ecommerce","e-commerce","landing page","cms","website maintenance","hosting","technical seo"],answer:"Our Website Development services include responsive business websites, UI/UX, landing pages, e-commerce, CMS, custom integrations, technical SEO, performance optimisation and maintenance."},
    {name:"Agentic AI, Automation & Analytics",url:"ai-automation.html",keywords:["agentic ai","artificial intelligence","automation","chatgpt","claude","antigravity","erp","crm","analytics","dashboard","business intelligence","ai agent","workflow","reporting"],answer:"Our AI & Automation services include agentic AI workflows, ChatGPT and Claude-assisted solutions, Google Antigravity-assisted development, ERP/CRM integrations, business analytics, dashboards, automated reporting and human-supervised workflow automation."}
  ];
  const launcher=document.createElement("button");
  launcher.type="button";launcher.id="servicesChatbotLauncher";launcher.className="services-chatbot-launcher";
  launcher.setAttribute("aria-expanded","false");launcher.setAttribute("aria-controls","servicesChatbotPanel");
  launcher.innerHTML='<span class="chatbot-icon" aria-hidden="true">✦</span><span>Ask about our services</span>';
  const panel=document.createElement("section");panel.id="servicesChatbotPanel";panel.className="services-chatbot-panel";panel.hidden=true;
  panel.setAttribute("role","dialog");panel.setAttribute("aria-label","INTERNPRO INDIA services assistant");
  panel.innerHTML='<div class="services-chatbot-head"><div><strong>INTERNPRO Services Assistant</strong><small>Find the right service for your business</small></div><button type="button" class="services-chatbot-close" aria-label="Close services assistant">×</button></div><div class="services-chatbot-log" id="servicesChatbotLog" role="log" aria-live="polite" aria-relevant="additions"></div><div class="services-chatbot-quick" aria-label="Popular questions"><button type="button" data-query="Digital marketing services">Digital Marketing</button><button type="button" data-query="HR solutions">HR Solutions</button><button type="button" data-query="Agentic AI and ERP automation">AI &amp; Automation</button><button type="button" data-query="Website development">Website Development</button><button type="button" data-query="I want a free quote">Free Quote</button></div><form class="services-chatbot-form" id="servicesChatbotForm"><input id="servicesChatbotInput" type="text" maxlength="300" autocomplete="off" placeholder="Ask about a service…" aria-label="Ask about INTERNPRO services" required><button type="submit">Send</button></form><div class="services-chatbot-note">Service information assistant. It does not collect your personal details or provide live AI-generated advice.</div>';
  document.body.append(launcher,panel);
  const log=panel.querySelector("#servicesChatbotLog"),form=panel.querySelector("#servicesChatbotForm"),input=panel.querySelector("#servicesChatbotInput");
  function addMessage(text,kind,link){
    const item=document.createElement("div");item.className="services-chatbot-message"+(kind==="user"?" user":"");item.textContent=text;
    if(link){const a=document.createElement("a");a.href=link.url;a.textContent=link.label;item.append(document.createElement("br"),a);}
    log.append(item);log.scrollTop=log.scrollHeight;
  }
  function answer(query){
    const q=query.toLowerCase();
    if(/^(hi|hello|hey|good morning|good afternoon|good evening)\b/.test(q)){
      addMessage("Hello! I can help you explore our Digital Marketing, HR, Website Development and Agentic AI services. What would you like to know?","bot");return;
    }
    if(/quote|price|pricing|cost|budget|consultation/.test(q)){
      addMessage("We provide a free initial quote based on your goals, required deliverables, systems and timeline. Share your requirement through our secure service enquiry form; our team will review it and follow up.","bot",{url:"services.html#service-enquiry",label:"Request a Free Quote ↗"});return;
    }
    if(/multiple|all services|not sure|which service/.test(q)){
      addMessage("We can combine services where useful—for example, a website with SEO and lead automation, or HR workflows with dashboards. Tell us your business goal in the Free Quote form and we can help scope the right combination.","bot",{url:"services.html#service-enquiry",label:"Tell us what you need ↗"});return;
    }
    const matches=services.map(service=>({service,score:service.keywords.reduce((score,word)=>score+(q.includes(word)?(word.includes(" ")?3:1):0),0)})).filter(match=>match.score>0).sort((a,b)=>b.score-a.score);
    if(matches.length){
      const best=matches[0].service;
      addMessage(best.answer,"bot",{url:best.url,label:"Explore "+best.name+" ↗"});
      if(matches.length>1)addMessage("Your question may also relate to "+matches.slice(1,3).map(match=>match.service.name).join(" or ")+". You can explore those service pages too.","bot",{url:"services.html",label:"View all services ↗"});
      return;
    }
    addMessage("I can answer questions about our four business service areas: Digital Marketing & SEO, HR Solutions, Website Development, and Agentic AI, Automation & Analytics. Try naming the service or request a free quote for a tailored discussion.","bot",{url:"services.html#service-enquiry",label:"Request a Free Quote ↗"});
  }
  function send(query){const value=query.trim();if(!value)return;addMessage(value,"user");answer(value);}
  launcher.addEventListener("click",()=>{const open=panel.hidden;panel.hidden=!open;launcher.setAttribute("aria-expanded",String(open));if(open){if(!log.childElementCount)addMessage("Welcome to INTERNPRO INDIA. Ask me about our business services, integrations, automation or how to request a free quote.","bot");input.focus();}});
  panel.querySelector(".services-chatbot-close").addEventListener("click",()=>{panel.hidden=true;launcher.setAttribute("aria-expanded","false");launcher.focus();});
  form.addEventListener("submit",event=>{event.preventDefault();send(input.value);input.value="";input.focus();});
  panel.querySelectorAll("[data-query]").forEach(button=>button.addEventListener("click",()=>send(button.dataset.query)));
  document.addEventListener("keydown",event=>{if(event.key==="Escape"&&!panel.hidden){panel.hidden=true;launcher.setAttribute("aria-expanded","false");launcher.focus();}});
})();