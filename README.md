# Top Star Hair and Beauty Salon

Next.js App Router site with a salon catalogue, guest booking, customer accounts, a Stripe-based shop and a role-protected dashboard.

## 1. Start locally

1. Install Node.js 22.20 or newer and npm. Run `npm install` and retain the generated lockfile in version control. The project pins Next.js 16.5.1.
2. Copy `.env.example` to `.env`. Keep secrets out of version control. With no database URL, the public catalogue uses sample content and online booking, accounts and checkout require a live database.
3. For real workflows, provision PostgreSQL on Neon, Supabase or locally. Use a pooled runtime URL as `DATABASE_URL` and a direct PostgreSQL URL as `DIRECT_URL`. Enable TLS on hosted databases. The migration requires permission to enable the PostgreSQL `btree_gist` extension.
4. Run `npx prisma migrate deploy`, then `npx prisma generate`. Set `SEED_ADMIN_EMAIL` and a unique password of at least 16 characters in `SEED_ADMIN_PASSWORD` and run `npm run db:seed`. Seed sample content only in a disposable or staging database with `SEED_SAMPLE_DATA=true`. Remove the initial password from configuration after provisioning.
5. Set `AUTH_SECRET` to at least 32 random bytes and `AUTH_TRUST_HOST=true` on trusted hosts. Set `NEXT_PUBLIC_SITE_URL` to the origin you actually open. Start with `npm run dev`. Use `/sign-in?next=/admin` for the dashboard.
6. Run `npm test`, `npm run typecheck` and `npm run build`. Install Chromium using `npx playwright install chromium`, then run `npm run test:e2e`. Use E2E_BOOKING=1 against a fresh staging database with deposits disabled and E2E_STRIPE_TEST=1 against a seeded shop with Stripe test keys. The Checkout test verifies the redirect. Use Stripe test mode and replay events to exercise payment completion and inventory updates.

## 2. Booking, email and payments

- Configure the salon timezone as an IANA timezone, e.g. `Europe/London`. Confirm actual currency and local cancellation hours. Set `BOOKING_DEPOSIT_PENCE=0` for pay-at-salon bookings, or specify the fixed deposit in minor units. Shop delivery is a fixed fee set through `SHIPPING_PENCE`. Shipping checkout currently accepts a simple domestic address.
- Add real staff, their split working hours and exceptions, and associate each published service with eligible staff. Dashboard editing currently uses validated JSON record fields. Settings keys include business, bookingPolicy, emailTemplates, seoDefaults, headline, intro, banner, rating and hoursSpecification. Booking email templates accept {when} and {reference}. Day and week views group appointments made within the selected period.
- Stripe Dashboard  Developers  Webhooks. Add the deployed `/api/stripe/webhook` endpoint and subscribe to `checkout.session.completed`, `checkout.session.expired` and `checkout.session.async_payment_succeeded`. Copy the signing secret to `STRIPE_WEBHOOK_SECRET`; use the corresponding Stripe secret key. For local testing, forward these events with Stripe CLI. Check both amounts and event receipts in Stripe before going live.
- The shop reserves inventory before redirect and releases it on session expiry. The cron worker also checks Stripe for stale sessions and reconciles missed events or failed session creation after an hour. Monitor pending orders and holds alongside Stripe. A dashboard refund entry is a manual record. Issue and verify the refund in Stripe before updating the order.
- Verify your sending subdomain in Resend. Add the provider's DNS records, then set `RESEND_API_KEY` and an aligned `EMAIL_FROM`. Schedule the authenticated email worker every five minutes. Vercel project cron configuration needs a plan that supports this frequency. An external scheduler can also send `GET /api/cron/email` with `Authorization: Bearer <CRON_SECRET>`. Use a separate long random secret and monitor delivery failures and unsent jobs.
- Test account activation, including claiming existing guest bookings from the verified email address. Record booking reminders are queued for 24 hours before the visit and sent on the next cron run.
- The customer API uses session authentication for account changes and server-side validation. A future CRM client can use a separate scoped authentication layer. The CRM captures contact and newsletter leads. Visitors can explicitly request help completing a booking, which creates a lead and queues an email for the salon. Automated abandoned-booking campaigns and campaign dispatch remain future integrations.

## 3. Vercel, domain and search

