-- Consolidate intentionally overlapping read/write permissions into one policy per role/action.
-- The OR predicates preserve the prior access model while reducing repeated policy evaluation.

drop policy if exists "Creators read own resource prices" on public.resource_prices;
drop policy if exists "Public can read active prices for published resources" on public.resource_prices;
create policy "Public and creators read permitted resource prices"
on public.resource_prices for select to anon, authenticated
using (
  (status = 'active' and exists (
    select 1 from public.resources r
    where r.id = resource_prices.resource_id and r.status = 'published'
  ))
  or (creator_id = (select auth.uid()))
);

drop policy if exists "Buyers read own purchases" on public.resource_purchases;
drop policy if exists "Creators read their sales" on public.resource_purchases;
create policy "Buyers and creators read related purchases"
on public.resource_purchases for select to authenticated
using (
  buyer_id = (select auth.uid())
  or creator_id = (select auth.uid())
);

drop policy if exists "Axion admin manages own resources" on public.resources;
drop policy if exists "Creators insert own drafts" on public.resources;
create policy "Creators and Axion admin insert permitted resources"
on public.resources for insert to authenticated
with check (
  creator_id = (select auth.uid())
  and (
    status = 'draft'
    or (
      (select auth.uid()) = 'ea8e77b4-c56f-4432-9c7b-8351e0ddf8d4'::uuid
      and status = 'published'
    )
  )
);

drop policy if exists "Authenticated users read permitted resources" on public.resources;
create policy "Authenticated users read permitted resources"
on public.resources for select to authenticated
using (
  status = 'published'
  or (select auth.uid()) = creator_id
  or (
    status = 'pending_review'
    and exists (select 1 from public.moderators m where m.user_id = (select auth.uid()))
  )
  or (
    (select auth.uid()) = 'ea8e77b4-c56f-4432-9c7b-8351e0ddf8d4'::uuid
    and creator_id = (select auth.uid())
  )
);

drop policy if exists "Creators and moderators update permitted resource states" on public.resources;
create policy "Creators moderators and Axion admin update permitted resources"
on public.resources for update to authenticated
using (
  (
    (select auth.uid()) = creator_id
    and status = any (array['draft','rejected','published','pending_review'])
  )
  or (
    status = 'pending_review'
    and exists (select 1 from public.moderators m where m.user_id = (select auth.uid()))
  )
  or (
    (select auth.uid()) = 'ea8e77b4-c56f-4432-9c7b-8351e0ddf8d4'::uuid
    and creator_id = (select auth.uid())
  )
)
with check (
  (
    (select auth.uid()) = creator_id
    and status = any (array['draft','pending_review'])
  )
  or (
    status = any (array['published','rejected'])
    and exists (select 1 from public.moderators m where m.user_id = (select auth.uid()))
  )
  or (
    (select auth.uid()) = 'ea8e77b4-c56f-4432-9c7b-8351e0ddf8d4'::uuid
    and creator_id = (select auth.uid())
    and status = any (array['draft','published'])
  )
);

drop policy if exists "Creators delete own resources without purchases" on public.resources;
create policy "Creators and Axion admin delete permitted resources"
on public.resources for delete to authenticated
using (
  (
    (select auth.uid()) = creator_id
    and status = any (array['draft','rejected','published'])
    and not exists (select 1 from public.resource_purchases p where p.resource_id = resources.id)
  )
  or (
    (select auth.uid()) = 'ea8e77b4-c56f-4432-9c7b-8351e0ddf8d4'::uuid
    and creator_id = (select auth.uid())
  )
);
