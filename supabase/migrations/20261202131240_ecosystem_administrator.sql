begin;
create table tarrus_private.ecosystem_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  granted_at timestamptz not null default now()
);
alter table tarrus_private.ecosystem_admins enable row level security;
revoke all on tarrus_private.ecosystem_admins from public, anon, authenticated;

create function tarrus_private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from tarrus_private.ecosystem_admins where user_id = tarrus_private.actor());
$$;
revoke all on function tarrus_private.is_admin() from public, anon, authenticated;
grant execute on function tarrus_private.is_admin() to authenticated;

create policy tarrus_admin_campaigns on public.tarrus_campaigns for select to authenticated
  using ((select tarrus_private.is_admin()));

create function public.tarrus_is_admin() returns boolean
language sql stable set search_path = '' as $$
  select tarrus_private.is_admin();
$$;
revoke all on function public.tarrus_is_admin() from public, anon, authenticated;
grant execute on function public.tarrus_is_admin() to authenticated;

create or replace function tarrus_private.create_invite(p_campaign uuid, p_role public.tarrus_campaign_role, p_hours integer, p_uses integer)
returns table (invite_id uuid, code text)
language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := tarrus_private.actor();
  generated text;
begin
  if actor is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  perform tarrus_private.lock_campaign(p_campaign);
  if not tarrus_private.is_admin() and not exists (select 1 from public.tarrus_campaign_members
      where campaign_id = p_campaign and user_id = actor and role in ('owner','gm') and revoked_at is null) then
    raise exception 'Campaign management required' using errcode = '42501';
  end if;
  if p_role is null or p_role not in ('player','observer') or p_hours is null or p_hours not between 1 and 168 or p_uses is null or p_uses not between 1 and 25 then
    raise exception 'Invalid invite parameters' using errcode = '22023';
  end if;
  generated := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  return query
    insert into tarrus_private.invites (campaign_id, token_hash, role, expires_at, remaining)
    values (p_campaign, sha256(convert_to(generated, 'UTF8')), p_role, now() + make_interval(hours => p_hours), p_uses)
    returning id, generated;
end;
$$;

create or replace function tarrus_private.set_member(p_campaign uuid, p_user uuid, p_role public.tarrus_campaign_role)
returns void
language plpgsql security definer set search_path = '' as $$
declare actor uuid := tarrus_private.actor();
begin
  if actor is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  perform tarrus_private.lock_campaign(p_campaign);
  if actor = p_user or p_role = 'owner' or (not tarrus_private.is_admin() and not exists (
    select 1 from public.tarrus_campaign_members where campaign_id = p_campaign and user_id = actor and role = 'owner'
  )) then raise exception 'Campaign owner required' using errcode = '42501'; end if;
  if p_role is null then
    update public.tarrus_campaign_members set revoked_at = now()
      where campaign_id = p_campaign and user_id = p_user and role <> 'owner' and revoked_at is null;
  else
    update public.tarrus_campaign_members set role = p_role, revoked_at = null
      where campaign_id = p_campaign and user_id = p_user and role <> 'owner';
  end if;
  if found then perform tarrus_private.signal(p_user); end if;
end;
$$;

create or replace function tarrus_private.campaign_roster(p_campaign uuid)
returns table (user_id uuid, role public.tarrus_campaign_role, revoked_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare actor uuid := tarrus_private.actor();
begin
  if actor is null or (not tarrus_private.is_admin() and not exists (
    select 1 from public.tarrus_campaign_members m where m.campaign_id = p_campaign and m.user_id = actor and m.role = 'owner'
  )) then raise exception 'Campaign owner required' using errcode = '42501'; end if;
  return query select m.user_id, m.role, m.revoked_at from public.tarrus_campaign_members m
    where m.campaign_id = p_campaign order by m.joined_at, m.user_id;
end;
$$;

commit;
