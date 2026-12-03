(function () {
  "use strict";
  const J = window.Jovan;
  // AI API integration point: call your server-side model endpoint here; keep provider secrets off the client.
  const answers = [
    { words: ["store", "setup", "set up", "create", "builder"], answer: "To set up your vendor store: 1) Create an account and choose Online Vendor. 2) Open Dashboard → Store builder to add your store name, category, description, contact link, and policies. Choose JOVAN's default artwork or upload your own cover and logo. 3) Add products, services, and portfolio projects with their own images. 4) Publish a broadcast. Your storefront appears in the marketplace, and customer orders stay private in Dashboard → Orders. With Supabase configured, signed-in vendors' stores sync across devices; if cloud sync is unavailable, changes remain in the current browser and are retried on your next visit." },
    { words: ["order", "orders", "track", "status", "delivery"], answer: "Customers can see their orders and current status in Dashboard → My orders. Vendors can update an order from their private Dashboard → Orders inbox; the customer receives an in-app notification whenever its status changes. For delivery arrangements, vendors can contact the customer using the phone number on the order." },
    { words: ["broadcast", "promotion", "announce", "update"], answer: "Vendors can publish an update from Dashboard → Broadcasts. Add a title, choose an update type, write a short message, and publish. It appears in the marketplace feed, and customers following your store receive a notification." },
    { words: ["custom", "bespoke", "portfolio", "quote", "design"], answer: "Add a bespoke service from Dashboard → Products & services. Add case studies from Dashboard → Portfolio and upload a separate image for each project (or provide an image URL). Customers can preview your store, choose Step inside, and request a quote from the full storefront. Uploaded images are saved in this browser." },
    { words: ["payment", "paystack", "checkout", "pay"], answer: "After you place an order, JOVAN shows the vendor’s bank and account details, with buttons to copy the exact amount and account number into your banking app. Transfer directly to the vendor and confirm payment with them; JOVAN does not verify bank transfers or collect the money." },
    { words: ["customer", "shop", "buy", "follow", "browse"], answer: "Choose Customer when you sign up, then browse the marketplace. Select a store card for a quick preview and choose Step inside to see the full storefront. You must log in or create a customer account before placing an order or requesting a bespoke quote. Follow stores for updates and track purchases in Dashboard → My orders." },
    { words: ["login", "password", "account", "security"], answer: "Use the email address and password you registered with. JOVAN uses Supabase for online accounts and shared stores when cloud sync is configured; browser-only data stays on this device. Do not use this prototype to store sensitive production customer data." }
  ];
  function containsWord(query, word) {
    return new RegExp("\\b" + word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b").test(query);
  }
  function helpReply(user, state) {
    const role = user && user.role;
    const replies = role === "vendor" ? [
      "Absolutely. Start in Dashboard → Store builder: add your store name, category, description, branding, and policies, then save. After that, I can guide you through adding a product, portfolio project, or broadcast. Which would you like to do next?",
      "Let's take it one step at a time. To add something customers can buy, open Dashboard → Products & services and choose to add a product or bespoke service. Tell me what you’re trying to add and I’ll walk you through it.",
      "I’m here to guide you. For your store, use Dashboard → Store builder; for products and services, open Products & services; for incoming orders, open Orders. Which page are you on right now?"
    ] : role === "customer" ? [
      "Of course. Start in Marketplace and browse stores or filter by products, services, and broadcasts. Open a store to explore it; sign in as a customer to place an order or request a quote. What are you looking for?",
      "Let's get you to the right place: open Marketplace to find a vendor, or Dashboard → My orders to check an existing purchase. Are you shopping or tracking an order?",
      "I can walk you through it. Tell me whether you want to find a product, contact a vendor about custom work, or check an order."
    ] : [
      "Sure—what are you hoping to do? If you’re starting a business, choose Online Vendor to create a store. If you want to shop, choose Customer and explore Marketplace. Tell me which path you want and I’ll guide you through the next step.",
      "Let’s make it practical: vendors can build a store, list products, and manage orders from the dashboard; customers can browse Marketplace, order, and track purchases. Which one describes what you need?",
      "I can help with a specific next step. Are you here to set up a vendor store, find something to buy, request custom work, or track an order?"
    ];
    const index = state.helpCount % replies.length;
    state.helpCount += 1;
    return replies[index];
  }
  function reply(text, user, state) {
    const query = text.toLowerCase().replace(/[’‘]/g, "'");
    if (/\bwho\b.*\b(own|owns|owner|created|founded|made)\b|\b(owner|founder) of\b/.test(query)) {
      return "JOVAN is owned by ORJI TREVOR and designed by TREVS DESIGN.";
    }
    if (/\bhow\b.*\b(work|works|use|function|operate)\b|\bhow it works\b/.test(query) || /\bwhat is jovan\b/.test(query)) {
      return "Here’s how JOVAN works for Online Vendors: 1) Sign up with your personal details and choose Online Vendor. 2) Create and customize your store, profile, and bespoke portfolio in your dashboard, with JOVAN AI to guide you. 3) Publish products, services, offers, and business updates to the Marketplace. 4) Manage store updates and incoming orders privately from your dashboard, and get notifications when customers connect. To get started, choose “Join as an Online Vendor” and then open Dashboard → Store builder.";
    }
    if (user && user.role === "vendor" && (/\bmy orders?\b/.test(query) || /\bprivate\b/.test(query))) return "Your vendor order inbox is available in Dashboard → Orders. The app filters it by your vendor account, so you only see orders placed with your store.";
    const match = answers.find(function (item) {
      return item.words.some(function (word) {
        return word.indexOf(" ") >= 0 ? query.indexOf(word) >= 0 : containsWord(query, word);
      });
    });
    if (match) return match.answer;
    if (/\bhelp\b|\bwhat can you do\b|\bcan you help\b/.test(query)) return helpReply(user, state);
    if (/^(hi|hello|hey|good morning|good afternoon|good evening)[!. ]*$/.test(query)) return "Hi! I’m JOVAN’s guide. I can walk you through setting up a vendor store, finding products, placing or tracking an order, or requesting bespoke work. What would you like to do?";
    return "I can guide you through JOVAN step by step. For example, ask “How does JOVAN work?”, “Who owns JOVAN?”, “How do I set up my store?”, or “How do I track an order?” You can also tell me what you’re trying to do and I’ll suggest the next step.";
  }
  function appendMessage(log, text, kind) { const message = document.createElement("div"); message.className = "chat-message " + (kind === "user" ? "user-message" : "assistant-message"); message.textContent = text; log.appendChild(message); log.scrollTop = log.scrollHeight; }
  function attachChat(form, input, log) {
    if (!form || !input || !log) return;
    const conversation = { helpCount: 0 };
    form.addEventListener("submit", function (event) { event.preventDefault(); const text = input.value.trim(); if (!text) return; appendMessage(log, text, "user"); input.value = ""; window.setTimeout(function () { appendMessage(log, reply(text, J.currentUser(), conversation), "assistant"); }, 220); });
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
