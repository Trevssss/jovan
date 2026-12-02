# Supabase account setup

1. Add your Supabase project URL and publishable anon key to `js/supabase-config.js`. Never put a service-role key in browser code.
2. In Supabase **SQL Editor**, run `SUPABASE_PUBLIC_STORES.sql`. Before running `SUPABASE_EMAIL_VERIFICATION.sql`, enable RLS on `public.orders` (if that table exists) and retain appropriate owner/customer policies; the script adds its verification restriction only when RLS is already enabled.
3. In Supabase, enable **Authentication → Providers → Email** and email confirmations. For reliable delivery, configure custom SMTP in Supabase Auth.
4. Create a Resend account, verify a sender domain, and deploy `supabase/functions/login-email-verification/index.ts` with Supabase CLI: `supabase functions deploy login-email-verification`. Keep JWT verification enabled.
5. In **Supabase → Edge Functions → Secrets**, set `RESEND_API_KEY`, `JOVAN_EMAIL_FROM` (for example `JOVAN <security@your-verified-domain>`), and a random `JOVAN_EMAIL_CHALLENGE_SECRET`. Never put these secrets in browser code. Supabase supplies its URL and service-role environment variables to the function.
6. For local testing, keep the web server running at `http://127.0.0.1:8000` and add `http://127.0.0.1:8000/auth.html` to **Authentication → URL Configuration → Redirect URLs**. A `127.0.0.1` link only opens on the same computer while its local server is running. Before publishing, set `window.JOVAN_SITE_URL` in `js/supabase-config.js` to your public website origin (for example `https://your-domain.com`) and add `https://your-domain.com/auth.html` to the redirect allow list. New confirmation emails will then return to your deployed site.
7. In **Authentication → Email Templates → Confirm signup**, use a subject such as **Thank you for choosing JOVAN — confirm your account** and include this message before the confirmation link:

   > Thank you for choosing JOVAN. This is your confirmation email. Confirm your email address using the link below to activate your account.

Signup sends Supabase's confirmation link. Every password login then sends a six-digit email code; successful verification also sends a sign-in alert. The login verification and alert emails use the deployed Edge Function and Resend. If signup confirmation is disabled, JOVAN will refuse to create a signed-in session.

Accounts created before Supabase was configured exist only in that browser and cannot pass Supabase password or email verification. If the entered password matches a saved browser profile, the login page offers **Continue with sign-up** to prefill the account details and connect its saved JOVAN data to a new Supabase account. Confirm the signup email, then log in with the new Supabase credentials. If a Supabase account already exists for that email, use its Supabase password instead.

Supabase's built-in MFA factors are authenticator apps and phone codes, not email. JOVAN's email second step therefore uses the server-side Edge Function. It stores only hashed, expiring codes and rate-limits requests. `SUPABASE_EMAIL_VERIFICATION.sql` also restricts JOVAN store edits, payment-detail access, and (when RLS is already enabled) order-table access to verified sessions. Keep RLS enabled on private tables and maintain their owner/customer policies.

Vendor bank details are entered in **Dashboard → Store builder**. Customers see the vendor's details at checkout and transfer payment directly. JOVAN does not verify bank transfers; vendors must confirm payment themselves.

After the SQL setup, public stores sync to Supabase and are loaded for everyone, including visitors who have not signed up. A vendor must be signed into the Supabase account that owns the store to publish or edit it across devices. The marketplace can still show browser-only stores on their original browser, but they are not globally shared until the vendor signs in and sync succeeds.

When Supabase is configured, checkout also inserts into an `orders` table using the exact columns `customer detail` (text containing the customer's name, phone, and saved address), `delivery_address` (the confirmed delivery location), and `status` (initially `Pending`). The table must allow authenticated inserts under its RLS policies. Do not make customer/order data publicly readable. Other order details, profiles, and order-status changes are still browser-local; this limited insert does not provide full cross-device order management.
