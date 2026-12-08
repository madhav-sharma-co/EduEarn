# EduEarn

**Axion Co. presents EduEarn** — a learning and creator community built with React, Vite and Supabase.

## Run locally

```bash
npm install
npm run dev
```

## Current foundation

- Responsive Home, Discover, Create, Profile and About views
- Supabase email/password authentication and persistent sessions
- Database-backed creator dashboard to list, create, edit and delete private drafts
- Private creator file uploads for PDF, PNG and JPEG resources (10 MB maximum)
- Private Storage bucket access controlled by ownership, moderation state and publication status
- Published file resources use short-lived signed download links; creator and moderator access is restricted by Storage policies
- Category selection on resource drafts; edits and deletes are scoped to the signed-in owner
- Submit private drafts for moderation review; creator permissions cannot directly publish or delete reviewed resources
- Moderator-only review queue with approve/publish and reject actions, enforced by separate moderator membership and database policies
- Editable public creator profiles with unique usernames, bios, avatar links and learner/creator account types
- Public creator profile pages linked from resource cards, with published resources and subscribe/unsubscribe controls
- Subscriptions are restricted by database policy to other accounts marked as creators
- Creator analytics for published resources, received likes and subscribers
- Discover and Home load only published resources from Supabase
- Resource cards show creator, category, type, link and community like count
- Signed-in users can save/unsave resources and like/unlike published resources
- Profile shows the signed-in user's saved resources
- Row Level Security protects user-owned saves, likes and drafts

## Configuration

The production build reads the public Supabase URL and publishable key from `.env.production`. These values are intended for browser use and are protected by database Row Level Security.

For local development, copy `.env.example` to `.env.local` and configure the same public project values.

**Never put a Supabase secret/service-role key in frontend code, GitHub, or any `VITE_*` variable.**

## Current limitations

- Moderation submission and moderator-only approve/reject controls are implemented. The first moderator must still be provisioned manually by the project owner in Supabase after the account signs up.
- The private Storage bucket still needs to be created in the Supabase Dashboard as `eduearn-private` (private, 10 MB limit, MIME types `application/pdf`, `image/png`, `image/jpeg`) before uploads can work.
- Malware scanning/content inspection, notifications, user reporting, monetization, ads/affiliate integrations and payouts are not implemented.
- The Discover page remains empty until resources are submitted and approved by a moderator.
- Email confirmation behavior depends on Supabase Auth settings.

## Next stages

1. Follow [the first moderator setup guide](docs/first-moderator-setup.md), then test the review queue with separate creator and moderator accounts.
2. Add profile editing and creator subscription flows.
4. Complete the private Storage bucket setup and test uploads with creator and moderator accounts.
5. Add malware scanning, reporting tools and broader tests.
6. Add accessibility checks and deployment.
7. Consider monetization only after legal, safety, tax and payment-provider review.

## License

License to be selected by the project owner before public distribution.
