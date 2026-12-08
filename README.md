# EduEarn

**Axion Co. presents EduEarn** — a learning and creator community built with React, Vite and Supabase.

## Run locally

```bash
npm install
npm run dev
```

## Current foundation

- Responsive Home, Discover, Create, Profile and About views
- Search and category filters
- Supabase client configuration
- Email/password signup and sign-in UI
- Persistent Supabase auth session
- Database-backed resource draft creation for signed-in users
- Supabase database schema with profiles, categories, resources, saved resources, likes and creator subscriptions
- Row Level Security policies for user-owned records

## Configuration

The production build uses the public Supabase URL and publishable key from `.env.production`. These values are intended for browser use; the database's Row Level Security policies protect data access.

For local development, copy `.env.example` to `.env.local` and use the same public project values.

**Never put a Supabase secret/service-role key in frontend code, GitHub, or any `VITE_*` variable.**

## Current limitations

- Resource publishing currently saves a draft; it does not upload files or make a resource public.
- The current Discover feed still uses sample content.
- Saved-resource and like UI interactions are not yet connected to their database tables.
- Profile editing, creator subscription UI, moderation, creator analytics, storage uploads, monetization, ads/affiliate integrations and payouts are not implemented.
- Email confirmation behavior depends on the Supabase Auth project settings.

## Next stages

1. Connect live resource discovery, saves and likes.
2. Add profile editing and creator subscription flows.
3. Add secure storage uploads and moderation/reporting.
4. Add tests, accessibility checks and deployment.
5. Consider monetization only after legal, safety, tax and payment-provider review.

## License

License to be selected by the project owner before public distribution.
