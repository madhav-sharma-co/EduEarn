# EduEarn

**Axion Co. presents EduEarn** — a learning and creator community built with React, Vite and Supabase.

Production: https://eduearn-app.vercel.app

## Run locally

```bash
npm install
npm run dev
```

The production build is generated with:

```bash
npm run build
npm run preview
```

## Implemented product features

- Shared Home, Discover, public creator profiles, About and responsive navigation.
- Supabase email/password authentication, persistent sessions, username-or-email login, password reset and account deletion flows.
- Learner and Creator account types, unique usernames, editable profiles and optional public contact email.
- Creator Studio with private drafts, resource submission for moderation, published-resource editing and deletion.
- PDF, PNG and JPEG uploads (10 MB maximum) for eligible creators; external resource links are available as an alternative.
- Private Supabase Storage bucket with ownership, moderation and paid-content access policies.
- Moderator review queue with approve/reject actions.
- Published resource discovery, categories, likes, saves and creator subscriptions.
- Learner workspace with saved, liked, recent, in-progress and manually completed resources.
- In-app notifications for moderation activity and new creator subscribers.
- Creator earnings and paid-resource database foundations. These are not a live payment or payout system.

## Infrastructure currently configured

- Supabase project for authentication, Postgres, Row Level Security and private Storage.
- Private bucket: `eduearn-private`, 10 MB maximum, PDF/PNG/JPEG MIME types.
- Public-facing tables have Row Level Security enabled. The account-consent table is intentionally private; signup consent is recorded by a database trigger.
- Supabase Edge Functions currently include username login, password-reset request, account deletion and purchase-intent creation.
- Vercel production deployment is connected to the GitHub `main` branch.

## Environment variables

For local development, copy `.env.example` to `.env.local` and provide the public Supabase project URL and publishable key.

```bash
cp .env.example .env.local
npm install
npm run dev
```

Only the Supabase URL and publishable/anon key belong in browser-exposed `VITE_*` variables. **Never put a Supabase secret or service-role key in frontend code, GitHub, or any `VITE_*` variable.**

Production environment values are managed in Vercel; do not commit a production environment file.

## Production readiness: remaining work

These items are intentionally not represented as completed:

1. **Real-device QA:** test current layouts and key journeys on physical phones and tablets, including narrow screens, keyboard behavior and file selection.
2. **End-to-end account testing:** verify signup confirmation, username/email login, password reset and account deletion with controlled test accounts. Email delivery and redirect behavior depend on the live Supabase Auth configuration.
3. **Moderation operations:** the official Axion admin already has a moderator membership. Still test the review journey with separate creator and moderator accounts before a wider launch.
4. **Content safety:** add malware scanning, user reporting and a documented response process before accepting broad public uploads.
5. **Accessibility:** run keyboard-only, screen-reader, contrast and reduced-motion checks.
6. **Legal review:** the on-site Terms and Privacy text is a plain-language draft, not legal advice or a reviewed legal agreement. Obtain appropriate parent/guardian and qualified legal review before relying on it commercially or enabling monetisation.
7. **Monetisation:** no live checkout, payment-provider onboarding, creator payouts, ad serving or affiliate programme is enabled. Payment, tax, age and guardian requirements must be resolved before launch.
8. **Security follow-up:** Supabase currently reports leaked-password protection as disabled and identifies a few missing foreign-key indexes. Review these advisories before a wider public launch.
9. **Automated testing and monitoring:** add repeatable unit/end-to-end tests and production error monitoring; the repository currently has no configured test script.

## Important product behavior

- Creator file uploads unlock at the configured creator tier; eligible creators can use hosted uploads, while others can submit external links.
- Resources submitted by creators go through moderation before publication.
- Learner completion is currently a manual status action; automatic video watch-time or course progress tracking is not implemented.
- Notifications are stored in the database and refreshed by the app; they are not currently a realtime push system.
- Paid-resource pricing and purchase records are groundwork only. A purchase intent is not proof of payment, and no live checkout or payout should be promised.

## License

A license has not yet been selected. Do not assume the source is licensed for redistribution.
