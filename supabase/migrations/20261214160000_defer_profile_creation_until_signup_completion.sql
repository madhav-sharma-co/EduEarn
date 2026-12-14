-- Defer EduEarn profile creation until the verified user submits the
-- completed registration form. Supabase Auth may still hold a pending
-- email identity while the confirmation link is outstanding.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  requested_type text;
  requested_username text;
  requested_name text;
  requested_terms text;
  requested_privacy text;
begin
  if new.email_confirmed_at is null then
    return new;
  end if;

  if exists (select 1 from public.profiles p where p.id = new.id) then
    return new;
  end if;

  if coalesce(new.raw_user_meta_data ->> 'terms_accepted', 'false') <> 'true'
     or coalesce(new.raw_user_meta_data ->> 'terms_version', '') = ''
     or coalesce(new.raw_user_meta_data ->> 'privacy_version', '') = '' then
    return new;
  end if;

  requested_type := coalesce(new.raw_user_meta_data ->> 'account_type', 'learner');
  if requested_type not in ('learner', 'creator') then
    raise exception 'Invalid account type';
  end if;

  requested_username := lower(coalesce(new.raw_user_meta_data ->> 'username', ''));
  if requested_username !~ '^[a-z0-9_]{3,24}$' then
    raise exception 'A valid username is required';
  end if;

  requested_name := btrim(coalesce(new.raw_user_meta_data ->> 'display_name', ''));
  if requested_name = '' or char_length(requested_name) > 60 then
    raise exception 'A valid display name is required';
  end if;

  if exists (select 1 from public.profiles p where lower(p.username) = requested_username) then
    raise exception 'Username is already taken';
  end if;

  requested_terms := new.raw_user_meta_data ->> 'terms_version';
  requested_privacy := new.raw_user_meta_data ->> 'privacy_version';

  insert into public.profiles (id, display_name, username, account_type)
  values (new.id, requested_name, requested_username, requested_type);

  insert into public.account_consents (user_id, terms_version, privacy_version)
  values (new.id, requested_terms, requested_privacy);

  delete from private.signup_username_reservations where user_id = new.id;
  return new;
end;
$function$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert or update of email_confirmed_at, raw_user_meta_data
on auth.users
for each row execute function public.handle_new_user();
