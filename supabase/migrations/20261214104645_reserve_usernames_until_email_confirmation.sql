create table if not exists public.signup_username_reservations (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null, created_at timestamptz not null default now()
);
create unique index if not exists signup_username_reservations_username_lower_uidx
on public.signup_username_reservations (lower(username));
alter table public.signup_username_reservations enable row level security;
revoke all on table public.signup_username_reservations from anon, authenticated;
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $function$
declare requested_type text; requested_username text;
begin
  if tg_op = 'INSERT' then
    if coalesce(new.raw_user_meta_data ->> 'terms_accepted', 'false') <> 'true'
       or coalesce(new.raw_user_meta_data ->> 'terms_version', '') = ''
       or coalesce(new.raw_user_meta_data ->> 'privacy_version', '') = '' then
      raise exception 'Terms and privacy agreement is required';
    end if;
    requested_type := coalesce(new.raw_user_meta_data ->> 'account_type', 'learner');
    if requested_type not in ('learner', 'creator') then raise exception 'Invalid account type'; end if;
    requested_username := lower(coalesce(new.raw_user_meta_data ->> 'username', ''));
    if requested_username !~ '^[a-z0-9_]{3,24}$' then raise exception 'A valid username is required'; end if;
    if exists (select 1 from public.profiles p where lower(p.username) = requested_username) then
      raise exception 'Username is already taken';
    end if;
    insert into public.signup_username_reservations (user_id, username) values (new.id, requested_username);
  end if;
  if new.email_confirmed_at is null then return new; end if;
  if tg_op = 'UPDATE' and old.email_confirmed_at is not null then return new; end if;
  requested_type := coalesce(new.raw_user_meta_data ->> 'account_type', 'learner');
  requested_username := lower(coalesce(new.raw_user_meta_data ->> 'username', ''));
  insert into public.profiles (id, display_name, username, account_type)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', ''), requested_username, requested_type);
  insert into public.account_consents (user_id, terms_version, privacy_version)
  values (new.id, new.raw_user_meta_data ->> 'terms_version', new.raw_user_meta_data ->> 'privacy_version');
  delete from public.signup_username_reservations where user_id = new.id;
  return new;
end;
$function$;
