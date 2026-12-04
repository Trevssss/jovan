# Supabase account setup

1. Add your Supabase project URL and publishable anon key to `js/supabase-config.js`. Never put a service-role key in browser code.
2. In Supabase **Authentication → Sign In / Providers → Email**, turn **Confirm email** off. New users can then sign up and use JOVAN immediately with their email and password; login does not send an email code.
3. In Supabase **SQL Editor**, run `SUPABASE_PUBLIC_STORES.sql`, `SUPABASE_DISABLE_EMAIL_VERIFICATION.sql`, and `SUPABASE_STORE_DELETE.sql`. The verification cleanup removes only JOVAN's extra verification policies; the store-delete script allows authenticated vendors to delete only their own public store. Existing owner/customer row-level security policies remain in place. If `public.orders` exists, retain its privacy and owner/customer policies. Do not run the legacy `SUPABASE_EMAIL_VERIFICATION.sql`, which adds the old verification restrictions.
4. No Resend account, email-verification Edge Function, or confirmation-email template is needed for JOVAN sign-in. The old deployed function may remain unused.
5. In **Authentication → URL Configuration**, set **Site URL** to `https://jovanon.vercel.app` as the project's public URL.

Existing accounts can log in with their email and password after **Confirm email** is turned off. Accounts that were only saved in a browser can use **Continue with sign-up** to transfer their saved JOVAN profile and create an online account.

Vendor bank details are entered in **Dashboard → Store builder**. After placing an order, customers see the vendor's bank and account details, and can copy the exact transfer amount and account number. Customers transfer payment directly; JOVAN does not verify bank transfers, so vendors must confirm payment themselves.

After the SQL setup, public stores sync to Supabase and are loaded for everyone, including visitors who have not signed up. A vendor must be signed into the Supabase account that owns the store to publish or edit it across devices. The marketplace can still show browser-only stores on their original browser, but they are not globally shared until the vendor signs in and sync succeeds. Store edits saved locally are retried against Supabase on the next visit so an older remote copy does not overwrite a newer local edit.

Customers may add a phone number when signing up; it is saved as contact information only and cannot be used to log in. Login requires the account email and password. Customers may also provide a contact number when placing an order or bespoke inquiry. When Supabase is configured, checkout also inserts into an `orders` table using the exact columns `customer detail` (text containing the customer's name, order phone, and saved address), `delivery_address` (the confirmed delivery location), and `status` (initially `Pending`). The table must allow authenticated inserts under its RLS policies. Do not make customer/order data publicly readable. Other order details, profiles, and order-status changes are still browser-local; this limited insert does not provide full cross-device order management.

## JOVAN AI assistant and storefront builder

The site-wide assistant and AI storefront designer use the `jovan-assistant` Supabase Edge Function. From this project directory, set the provider key as a Supabase secret and deploy the function:

```powershell
supabase secrets set OPENAI_API_KEY=your-provider-key
supabase functions deploy jovan-assistant
```

The optional `OPENAI_MODEL` secret selects another compatible chat-completions model; the default is `gpt-4o-mini`. Keep provider keys in Supabase secrets only, never in `js/` or other browser files. The browser sends only the question or storefront prompt and the visitor's broad role (customer/vendor/visitor). Users should not submit passwords, payment details, or other sensitive information to the assistant. If the function is unavailable, the concierge provides built-in JOVAN guidance and the storefront builder creates a local draft instead.

Users must sign in before generating an AI storefront. Vendors can publish from **AI Studio**; its prompt and generated design are saved with the vendor's store and shown publicly. Vendors can edit the design fields directly in **Dashboard → Store builder** or reopen AI Studio to revise the prompt and regenerate. Publishing to other devices still requires the vendor's authenticated Supabase account and the public-store setup above. The assistant sends a page-area key (not page contents or account data) along with each question so it can give guidance for the current page.
