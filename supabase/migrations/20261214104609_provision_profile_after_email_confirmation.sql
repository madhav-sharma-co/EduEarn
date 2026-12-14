create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $function$
declare requested_type text;
begin
  if new.email_confirmed_at is null then return new; end if;
  if tg_op = 'UPDATE' and old.email_confirmed_at is not null then return new; end if;
  if coalesce(new.raw_user_meta_data ->> 'terms_accepted', 'false') <> 'true'
     or coalesce(new.raw_user_meta_data ->> 'terms_version', '') = ''
     or coalesce(new.raw_user_meta_data ->> 'privacy_version', '') = '' then
    raise exception 'Terms and privacy agreement is required';
  end if;
  requested_type := coalesce(new.raw_user_meta_data ->> 'account_type', 'learner');
  if requested_type not in ('learner', 'creator') then raise exception 'Invalid account type'; end if;
  insert into public.profiles (id, display_name, username, account_type)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', ''), nullif(new.raw_user_meta_data ->> 'username', ''), requested_type);
  insert into public.account_consents (user_id, terms_version, privacy_version)
  values (new.id, new.raw_user_meta_data ->> 'terms_version', new.raw_user_meta_data ->> 'privacy_version');
  return new;
end;
$function$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert or update of email_confirmed_at on auth.users
for each row execute function public.handle_new_user();
