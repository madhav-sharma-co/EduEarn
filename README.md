# EduEarn

**Axion Co. presents EduEarn** — a learning and creator community built with React and Vite.

## Run locally

```bash
npm install
npm run dev
```

## Current foundation

- Responsive Home, Discover, Create, Profile and About views
- Search and category filters
- Sample learning resources
- Local save/like interactions
- Resource draft form (UI only; does not publish or upload)
- React + Vite, with Lucide icons

## Important implementation status

This is the first frontend foundation. Authentication, persistent database, real uploads/storage, moderation, creator analytics, monetization, ads/affiliate integrations and creator payouts are **not connected yet**. Do not treat the draft form or sample content as a live publishing system.

## Planned next stages

1. Connect authentication and user profiles.
2. Design database schema, resource publishing and moderation.
3. Add storage and creator dashboards.
4. Implement transparent monetization only after legal, safety, tax and payment-provider review.
5. Add tests, accessibility checks and deployment.

## Environment

Keep secrets in local environment files and never commit credentials. A future Supabase integration can use a public project URL and anon key in frontend environment variables; privileged service-role keys must remain server-side.

## License

License to be selected by the project owner before public distribution.