1. Import the repository into a Vercel project. Add separate Production and Preview settings. Give them separate credentials and databases. Keep `SITE_INDEXING=false` in previews. Run migrations against the target database before releasing the application.
2. Register your chosen domain with a registrar, and note which provider manages authoritative DNS. Add the apex domain and the www domain in Vercel  Project Settings  Domains. Add the exact A/CNAME values Vercel shows at your DNS host. Preserve email records. Configure one domain as canonical and redirect the other. Wait for Vercel to verify DNS and issue TLS, then set the canonical HTTPS origin in `NEXT_PUBLIC_SITE_URL` and redeploy. [Vercel domain guide](https://vercel.com/docs/domains/set-up-custom-domain)
3. Open Google Workspace or Zoho Mail, add the domain and publish the TXT ownership record shown in its setup wizard. Create the salon mailbox. Publish the provider's MX records and its SPF instructions. Combine authorised senders into one SPF record per hostname. Generate a DKIM key in the provider's admin console, publish its TXT/CNAME record and activate signing. Publish a DMARC TXT record at `_dmarc` using a reporting mailbox, monitor alignment and roll out enforcement after legitimate senders pass. Use the provider's regional DNS values. [Workspace admin help](https://support.google.com/a/) � [Zoho Mail admin documentation](https://www.zoho.com/mail/help/adminconsole/)
4. Verify a domain property in Search Console by publishing the supplied TXT record, or use an appropriate URL-prefix verification tag via `GOOGLE_SITE_VERIFICATION`. Once content is verified and `SITE_INDEXING=true`, submit the canonical `https://your-domain/sitemap.xml` in Search Console. Inspect the homepage and representative service, product and journal URLs. [Search Console sitemap guide](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)
5. Set `NEXT_PUBLIC_GA_ID` and `NEXT_PUBLIC_META_PIXEL_ID` only if you want those services. Test first load, approval and withdrawal in a clean browser profile.

## Owner configuration

- [ ] Provide legal business name and contact details, verified opening hours, postcode and location, WhatsApp, socials, Google Business Profile links and map.
- [ ] Approve the cream, blush and green palette, typography and copy. Replace illustrative stock imagery with licensed salon, service and product photography before publishing. Use `public/salon-images` or a controlled HTTPS image CDN listed in `SALON_IMAGE_HOST`.
- [ ] Provide approved client testimonials and source rating/count. Only publish real reviews used with permission. Confirm opening hours structured data, map and canonical address.
- [ ] Supply final service durations, rates, booking staff, working hours, exceptions and deposit/cancellation settings.
- [ ] Enter the product range, variant SKUs, images, pricing, stock, delivery destinations and collection process.
- [ ] Approve actual privacy, retention, terms, safety/patch-test, returns, consumer rights and cancellation wording.
- [ ] Configure database, Auth.js, initial administrator, roles, Stripe, Resend, scheduler, domain, email DNS and optional analytics.

## Launch checks

- [ ] Run the production build, unit tests and Playwright against the seeded staging deployment.
- [ ] Confirm two simultaneous attempts for the same stylist and time yield one appointment, including across local daylight-saving changes. Test staff working breaks, holidays, account cancellation and rescheduling.
- [ ] Complete a Stripe test purchase, verify signed event and replay, inventory update, webhook expiration, confirmation email and manual refund reconciliation.
- [ ] Verify administrator, stylist and customer access separately, guest checkout, account verification, email reminders, marketing preferences and CSV exports.
- [ ] Review keyboard navigation, mobile screen layouts, screen reader announcements and colour contrast. Measure deployed pages with Lighthouse and field tooling. Targets are Lighthouse 90+, LCP under 2.5 seconds, CLS under 0.1 and INP under 200 ms.
- [ ] Verify backups and restoration, configure uptime and error alerts, and exercise stock and email recovery procedures.
- [ ] Switch to live Stripe credentials, verify production TLS and DNS, switch indexing on, verify structured data and submit the canonical sitemap.

## Implementation notes

Service and product prices use integer minor units. Booking times are stored as PostgreSQL timestamp-with-time-zone values, schedules are interpreted in the configured salon timezone, and PostgreSQL rejects overlapping active appointments. Variant reservations and payment state transitions are transactional. Storefront catalogue preview uses editorial stock photos for visual context. No testimonials or review ratings are seeded.


