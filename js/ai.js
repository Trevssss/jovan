(function () {
  "use strict";
  const J = window.Jovan;
  // AI API integration point: call your server-side model endpoint here; keep provider secrets off the client.
  const answers = [
    { words: ["store", "setup", "set up", "create", "builder"], answer: "To set up your vendor store: 1) Create an account and choose Online Vendor. 2) Open Dashboard → Store builder to add your store name, category, description, contact link, and policies. Choose JOVAN's default artwork or upload your own cover and logo. 3) Add products, services, and portfolio projects with their own images. 4) Publish a broadcast. Your storefront appears in the marketplace, and customer orders stay private in Dashboard → Orders. With Supabase configured, signed-in vendors' stores sync across devices; if cloud sync is unavailable, changes remain in the current browser and are retried on your next visit." },
    { words: ["order", "track", "status", "delivery"], answer: "Customers can see their orders and current status in Dashboard → My orders. Vendors can update an order from their private Dashboard → Orders inbox; the customer receives an in-app notification whenever its status changes. For delivery arrangements, vendors can contact the customer using the phone number on the order." },
    { words: ["broadcast", "promotion", "announce", "update"], answer: "Vendors can publish an update from Dashboard → Broadcasts. Add a title, choose an update type, write a short message, and publish. It appears in the marketplace feed, and customers following your store receive a notification." },
    { words: ["custom", "bespoke", "portfolio", "quote", "design"], answer: "Add a bespoke service from Dashboard → Products & services. Add case studies from Dashboard → Portfolio and upload a separate image for each project (or provide an image URL). Customers can preview your store, choose Step inside, and request a quote from the full storefront. Uploaded images are saved in this browser." },
    { words: ["payment", "paystack", "checkout", "pay"], answer: "This demo records orders locally and marks payment as “Pay on confirmation”; no money is collected. To accept live payments, connect Paystack checkout through a trusted server or Cloud Function that verifies transactions before marking an order as paid. Never put a Paystack secret key in browser code." },
    { words: ["customer", "shop", "buy", "follow", "browse"], answer: "Choose Customer when you sign up, then browse the marketplace. Select a store card for a quick preview and choose Step inside to see the full storefront. You must log in or create a customer account before placing an order or requesting a bespoke quote. Follow stores for updates and track purchases in Dashboard → My orders." },
    { words: ["login", "password", "account", "security"], answer: "Use the email or phone number and password you registered with. JOVAN uses Supabase for online accounts and shared stores when cloud sync is configured; browser-only data stays on this device. Phone sign-in also depends on the Supabase phone-auth setting. Do not use this prototype to store sensitive production customer data." }
  ];
  function reply(text, user) {
    const query = text.toLowerCase();
    if (user && user.role === "vendor" && (query.indexOf("my orders") >= 0 || query.indexOf("private") >= 0)) return "Your vendor order inbox is available in Dashboard → Orders. The app filters it by your vendor account, so you only see orders placed with your store.";
    const match = answers.find(function (item) { return item.words.some(function (word) { return query.indexOf(word) >= 0; }); });
    return match ? match.answer : "I can help with store setup, products and services, customer orders, broadcasts, shopping, notifications, or payment setup. Tell me which part of JOVAN you’re working on and I’ll walk you through it.";
  }
  function appendMessage(log, text, kind) { const message = document.createElement("div"); message.className = "chat-message " + (kind === "user" ? "user-message" : "assistant-message"); message.textContent = text; log.appendChild(message); log.scrollTop = log.scrollHeight; }
  function attachChat(form, input, log) {
    if (!form || !input || !log) return;
    form.addEventListener("submit", function (event) { event.preventDefault(); const text = input.value.trim(); if (!text) return; appendMessage(log, text, "user"); input.value = ""; window.setTimeout(function () { appendMessage(log, reply(text, J.currentUser()), "assistant"); }, 220); });
  }
  function escapeCode(text) { return String(text).replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function generateSite(prompt) {
    const clean = prompt.trim(); if (!clean) { J.toast("Describe the business or storefront you want to create.", true); return null; }
    const theme = /cake|food|pastry|bakery/i.test(clean) ? ["#805b43","#f3e8d8","A little something lovely"] : /tech|digital|software/i.test(clean) ? ["#55412e","#eee4d3","Thoughtfully made for modern life"] : ["#9b4e2c","#f1e7d8","Made with intention"];
    const title = clean.split(/[.!?]/)[0].slice(0, 62);
    const html = '<!doctype html>\n<html lang="en">\n<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' + escapeCode(title) + '</title><style>\n*{box-sizing:border-box}body{margin:0;background:' + theme[1] + ';color:#202b3b;font:16px Arial,sans-serif}.bar{padding:18px 8%;display:flex;justify-content:space-between;border-bottom:1px solid #ddd6}main{max-width:900px;margin:10vh auto;padding:24px}small{color:' + theme[0] + ';letter-spacing:.18em;text-transform:uppercase}h1{font:normal clamp(38px,7vw,72px)/1.05 Georgia,serif;max-width:750px;margin:20px 0}p{color:#687382;max-width:550px;line-height:1.7}.button{display:inline-block;margin-top:18px;background:' + theme[0] + ';color:white;padding:13px 19px;border:0;text-decoration:none;cursor:pointer}.inquiry{display:flex;gap:8px;max-width:500px;margin:25px 0}.inquiry input{flex:1;min-width:0;padding:12px;border:1px solid #ddd}.cards{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:55px}.cards div{min-height:100px;padding:17px;background:#fff9;border:1px solid #ddd8;font-size:12px}@media(max-width:600px){.cards{grid-template-columns:1fr}.inquiry{flex-direction:column}}\n</style></head>\n<body><header class="bar"><strong>STUDIO / ' + escapeCode(title.slice(0, 20).toUpperCase()) + '</strong><span>MENU&nbsp;&nbsp; CONTACT</span></header><main><small>' + escapeCode(theme[2]) + '</small><h1>' + escapeCode(title) + '</h1><p>' + escapeCode(clean) + '. A considered collection, made for you. Explore the work and get in touch to make something personal.</p><form class="inquiry" id="inquiry-form"><input type="email" placeholder="Your email address" required><button class="button">Request a quote ↗</button></form><p id="inquiry-feedback" aria-live="polite"></p><section class="cards"><div>01 &nbsp; OUR STORY</div><div>02 &nbsp; SIGNATURE WORK</div><div>03 &nbsp; GET IN TOUCH</div></section></main><script>document.getElementById("inquiry-form").addEventListener("submit",function(event){event.preventDefault();document.getElementById("inquiry-feedback").textContent="Thanks! The studio will be in touch.";event.currentTarget.reset();});</script></body></html>';
    return { html: html, title: title };
  }
  document.addEventListener("DOMContentLoaded", function () {
    const studioForm = document.getElementById("studio-chat-form");
    const studioLog = document.getElementById("studio-chat-log");
    attachChat(studioForm, document.getElementById("studio-chat-input"), studioLog);
    document.querySelectorAll(".quick-prompts button").forEach(function (button) { button.addEventListener("click", function () { const input = document.getElementById("studio-chat-input"); input.value = button.textContent; input.focus(); }); });
    const prompt = document.getElementById("generator-prompt"), preview = document.getElementById("preview-pane"), code = document.getElementById("code-pane");
    let generated = null;
    const generate = document.getElementById("generate-site");
    if (generate) generate.addEventListener("click", function () {
      generated = generateSite(prompt.value); if (!generated) return;
      preview.innerHTML = '<div class="generated-site"><span class="site-kicker">A JOVAN STOREFRONT CONCEPT</span><h2>' + J.escapeHtml(generated.title) + '</h2><p>' + J.escapeHtml(prompt.value) + '</p><span class="site-cta">Start a conversation ↗</span></div>';
      code.textContent = generated.html;
      document.getElementById("publish-site").disabled = false; document.getElementById("download-site").disabled = false; J.toast("Your storefront concept is ready.");
    });
    document.querySelectorAll("[data-preview]").forEach(function (button) { button.addEventListener("click", function () { const showCode = button.dataset.preview === "code"; preview.classList.toggle("hidden", showCode); code.classList.toggle("hidden", !showCode); document.querySelectorAll(".preview-tab").forEach(function (tab) { tab.classList.toggle("active", tab === button); }); }); });
    const publish = document.getElementById("publish-site");
    if (publish) publish.addEventListener("click", async function () {
      await J.whenReady();
      const user = J.currentUser(); if (!user || user.role !== "vendor") { J.toast("Log in as an Online Vendor to publish to your store.", true); location.href = "auth.html"; return; }
      const stores = J.getStores(), index = stores.findIndex(function (store) { return store.ownerId === user.id; });
      if (index < 0) { J.toast("Create a vendor store before publishing.", true); location.href = "dashboard.html"; return; }
      stores[index].description = prompt.value.trim(); stores[index].siteConcept = generated.html;
      if (J.write(J.KEYS.stores, stores)) J.toast("Storefront concept published to your store.");
    });
    const download = document.getElementById("download-site");
    if (download) download.addEventListener("click", function () { if (!generated) return; const link = document.createElement("a"); link.href = URL.createObjectURL(new Blob([generated.html], { type: "text/html;charset=utf-8" })); link.download = "jovan-storefront.html"; document.body.appendChild(link); link.click(); link.remove(); window.setTimeout(function () { URL.revokeObjectURL(link.href); }, 1000); });
    const widgetRoot = document.getElementById("ai-widget-root"), fab = document.querySelector(".ai-fab");
    if (widgetRoot && fab) {
      fab.addEventListener("click", function () {
        if (widgetRoot.firstElementChild) { widgetRoot.innerHTML = ""; return; }
        widgetRoot.innerHTML = '<section class="ai-widget"><div class="ai-widget-head"><strong>✳ JOVAN Concierge</strong><button type="button" aria-label="Close assistant">×</button></div><div class="ai-widget-log"><div class="chat-message assistant-message">Hi! I can answer questions about stores, orders, shopping, and JOVAN.</div></div><form class="ai-widget-form"><input placeholder="Ask JOVAN anything…" autocomplete="off"><button type="submit">↑</button></form></section>';
        const widget = widgetRoot.querySelector(".ai-widget"); widget.querySelector(".ai-widget-head button").addEventListener("click", function () { widgetRoot.innerHTML = ""; });
        attachChat(widget.querySelector("form"), widget.querySelector("input"), widget.querySelector(".ai-widget-log"));
      });
    }
  });
}());
