(function () {
  "use strict";
  const J = window.Jovan;
  // AI requests use the server-side Supabase function; provider credentials never enter the browser.
  const answers = [
    { words: ["store", "setup", "set up", "create", "builder"], answer: "To set up your vendor store: 1) Create an account and choose Online Vendor. 2) Open Dashboard → Store builder to add your store name, category, description, contact link, and policies. Choose JOVAN's default artwork or upload your own cover and logo. 3) Add products, services, and portfolio projects with their own images. 4) Publish a broadcast. Your storefront appears in the marketplace, and customer orders stay private in Dashboard → Orders. With Supabase configured, signed-in vendors' stores sync across devices; if cloud sync is unavailable, changes remain in the current browser and are retried on your next visit." },
    { words: ["search", "filter", "category", "find a store"], answer: "In Marketplace, search by store, maker, or idea and use the category menu to narrow the results. Select a store card for a quick preview, then choose Step inside to see the full store." },
    { words: ["wishlist", "favorite", "save for later"], answer: "Save a product or portfolio piece with its heart button inside a store. Open Wishlist from the header or your dashboard to revisit saved items. You need to sign in to keep a wishlist on your account." },
    { words: ["order", "orders", "track", "status", "delivery"], answer: "Customers can see their orders and current status in Dashboard → My orders. Vendors can update an order from their private Dashboard → Orders inbox; the customer receives an in-app notification whenever its status changes. For delivery arrangements, vendors can contact the customer using the phone number on the order." },
    { words: ["broadcast", "promotion", "announce", "update"], answer: "Vendors can publish an update from Dashboard → Broadcasts. Add a title, choose an update type, write a short message, and publish. It appears in the marketplace feed, and customers following your store receive a notification." },
    { words: ["product", "service", "restock", "listing", "remove"], answer: "Vendors can add products or bespoke services in Dashboard → Products & services. Use Edit / restock to change a listing or its stock, and Remove to take it out of the store. Customers can order products or request a quote for services." },
    { words: ["custom", "bespoke", "portfolio", "quote", "design"], answer: "Add a bespoke service from Dashboard → Products & services. Add case studies from Dashboard → Portfolio and upload a separate image for each project (or provide an image URL). Customers can preview your store, choose Step inside, and request a quote from the full storefront. Uploaded images are saved in this browser." },
    { words: ["notification", "bell", "alert"], answer: "The bell in the header opens your JOVAN notifications. Customers receive order and followed-store updates; vendors receive order and inquiry notices. Notifications are tied to the account currently signed in." },
    { words: ["payment", "paystack", "checkout", "pay"], answer: "After you place an order, JOVAN shows the vendor’s bank and account details, with buttons to copy the exact amount and account number into your banking app. Transfer directly to the vendor and confirm payment with them; JOVAN does not verify bank transfers or collect the money." },
    { words: ["customer", "shop", "buy", "follow", "browse"], answer: "Choose Customer when you sign up, then browse the marketplace. Select a store card for a quick preview and choose Step inside to see the full storefront. You must log in or create a customer account before placing an order or requesting a bespoke quote. Follow stores for updates and track purchases in Dashboard → My orders." },
    { words: ["vendor", "account", "role"], answer: "Choose Online Vendor at sign-up to create a public store and manage products, orders, inquiries, and broadcasts. An existing customer can use Become a Vendor to add vendor access to that account." },
    { words: ["login", "password", "account", "security"], answer: "Use the email address and password you registered with. JOVAN uses Supabase for online accounts and shared stores when cloud sync is configured; browser-only data stays on this device. Do not use this prototype to store sensitive production customer data." }
  ];
  function getPageKey() {
    const page = location.pathname.split("/").pop().toLowerCase();
    if (page === "index.html" || !page) return "home";
    if (page === "how-it-works.html") return "guide";
    if (page === "marketplace.html") return "marketplace";
    if (page === "store.html") return "store";
    if (page === "dashboard.html") return "dashboard";
    if (page === "auth.html") return "auth";
    if (page === "ai-studio.html") return "ai-studio";
    return "site";
  }
  function reply(text, user) {
    const query = text.toLowerCase();
    if (user && user.role === "vendor" && (query.indexOf("my orders") >= 0 || query.indexOf("private") >= 0)) return "Your vendor order inbox is available in Dashboard → Orders. The app filters it by your vendor account, so you only see orders placed with your store.";
    if ((query.indexOf("edit") >= 0 || query.indexOf("revise") >= 0) && query.indexOf("store") >= 0) return "Edit your store profile in Dashboard → Store builder. To revise an AI-built storefront, sign in as a vendor and open AI Studio; your published prompt and design load automatically, so you can change the prompt, generate a new preview, and publish the update.";
    const match = answers.find(function (item) { return item.words.some(function (word) { return query.indexOf(word) >= 0; }); });
    return match ? match.answer : "I can help with store setup, products and services, customer orders, broadcasts, shopping, notifications, or payment setup. Tell me which part of JOVAN you’re working on and I’ll walk you through it.";
  }
  function appendMessage(log, text, kind) { const message = document.createElement("div"); message.className = "chat-message " + (kind === "user" ? "user-message" : "assistant-message"); message.textContent = text; log.appendChild(message); log.scrollTop = log.scrollHeight; }
  async function askRemote(mode, input, user) {
    const client = await J.getSupabaseClient();
    if (!client) return null;
    const result = await client.functions.invoke("jovan-assistant", {
      body: { mode: mode, question: mode === "answer" ? input : undefined, prompt: mode === "storefront" ? input : undefined, role: user && user.role, page: getPageKey() },
    });
    if (result.error) throw result.error;
    if (!result.data) throw new Error("The AI service returned no response.");
    if (mode === "answer" && typeof result.data.answer === "string" && result.data.answer.trim()) return result.data.answer.trim();
    if (mode === "storefront" && result.data.storefront && typeof result.data.storefront === "object") return result.data.storefront;
    throw new Error("The AI service returned an unexpected response.");
  }
  function attachChat(form, input, log) {
    if (!form || !input || !log) return;
    form.addEventListener("submit", async function (event) {
      event.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      if (text.length > 2000) { J.toast("Please keep your question under 2,000 characters.", true); return; }
      const user = J.currentUser();
      appendMessage(log, text, "user");
      input.value = "";
      const pending = document.createElement("div");
      pending.className = "chat-message assistant-message";
      pending.textContent = "Thinking…";
      log.appendChild(pending);
      log.scrollTop = log.scrollHeight;
      try {
        const answer = await askRemote("answer", text, user);
        pending.textContent = answer || "AI is not configured for this deployment. " + reply(text, user);
      } catch (error) {
        console.error("Could not reach JOVAN AI:", error);
        pending.textContent = "I couldn’t reach the full AI assistant just now. " + reply(text, user);
      }
      log.scrollTop = log.scrollHeight;
    });
  }
  function escapeCode(text) { return String(text).replace(/[&<>"']/g, function (char) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]; }); }
  function generateSite(prompt) {
    const clean = prompt.trim(); if (!clean) { J.toast("Describe the business or storefront you want to create.", true); return null; }
    const theme = /cake|food|pastry|bakery/i.test(clean) ? ["#805b43","#f3e8d8","A little something lovely"] : /tech|digital|software/i.test(clean) ? ["#55412e","#eee4d3","Thoughtfully made for modern life"] : ["#9b4e2c","#f1e7d8","Made with intention"];
    const title = clean.split(/[.!?]/)[0].slice(0, 62);
    const html = '<!doctype html>\n<html lang="en">\n<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' + escapeCode(title) + '</title><style>\n*{box-sizing:border-box}body{margin:0;background:' + theme[1] + ';color:#202b3b;font:16px Arial,sans-serif}.bar{padding:18px 8%;display:flex;justify-content:space-between;border-bottom:1px solid #ddd6}main{max-width:900px;margin:10vh auto;padding:24px}small{color:' + theme[0] + ';letter-spacing:.18em;text-transform:uppercase}h1{font:normal clamp(38px,7vw,72px)/1.05 Georgia,serif;max-width:750px;margin:20px 0}p{color:#687382;max-width:550px;line-height:1.7}.button{display:inline-block;margin-top:18px;background:' + theme[0] + ';color:white;padding:13px 19px;border:0;text-decoration:none;cursor:pointer}.inquiry{display:flex;gap:8px;max-width:500px;margin:25px 0}.inquiry input{flex:1;min-width:0;padding:12px;border:1px solid #ddd}.cards{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:55px}.cards div{min-height:100px;padding:17px;background:#fff9;border:1px solid #ddd8;font-size:12px}@media(max-width:600px){.cards{grid-template-columns:1fr}.inquiry{flex-direction:column}}\n</style></head>\n<body><header class="bar"><strong>STUDIO / ' + escapeCode(title.slice(0, 20).toUpperCase()) + '</strong><span>MENU&nbsp;&nbsp; CONTACT</span></header><main><small>' + escapeCode(theme[2]) + '</small><h1>' + escapeCode(title) + '</h1><p>' + escapeCode(clean) + '. A considered collection, made for you. Explore the work and get in touch to make something personal.</p><form class="inquiry" id="inquiry-form"><input type="email" placeholder="Your email address" required><button class="button">Request a quote ↗</button></form><p id="inquiry-feedback" aria-live="polite"></p><section class="cards"><div>01 &nbsp; OUR STORY</div><div>02 &nbsp; SIGNATURE WORK</div><div>03 &nbsp; GET IN TOUCH</div></section></main><script>document.getElementById("inquiry-form").addEventListener("submit",function(event){event.preventDefault();document.getElementById("inquiry-feedback").textContent="Thanks! The studio will be in touch.";event.currentTarget.reset();});</script></body></html>';
    return { html: html, title: title };
  }
  function generateConceptSite(prompt, concept) {
    const clean = prompt.trim();
    const theme = /^#[0-9a-f]{6}$/i.test(concept && concept.theme || "")
      ? concept.theme
      : /cake|food|pastry|bakery/i.test(clean) ? "#805b43" : /tech|digital|software/i.test(clean) ? "#55412e" : "#9b4e2c";
    const title = String(concept && concept.title || clean.split(/[.!?]/)[0]).trim().slice(0, 70);
    const tagline = String(concept && concept.tagline || "Made with intention").trim().slice(0, 100);
    const description = String(concept && concept.description || clean).trim().slice(0, 500);
    const requestedSections = Array.isArray(concept && concept.sections) && concept.sections.length
      ? concept.sections.slice(0, 3)
      : [
      { title: "Our story", description: "A little about the people and ideas behind this store." },
      { title: "Signature work", description: "Explore a considered collection, made with care." },
      { title: "Get in touch", description: "Tell us what you have in mind and start a conversation." },
    ];
    while (requestedSections.length < 3) requestedSections.push({ title: "Discover", description: "Explore more from this independent store." });
    const sections = requestedSections.map(function (item) {
      return {
        title: String(item && item.title || "Discover").trim().slice(0, 50),
        description: String(item && item.description || "").trim().slice(0, 160),
      };
    });
    const cards = sections.map(function (item, index) {
      return '<article><span>0' + (index + 1) + '</span><h2>' + escapeCode(item.title) + '</h2><p>' + escapeCode(item.description) + '</p></article>';
    }).join("");
    const html = '<!doctype html>\n<html lang="en">\n<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' + escapeCode(title) + '</title><style>\n*{box-sizing:border-box}body{margin:0;background:#f4eee5;color:#29241f;font:16px Arial,sans-serif}.bar{padding:20px 8%;display:flex;justify-content:space-between;border-bottom:1px solid #ddd5c9;letter-spacing:.08em;font-size:12px}main{max-width:1040px;margin:8vh auto;padding:24px}small,.kicker{color:' + theme + ';letter-spacing:.18em;text-transform:uppercase}h1{font:normal clamp(42px,8vw,82px)/1.02 Georgia,serif;max-width:800px;margin:20px 0}main>p{color:#6b6258;max-width:600px;line-height:1.8}.button{display:inline-block;margin-top:18px;background:' + theme + ';color:white;padding:13px 19px;text-decoration:none}.cards{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-top:60px}.cards article{padding:24px 20px;min-height:190px;background:#fffaf2;border:1px solid #e4dbce}.cards article>span{color:' + theme + ';font-size:12px;letter-spacing:.12em}.cards h2{font:normal 25px Georgia,serif}.cards p{color:#756d63;line-height:1.6;font-size:14px}@media(max-width:650px){.cards{grid-template-columns:1fr}.bar{padding:16px 6%}}\n</style></head>\n<body><header class="bar"><strong>' + escapeCode(title.toUpperCase()) + '</strong><span>INDEPENDENT / JOVAN</span></header><main><small class="kicker">' + escapeCode(tagline) + '</small><h1>' + escapeCode(title) + '</h1><p>' + escapeCode(description) + '</p><a class="button" href="#offerings">Explore the store ↘</a><section class="cards" id="offerings">' + cards + '</section></main></body></html>';
    const design = { title: title, tagline: tagline, description: description, theme: theme, sections: sections };
    return { html: html, title: title, tagline: tagline, description: description, design: design };
  }
  document.addEventListener("DOMContentLoaded", async function () {
    await J.whenReady();
    const studioForm = document.getElementById("studio-chat-form");
    const studioLog = document.getElementById("studio-chat-log");
    attachChat(studioForm, document.getElementById("studio-chat-input"), studioLog);
    document.querySelectorAll(".quick-prompts button").forEach(function (button) { button.addEventListener("click", function () { const input = document.getElementById("studio-chat-input"); input.value = button.textContent; input.form.requestSubmit(); }); });
    const prompt = document.getElementById("generator-prompt"), preview = document.getElementById("preview-pane"), code = document.getElementById("code-pane");
    let generated = null;
    let promptEdited = false;
    if (prompt) prompt.addEventListener("input", function () {
      promptEdited = true;
      if (generated) document.getElementById("publish-site").disabled = true;
    });
    function renderGenerated() {
      preview.innerHTML = '<iframe class="generated-site-frame" title="Generated JOVAN storefront preview" sandbox="" srcdoc="' + J.escapeHtml(generated.html) + '"></iframe>';
      code.textContent = generated.html;
      document.getElementById("publish-site").disabled = false;
      document.getElementById("download-site").disabled = false;
    }
    const user = J.currentUser();
    if (prompt && !user) {
      const loginLink = document.createElement("a");
      loginLink.className = "button button-outline";
      loginLink.href = "auth.html?mode=login&next=" + encodeURIComponent("ai-studio.html");
      loginLink.textContent = "Log in to use the storefront builder";
      document.querySelector(".generator-actions").appendChild(loginLink);
    }
    function restoreSavedStorefront() {
      if (!prompt || promptEdited || generated || !user || user.role !== "vendor") return;
      const savedStore = J.getStores().find(function (store) { return store.ownerId === user.id; });
      if (!savedStore || !savedStore.sitePrompt || (!savedStore.siteDesign && !savedStore.siteConcept)) return;
      prompt.value = savedStore.sitePrompt;
      generated = generateConceptSite(savedStore.sitePrompt, savedStore.siteDesign || {
        title: savedStore.siteTitle || savedStore.name,
        tagline: savedStore.siteTagline || "Made with intention",
        description: savedStore.siteDescription || savedStore.sitePrompt,
        theme: savedStore.siteTheme || savedStore.theme,
      });
      renderGenerated();
    }
    restoreSavedStorefront();
    if (prompt && typeof J.whenStoresReady === "function") {
      J.whenStoresReady().then(restoreSavedStorefront).catch(function (error) {
        console.error("Could not load storefront data for AI Studio:", error);
      });
    }
    const generate = document.getElementById("generate-site");
    if (generate) generate.addEventListener("click", async function () {
      if (!J.currentUser()) {
        J.toast("Log in before using the storefront builder.", true);
        location.href = "auth.html?mode=login&next=" + encodeURIComponent("ai-studio.html");
        return;
      }
      const cleanPrompt = prompt.value.trim();
      if (!cleanPrompt) { J.toast("Describe the business or storefront you want to create.", true); return; }
      if (cleanPrompt.length > 2000) { J.toast("Keep your storefront prompt under 2,000 characters.", true); return; }
      generate.disabled = true;
      prompt.disabled = true;
      generate.textContent = "Designing your storefront…";
      try {
        let concept = null;
        let aiUnavailable = false;
        try { concept = await askRemote("storefront", cleanPrompt, J.currentUser()); }
        catch (error) {
          aiUnavailable = true;
          console.error("Could not reach JOVAN storefront AI:", error);
          J.toast("The AI design service is unavailable; a local storefront draft was created instead.", true);
        }
        generated = generateConceptSite(cleanPrompt, concept);
        renderGenerated();
        if (!concept && !aiUnavailable) J.toast("AI isn't configured here; your local storefront draft is ready to preview.", true);
      } finally {
        generate.disabled = false;
        prompt.disabled = false;
        generate.innerHTML = 'Generate storefront <span>✳</span>';
      }
    });
    document.querySelectorAll("[data-preview]").forEach(function (button) { button.addEventListener("click", function () { const showCode = button.dataset.preview === "code"; preview.classList.toggle("hidden", showCode); code.classList.toggle("hidden", !showCode); document.querySelectorAll(".preview-tab").forEach(function (tab) { tab.classList.toggle("active", tab === button); }); }); });
    const publish = document.getElementById("publish-site");
    if (publish) publish.addEventListener("click", async function () {
      await J.whenReady();
      if (!generated) { J.toast("Generate a storefront before publishing.", true); return; }
      const currentUser = J.currentUser();
      if (!currentUser || currentUser.role !== "vendor") {
        J.toast("A vendor account is required to publish a storefront.", true);
        location.href = currentUser ? "dashboard.html?mode=vendor-setup" : "auth.html?role=vendor";
        return;
      }
      publish.disabled = true;
      try {
        await J.updateOwnedStore({
          sitePrompt: prompt.value.trim(),
          siteConcept: generated.html,
          siteTitle: generated.title,
          siteTagline: generated.tagline,
          siteDescription: generated.description,
          siteDesign: generated.design,
          siteUpdatedAt: new Date().toISOString(),
        }, "AI storefront published to your store.", "store");
      } catch (error) {
        console.error("Could not publish the AI storefront:", error);
        J.toast("Could not publish your storefront: " + error.message, true);
      } finally {
        publish.disabled = false;
      }
    });
    const download = document.getElementById("download-site");
    if (download) download.addEventListener("click", function () { if (!generated) return; const link = document.createElement("a"); link.href = URL.createObjectURL(new Blob([generated.html], { type: "text/html;charset=utf-8" })); link.download = "jovan-storefront.html"; document.body.appendChild(link); link.click(); link.remove(); window.setTimeout(function () { URL.revokeObjectURL(link.href); }, 1000); });
    const widgetRoot = document.getElementById("ai-widget-root"), fab = document.querySelector(".ai-fab");
    if (widgetRoot && fab) {
      fab.addEventListener("click", function () {
        if (widgetRoot.firstElementChild) { widgetRoot.innerHTML = ""; return; }
        widgetRoot.innerHTML = '<section class="ai-widget"><div class="ai-widget-head"><strong>✳ JOVAN Concierge</strong><button type="button" aria-label="Close assistant">×</button></div><div class="ai-widget-log"><div class="chat-message assistant-message">Ask me about any JOVAN page, button, customer feature, vendor tool, or process.</div></div><form class="ai-widget-form"><input placeholder="Ask JOVAN anything…" autocomplete="off" maxlength="2000"><button type="submit">↑</button></form></section>';
        const widget = widgetRoot.querySelector(".ai-widget"); widget.querySelector(".ai-widget-head button").addEventListener("click", function () { widgetRoot.innerHTML = ""; });
        attachChat(widget.querySelector("form"), widget.querySelector("input"), widget.querySelector(".ai-widget-log"));
      });
    }
  });
}());
