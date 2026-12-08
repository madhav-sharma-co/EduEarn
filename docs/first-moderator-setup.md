# Provision the first EduEarn moderator

The moderator queue is hidden until at least one account is explicitly added to `public.moderators`. No user can grant this permission to themselves through the website.

## Steps

1. Sign up for EduEarn with the intended moderator account.
2. In the Supabase Dashboard for the EduEarn project, open **Authentication → Users** and copy that account's user UUID.
3. Open **SQL Editor** and run the statement below, replacing the placeholder with that UUID:

```sql
insert into public.moderators (user_id)
values ('PASTE_AUTH_USER_UUID_HERE')
on conflict (user_id) do nothing;
```

4. Sign out of EduEarn and sign back in. The **Moderation queue** section should appear under Create.
5. Test with a separate creator account: create a draft, submit it for review, then approve or reject it from the moderator account.

## Security notes

- Only the project owner should provision moderator memberships.
- Do not add moderator management controls to the public frontend.
- Do not put a Supabase service-role or secret key in the browser, GitHub, or a `VITE_*` variable.
- The moderator table has Row Level Security enabled; signed-in users can read only their own membership.
- If the moderator account is compromised, remove its membership in the SQL Editor:

```sql
delete from public.moderators
where user_id = 'THE_COMPROMISED_AUTH_USER_UUID';
```
