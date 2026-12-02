# Supabase account setup

1. Add your Supabase project URL and publishable anon key to `js/supabase-config.js`. Never put a service-role key in browser code.
2. In Supabase **Authentication → Sign In / Providers → Email**, turn **Confirm email** off. New users can then sign up and use JOVAN immediately with their email and password; login does not send an email code.
3. In Supabase **SQL Editor**, run `SUPABASE_PUBLIC_STORES.sql`, then run `SUPABASE_DISABLE_EMAIL_VERIFICATION.sql`. The second script removes only JOVAN's extra verification policies; it leaves the existing owner/customer row-level security policies in place. If `public.orders` exists, retain its privacy and owner/customer policies. Do not run the legacy `SUPABASE_EMAIL_VERIFICATION.sql`, which adds the old verification restrictions.
4. No Resend account, email-verification Edge Function, or confirmation-email template is needed for JOVAN sign-in. The old deployed function may remain unused.
5. In **Authentication → URL Configuration**, set **Site URL** to `https://jovanon.vercel.app` as the project's public URL.

Existing accounts can log in with their email and password after **Confirm email** is turned off. Accounts that were only saved in a browser can use **Continue with sign-up** to transfer their saved JOVAN profile and create an online account.

Vendor bank details are entered in **Dashboard → Store builder**. Customers see the vendor's details at checkout and transfer payment directly. JOVAN does not verify bank transfers; vendors must confirm payment themselves.

After the SQL setup, public stores sync to Supabase and are loaded for everyone, including visitors who have not signed up. A vendor must be signed into the Supabase account that owns the store to publish or edit it across devices. The marketplace can still show browser-only stores on their original browser, but they are not globally shared until the vendor signs in and sync succeeds.

When Supabase is configured, checkout also inserts into an `orders` table using the exact columns `customer detail` (text containing the customer's name, phone, and saved address), `delivery_address` (the confirmed delivery location), and `status` (initially `Pending`). The table must allow authenticated inserts under its RLS policies. Do not make customer/order data publicly readable. Other order details, profiles, and order-status changes are still browser-local; this limited insert does not provide full cross-device order management.
