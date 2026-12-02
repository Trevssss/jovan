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
    const loginVerificationFields = document.getElementById("login-verification-fields");
    const loginCodeInput = document.getElementById("login-code");
    const signupButton = document.getElementById("signup-button");
    const loginButton = document.getElementById("login-button");
    const verifyLoginButton = document.getElementById("verify-login-button");
    const resendLoginCodeButton = document.getElementById("resend-login-code");
    const migrateLocalAccountButton = document.getElementById("migrate-local-account");
    const message = document.getElementById("auth-message");
    const params = new URLSearchParams(location.search);
    let mode = "signup";
    let verificationPending = false;
    let localAccountToMigrate = null;
    function getSupabaseClient() {
      return J.getSupabaseClient();
    }
    async function requestLoginVerification(supabase, action, code) {
      const sessionResult = await supabase.auth.getSession();
      if (sessionResult.error) throw sessionResult.error;
      const session = sessionResult.data.session;
      if (!session) throw new Error("Your login session expired. Enter your password again.");
      const response = await fetch(window.JOVAN_SUPABASE_URL + "/functions/v1/login-email-verification", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "apikey": window.JOVAN_SUPABASE_ANON_KEY,
          "Authorization": "Bearer " + session.access_token
        },
        body: JSON.stringify({ action: action, code: code || "" })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Email verification could not be completed.");
      return result;
    }
    function clearLoginVerification() {
      loginVerificationFields.classList.add("hidden");
      verifyLoginButton.classList.add("hidden");
      resendLoginCodeButton.classList.add("hidden");
      loginButton.classList.toggle("hidden", mode !== "login");
      loginEmailInput.disabled = false;
      loginPasswordInput.disabled = false;
      loginCodeInput.value = "";
      loginCodeInput.required = false;
      verificationPending = false;
    }
    function setMode(next) {
      if (next !== "login") {
        localAccountToMigrate = null;
        migrateLocalAccountButton.classList.add("hidden");
      }
      if (verificationPending) {
        getSupabaseClient().then(function (supabase) {
          if (!supabase) return;
          return supabase.auth.signOut({ scope: "local" }).then(function (result) {
            if (result.error) console.error("Could not clear the unverified login session:", result.error.message);
          });
        }).catch(function (error) { console.error("Could not clear the unverified login session:", error); });
      }
      mode = next; signup.classList.toggle("hidden", mode !== "signup"); login.classList.toggle("hidden", mode !== "login");
      signupButton.classList.toggle("hidden", mode !== "signup"); loginButton.classList.toggle("hidden", mode !== "login");
      clearLoginVerification();
      emailInput.required = mode === "signup";
      passwordInput.required = mode === "signup";
      signup.querySelectorAll("input, select, textarea").forEach(function (field) { field.required = mode === "signup" && ["name", "email", "phone", "password"].indexOf(field.name) >= 0; });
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
      emailInput.value = account.email || (loginEmailInput.value.indexOf("@") >= 0 ? loginEmailInput.value.trim() : "");
      form.elements.phone.value = account.phone || (loginEmailInput.value.indexOf("@") < 0 ? loginEmailInput.value.trim() : "");
      passwordInput.value = loginPasswordInput.value;
      form.elements.businessName.value = account.businessName || savedStore && savedStore.name || "";
      form.elements.category.value = account.category || savedStore && savedStore.category || "";
      form.elements.delivery.value = account.delivery || "";
      updateRoleFields();
      message.textContent = "Review these details and create your JOVAN account. Confirm your email to securely connect this profile and its saved data.";
    }
    function updateRoleFields() {
      const selected = form.querySelector('input[name="role"]:checked');
      document.querySelector(".vendor-fields").classList.toggle("hidden", !selected || selected.value !== "vendor");
      document.querySelector(".customer-fields").classList.toggle("hidden", !selected || selected.value !== "customer");
      form.querySelector('[name="businessName"]').required = mode === "signup" && !!selected && selected.value === "vendor";
      form.querySelector('[name="category"]').required = mode === "signup" && !!selected && selected.value === "vendor";
      form.querySelector('[name="delivery"]').required = mode === "signup" && !!selected && selected.value === "customer";
    }
    function normalizePhone(value) {
      const digits = String(value || "").replace(/\D/g, "");
      return digits.indexOf("234") === 0 ? "0" + digits.slice(3) : digits;
    }
    function supabasePhone(value) {
      const input = String(value || "").trim();
      const digits = input.replace(/\D/g, "");
      if (!digits) return "";
      if (input.charAt(0) === "+") return "+" + digits;
      if (digits.indexOf("234") === 0) return "+" + digits;
      if (digits.charAt(0) === "0") return "+234" + digits.slice(1);
      return "+" + digits;
    }
    function normalizeEmail(value) { return String(value || "").trim().toLowerCase(); }
    function matchesIdentifier(user, identifier) {
      if (identifier.indexOf("@") >= 0) return normalizeEmail(user.email) === normalizeEmail(identifier);
      const phone = normalizePhone(identifier);
      return !!phone && normalizePhone(user.phone) === phone;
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
        phone: String(metadata.phone || existing && existing.phone || ""),
        role: role,
        delivery: String(metadata.delivery || existing && existing.delivery || ""),
        followed: existing && Array.isArray(existing.followed) ? existing.followed : [],
        createdAt: existing && existing.createdAt || authUser.created_at || new Date().toISOString(),
        authProvider: "supabase"
      });
      delete profile.password;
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
        return target.origin === location.origin && ["store.html", "marketplace.html"].indexOf(page) >= 0 ? page + target.search : "";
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
        const redirectOrigin = window.JOVAN_SITE_URL ? new URL(window.JOVAN_SITE_URL).origin : location.origin;
        const result = await supabase.auth.signUp({
          email: email,
          password: password,
          options: {
            emailRedirectTo: new URL("/auth.html?mode=login", redirectOrigin).href,
            data: {
              full_name: String(form.elements.name.value).trim(),
              phone: String(form.elements.phone.value).trim(),
              role: String(form.querySelector('input[name="role"]:checked').value),
              business_name: String(form.elements.businessName.value || "").trim(),
              category: String(form.elements.category.value || ""),
              delivery: String(form.elements.delivery.value || "").trim()
            }
          }
        });
        if (result.error) {
          console.error("Supabase signup error:", result.error.message);
          message.textContent = result.error.message;
          return;
        }
        if (result.data.user && Array.isArray(result.data.user.identities) && result.data.user.identities.length === 0) {
          message.textContent = "An account with that email already exists. Log in with it instead.";
          return;
        }
        console.info("User signed up:", result.data.user);
        if (result.data.session) {
          const signOutResult = await supabase.auth.signOut({ scope: "local" });
          if (signOutResult.error) console.error("Could not clear the unconfirmed signup session:", signOutResult.error.message);
          message.textContent = "Supabase did not require email confirmation for signup. Enable email confirmations in Supabase Auth, then try again.";
          return;
        }
        if (result.data.user) {
          try {
            persistSupabaseAccount(result.data.user, false);
            await J.flush();
          } catch (error) {
            console.error("Could not save the JOVAN account profile.", error);
            message.textContent = "Your Supabase account was created, but JOVAN could not save its profile in this browser.";
            return;
          }
        }
        message.textContent = "Thank you for choosing JOVAN. Check your email for the confirmation link to activate your account.";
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
      const identifier = loginEmailInput.value.trim();
      const password = loginPasswordInput.value;
      localAccountToMigrate = null;
      migrateLocalAccountButton.classList.add("hidden");
      const isEmail = identifier.indexOf("@") >= 0;
      const email = normalizeEmail(identifier);
      const phone = supabasePhone(identifier);
      if (isEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { message.textContent = "Enter a valid email address."; return; }
      if (!isEmail && !/^\+[1-9]\d{6,14}$/.test(phone)) { message.textContent = "Enter a valid phone number, including its country code."; return; }
      if (!J.write(J.KEYS.session, null)) { message.textContent = "Could not safely start the email verification step."; return; }
      message.textContent = "";
      loginButton.disabled = true;
      try {
        const supabase = await getSupabaseClient();
        const credentials = isEmail ? { email: email, password: password } : { phone: phone, password: password };
        const result = await supabase.auth.signInWithPassword(credentials);
        if (result.error) {
          console.error("Supabase login error:", result.error.message);
          const storedUsers = J.read(J.KEYS.users, []);
          const localUsers = Array.isArray(storedUsers) ? storedUsers : [];
          const localAccount = localUsers.find(function (candidate) {
            return matchesIdentifier(candidate, identifier) && candidate.password === password;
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
        try {
          await requestLoginVerification(supabase, "send");
          verificationPending = true;
          loginEmailInput.disabled = true;
          loginPasswordInput.disabled = true;
          loginCodeInput.required = true;
          loginVerificationFields.classList.remove("hidden");
          loginButton.classList.add("hidden");
          verifyLoginButton.classList.remove("hidden");
          resendLoginCodeButton.classList.remove("hidden");
          message.textContent = "Password accepted. Enter the six-digit code sent to your email to finish signing in.";
        } catch (error) {
          const signOutResult = await supabase.auth.signOut({ scope: "local" });
          if (signOutResult.error) console.error("Could not clear the unverified login session:", signOutResult.error.message);
          throw error;
        }
      } catch (error) {
        console.error("Supabase login failed.", error);
        message.textContent = error.message || "Could not start email verification. Check the Supabase function and email setup.";
      } finally {
        loginButton.disabled = false;
      }
    });
    verifyLoginButton.addEventListener("click", async function () {
      const code = loginCodeInput.value.trim();
      if (!/^\d{6}$/.test(code)) {
        message.textContent = "Enter the six-digit verification code from your email.";
        return;
      }
      verifyLoginButton.disabled = true;
      try {
        const supabase = await getSupabaseClient();
        const verification = await requestLoginVerification(supabase, "verify", code);
        const userResult = await supabase.auth.getUser();
        if (userResult.error || !userResult.data.user) throw userResult.error || new Error("Could not confirm your Supabase account.");
        persistSupabaseAccount(userResult.data.user, true);
        await J.flush();
        if (verification.loginAlertSent === false) {
          message.textContent = "Email verified, but JOVAN could not send the sign-in alert. Check your email provider setup.";
          window.setTimeout(function () { location.href = returnPath() || "dashboard.html"; }, 1400);
          return;
        }
        location.href = returnPath() || "dashboard.html";
      } catch (error) {
        console.error("Could not verify the login email code:", error);
        message.textContent = error.message || "Could not verify that code. Try again or request a new one.";
      } finally {
        verifyLoginButton.disabled = false;
      }
    });
    resendLoginCodeButton.addEventListener("click", async function () {
      resendLoginCodeButton.disabled = true;
      try {
        const supabase = await getSupabaseClient();
        await requestLoginVerification(supabase, "send");
        message.textContent = "A new verification code has been sent to your email.";
      } catch (error) {
        console.error("Could not resend the login verification code:", error);
        message.textContent = error.message || "Could not resend the code. Try again shortly.";
      } finally {
        resendLoginCodeButton.disabled = false;
      }
    });
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!window.JOVAN_SUPABASE_URL || !window.JOVAN_SUPABASE_ANON_KEY) {
        message.textContent = "Supabase must be configured to require signup and sign-in email verification.";
        return;
      }
      if (mode === "signup") signupButton.click();
      else if (!verificationPending) loginButton.click();
    });
  });
}());
