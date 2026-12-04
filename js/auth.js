(function () {
  "use strict";
  const J = window.Jovan;
  document.addEventListener("DOMContentLoaded", function () {
    const form = document.getElementById("auth-form");
    if (!form) return;
    const modeTabs = Array.from(document.querySelectorAll("[data-auth-mode]"));
    const signup = document.getElementById("signup-fields");
    const login = document.getElementById("login-fields");
    const emailInput = document.getElementById("email");
    const passwordInput = document.getElementById("password");
    const loginEmailInput = document.getElementById("login-email");
    const loginPasswordInput = document.getElementById("login-password");
    const signupButton = document.getElementById("signup-button");
    const loginButton = document.getElementById("login-button");
    const migrateLocalAccountButton = document.getElementById("migrate-local-account");
    const message = document.getElementById("auth-message");
    const params = new URLSearchParams(location.search);
    let mode = "signup";
    let localAccountToMigrate = null;
    function getSupabaseClient() {
      return J.getSupabaseClient();
    }
    function setMode(next) {
      if (next !== "login") {
        localAccountToMigrate = null;
        migrateLocalAccountButton.classList.add("hidden");
      }
      mode = next; signup.classList.toggle("hidden", mode !== "signup"); login.classList.toggle("hidden", mode !== "login");
      signupButton.classList.toggle("hidden", mode !== "signup"); loginButton.classList.toggle("hidden", mode !== "login");
      emailInput.required = mode === "signup";
      passwordInput.required = mode === "signup";
      signup.querySelectorAll("input, select, textarea").forEach(function (field) { field.required = mode === "signup" && ["name", "email", "password"].indexOf(field.name) >= 0; });
      form.querySelectorAll('input[name="role"]').forEach(function (field) { field.required = mode === "signup"; });
      form.querySelector('[name="identifier"]').required = mode === "login";
      form.querySelector('[name="loginPassword"]').required = mode === "login";
      modeTabs.forEach(function (tab) { tab.classList.toggle("active", tab.dataset.authMode === mode); });
      document.getElementById("auth-title").textContent = mode === "signup" ? "Create your account" : "Welcome back";
      document.getElementById("auth-subtitle").textContent = mode === "signup" ? "A few details and you’re in." : "Pick up right where you left off.";
      message.textContent = "";
    }
    function prepareLocalAccountMigration() {
      const account = localAccountToMigrate;
      if (!account) return;
      localAccountToMigrate = null;
      migrateLocalAccountButton.classList.add("hidden");
      setMode("signup");
      const savedStore = account.role === "vendor"
        ? J.getStores().find(function (store) { return store.ownerId === account.id; })
        : null;
      const role = account.role === "vendor" || account.role === "customer" ? account.role : "";
      const roleInput = role ? form.querySelector('input[name="role"][value="' + role + '"]') : null;
      if (roleInput) roleInput.checked = true;
      form.elements.name.value = account.name || "";
      emailInput.value = account.email || normalizeEmail(loginEmailInput.value);
      passwordInput.value = loginPasswordInput.value;
      form.elements.businessName.value = account.businessName || savedStore && savedStore.name || "";
      form.elements.category.value = account.category || savedStore && savedStore.category || "";
      form.elements.phone.value = role === "customer" ? account.phone || "" : "";
      form.elements.delivery.value = account.delivery || "";
      updateRoleFields();
      message.textContent = "Review these details and create your JOVAN account to connect this profile and its saved data.";
    }
    function updateRoleFields() {
      const selected = form.querySelector('input[name="role"]:checked');
      document.querySelector(".vendor-fields").classList.toggle("hidden", !selected || selected.value !== "vendor");
      document.querySelector(".customer-fields").classList.toggle("hidden", !selected || selected.value !== "customer");
      form.querySelector('[name="businessName"]').required = mode === "signup" && !!selected && selected.value === "vendor";
      form.querySelector('[name="category"]').required = mode === "signup" && !!selected && selected.value === "vendor";
      form.querySelector('[name="delivery"]').required = mode === "signup" && !!selected && selected.value === "customer";
    }
    function normalizeEmail(value) { return String(value || "").trim().toLowerCase(); }
    function matchesEmail(user, email) {
      return normalizeEmail(user.email) === email;
    }
    function persistSupabaseAccount(authUser, activateSession) {
      const metadata = authUser.user_metadata || {};
      const storedUsers = J.read(J.KEYS.users, []);
      const users = Array.isArray(storedUsers) ? storedUsers : [];
      const existing = users.find(function (item) {
        return item.id === authUser.id || normalizeEmail(item.email) === normalizeEmail(authUser.email);
      });
      const roleValue = metadata.role || existing && existing.role;
      const role = roleValue === "vendor" ? "vendor" : "customer";
      const profile = Object.assign({}, existing || {}, {
        id: authUser.id,
        name: String(metadata.full_name || existing && existing.name || authUser.email || "JOVAN member").trim(),
        email: normalizeEmail(authUser.email || existing && existing.email),
        role: role,
        delivery: String(metadata.delivery || existing && existing.delivery || ""),
        followed: existing && Array.isArray(existing.followed) ? existing.followed : [],
        createdAt: existing && existing.createdAt || authUser.created_at || new Date().toISOString(),
        authProvider: "supabase"
      });
      delete profile.password;
      if (role === "customer") profile.phone = String(metadata.phone || existing && existing.phone || "").trim();
      else delete profile.phone;
      if (existing && existing.id !== authUser.id) {
        [
          [J.KEYS.orders, ["customerId", "vendorId"]],
          [J.KEYS.inquiries, ["customerId", "vendorId"]],
          [J.KEYS.broadcasts, ["ownerId"]],
          [J.KEYS.notifications, ["userId", "actorId"]]
        ].forEach(function (entry) {
          const records = J.read(entry[0], []);
          if (!Array.isArray(records)) return;
          let changed = false;
          const migrated = records.map(function (record) {
            const copy = Object.assign({}, record);
            entry[1].forEach(function (field) {
              if (copy[field] === existing.id) {
                copy[field] = authUser.id;
                changed = true;
              }
            });
            return copy;
          });
          if (changed) J.write(entry[0], migrated);
        });
        [[J.KEYS.follows, "followed"], [J.KEYS.wishlist, "wishlist"]].forEach(function (entry) {
          const records = J.read(entry[0], {});
          if (!records || typeof records !== "object" || Array.isArray(records) || !Object.prototype.hasOwnProperty.call(records, existing.id)) return;
          if (!Object.prototype.hasOwnProperty.call(records, authUser.id)) records[authUser.id] = records[existing.id];
          delete records[existing.id];
          J.write(entry[0], records);
        });
      }
      if (role === "vendor" && activateSession) {
        const stores = J.getStores();
        let store = stores.find(function (item) { return item.ownerId === authUser.id; });
        if (!store && existing) store = stores.find(function (item) { return item.ownerId === existing.id; });
        if (!store) {
          store = {
            id: authUser.id + "-store",
            ownerId: authUser.id,
            name: String(metadata.business_name || profile.name + "'s Store").trim(),
            category: String(metadata.category || "Other"),
            description: "A new independent business on JOVAN.",
            theme: "#c68b55",
            products: [],
            portfolio: [],
            published: true,
            createdAt: new Date().toISOString()
          };
          stores.push(store);
        } else {
          store = Object.assign({}, store, { ownerId: authUser.id });
          const index = stores.findIndex(function (item) { return item.id === store.id; });
          stores[index] = store;
        }
        profile.storeId = store.id;
        if (!J.write(J.KEYS.stores, stores)) throw new Error("Could not save your store profile in this browser.");
      }
      const updatedUsers = users.filter(function (item) { return item.id !== authUser.id && (!existing || item.id !== existing.id); });
      updatedUsers.push(profile);
      if (!J.write(J.KEYS.users, updatedUsers)) throw new Error("Could not save your account profile in this browser.");
      if (activateSession) {
        if (!J.write(J.KEYS.session, profile)) throw new Error("Could not start your JOVAN session.");
      }
      return profile;
    }
    function returnPath() {
      const requested = params.get("next");
      if (!requested) return "";
      try {
        const target = new URL(requested, location.href);
        const page = target.pathname.split("/").pop();
        return target.origin === location.origin && ["store.html", "marketplace.html", "ai-studio.html"].indexOf(page) >= 0 ? page + target.search : "";
      } catch (_) { return ""; }
    }
    modeTabs.forEach(function (tab) { tab.addEventListener("click", function () { setMode(tab.dataset.authMode); }); });
    migrateLocalAccountButton.addEventListener("click", prepareLocalAccountMigration);
    form.querySelectorAll('input[name="role"]').forEach(function (input) { input.addEventListener("change", updateRoleFields); });
    if (params.get("role") === "vendor" || params.get("role") === "customer") { form.querySelector('input[value="' + params.get("role") + '"]').checked = true; updateRoleFields(); }
    setMode(params.get("mode") === "login" ? "login" : "signup");
    console.log("clicked");
    signupButton.addEventListener("click", async function (event) {
      if (!window.JOVAN_SUPABASE_URL || !window.JOVAN_SUPABASE_ANON_KEY) return;
      event.preventDefault();
      if (!form.reportValidity()) return;
      message.textContent = "";
      signupButton.disabled = true;
      try {
        const supabase = await getSupabaseClient();
        const email = normalizeEmail(emailInput.value);
        const password = passwordInput.value;
        const role = String(form.querySelector('input[name="role"]:checked').value);
        const customerPhone = String(form.elements.phone.value || "").trim();
        if (role === "customer" && customerPhone && customerPhone.replace(/\D/g, "").length < 7) {
          message.textContent = "Enter a valid phone number, or leave the optional field blank.";
          return;
        }
        const signupResult = await supabase.auth.signUp({
          email: email,
          password: password,
          options: {
            data: {
              full_name: String(form.elements.name.value).trim(),
              role: role,
              business_name: String(form.elements.businessName.value || "").trim(),
              category: String(form.elements.category.value || ""),
              phone: role === "customer" ? customerPhone : "",
              delivery: String(form.elements.delivery.value || "").trim()
            }
          }
        });
        if (signupResult.error) {
          console.error("Supabase signup error:", signupResult.error.message);
          message.textContent = signupResult.error.message;
          return;
        }
        if (signupResult.data.user && Array.isArray(signupResult.data.user.identities) && signupResult.data.user.identities.length === 0) {
          message.textContent = "An account with that email already exists. Log in with it instead.";
          return;
        }
        console.info("User signed up:", signupResult.data.user);
        let authUser = signupResult.data.session && signupResult.data.session.user || signupResult.data.user;
        if (!signupResult.data.session) {
          const loginResult = await supabase.auth.signInWithPassword({ email: email, password: password });
          if (loginResult.error) {
            console.error("Automatic sign-in after signup failed:", loginResult.error.message);
            message.textContent = loginResult.error.code === "email_not_confirmed"
              ? "Supabase email confirmation is still enabled. Turn off Confirm email in Supabase Authentication settings to sign up and enter immediately."
              : "Your account was created, but automatic sign-in failed: " + loginResult.error.message;
            return;
          }
          authUser = loginResult.data.session && loginResult.data.session.user || loginResult.data.user;
        }
        if (!authUser) throw new Error("Supabase created the account but did not return a signed-in user.");
        try {
          persistSupabaseAccount(authUser, true);
          await J.flush();
        } catch (error) {
          console.error("Could not save the new JOVAN account profile.", error);
          message.textContent = "Your account is signed in, but JOVAN could not save its profile: " + error.message;
          return;
        }
        location.href = "dashboard.html";
      } catch (error) {
        console.error("Supabase signup failed.", error);
        message.textContent = "Could not connect to Supabase. Check the project URL, anon key, and network connection.";
      } finally {
        signupButton.disabled = false;
      }
    });
    loginButton.addEventListener("click", async function (event) {
      if (!window.JOVAN_SUPABASE_URL || !window.JOVAN_SUPABASE_ANON_KEY) return;
      event.preventDefault();
      if (!form.reportValidity()) return;
      const email = normalizeEmail(loginEmailInput.value);
      const password = loginPasswordInput.value;
      localAccountToMigrate = null;
      migrateLocalAccountButton.classList.add("hidden");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { message.textContent = "Enter a valid email address."; return; }
      if (!J.write(J.KEYS.session, null)) { message.textContent = "Could not safely clear the previous JOVAN session."; return; }
      message.textContent = "";
      loginButton.disabled = true;
      try {
        const supabase = await getSupabaseClient();
        const storedUsers = J.read(J.KEYS.users, []);
        const localUsers = Array.isArray(storedUsers) ? storedUsers : [];
        const result = await supabase.auth.signInWithPassword({ email: email, password: password });
        if (result.error) {
          console.error("Supabase login error:", result.error.message);
          if (result.error.code === "email_not_confirmed") {
            message.textContent = "Supabase is still requiring email confirmation. Turn off Confirm email in Supabase Authentication settings, then log in again.";
            return;
          }
          const localAccount = localUsers.find(function (candidate) {
            return matchesEmail(candidate, email) && candidate.password === password;
          });
          if (localAccount && result.error.code === "invalid_credentials") {
            localAccountToMigrate = localAccount;
            migrateLocalAccountButton.classList.remove("hidden");
            message.textContent = "This JOVAN profile was saved on this device and isn’t connected to an online account yet. Continue with sign-up to connect it and keep your saved details. If you’ve already created an online JOVAN account, use that account’s password.";
          } else {
            message.textContent = result.error.message;
          }
          return;
        }
        console.info("User logged in:", result.data.user);
        persistSupabaseAccount(result.data.user, true);
        await J.flush();
        location.href = returnPath() || "dashboard.html";
      } catch (error) {
        console.error("Supabase login failed.", error);
        message.textContent = error.message || "Could not log in. Check your account details and try again.";
      } finally {
        loginButton.disabled = false;
      }
    });
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!window.JOVAN_SUPABASE_URL || !window.JOVAN_SUPABASE_ANON_KEY) {
        message.textContent = "JOVAN sign-in is not available because its account service is not configured.";
        return;
      }
      if (mode === "signup") signupButton.click();
      else loginButton.click();
    });
  });
}());
