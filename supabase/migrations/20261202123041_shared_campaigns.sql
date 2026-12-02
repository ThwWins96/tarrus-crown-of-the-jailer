begin;

create schema tarrus_private;
revoke all on schema tarrus_private from public, anon, authenticated;

create type public.tarrus_campaign_role as enum ('owner', 'gm', 'assistant', 'player', 'observer');

create table public.tarrus_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.tarrus_campaigns (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 100),
  created_at timestamptz not null default now()
);

create table public.tarrus_campaign_members (
  campaign_id uuid not null references public.tarrus_campaigns(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete restrict,
  role public.tarrus_campaign_role not null,
  joined_at timestamptz not null default now(),
  revoked_at timestamptz,
  primary key (campaign_id, user_id)
);
create index tarrus_members_by_user on public.tarrus_campaign_members (user_id, campaign_id);
create unique index tarrus_campaign_one_owner on public.tarrus_campaign_members (campaign_id) where role = 'owner';

-- The feed contains only a recipient and a revision signal, including after revocation.
create table public.tarrus_campaign_feed (
  user_id uuid primary key references auth.users(id) on delete cascade,
  revision bigint not null default 1
);

create table tarrus_private.invites (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.tarrus_campaigns(id) on delete cascade,
  token_hash bytea not null unique,
  role public.tarrus_campaign_role not null check (role in ('player', 'observer')),
  expires_at timestamptz not null,
  remaining integer not null check (remaining >= 0)
);
create index tarrus_invites_by_campaign on tarrus_private.invites (campaign_id);
create table tarrus_private.legacy_accounts (
  user_id uuid primary key references auth.users(id) on delete restrict,
  legacy_account_id text not null unique,
  linked_at timestamptz not null default now()
);

alter table public.tarrus_profiles enable row level security;
alter table public.tarrus_campaigns enable row level security;
alter table public.tarrus_campaign_members enable row level security;
alter table public.tarrus_campaign_feed enable row level security;
alter table tarrus_private.invites enable row level security;
alter table tarrus_private.legacy_accounts enable row level security;

revoke all on public.tarrus_profiles, public.tarrus_campaigns, public.tarrus_campaign_members, public.tarrus_campaign_feed from public, anon, authenticated;
grant select on public.tarrus_campaigns, public.tarrus_campaign_members, public.tarrus_campaign_feed to authenticated;
grant select on public.tarrus_profiles to authenticated;
grant insert (user_id) on public.tarrus_profiles to authenticated;
create policy tarrus_own_profile_read on public.tarrus_profiles for select to authenticated
  using (user_id = (select auth.uid()) and (select auth.jwt()->>'is_anonymous') is distinct from 'true');
create policy tarrus_own_profile_create on public.tarrus_profiles for insert to authenticated
  with check (user_id = (select auth.uid()) and (select auth.jwt()->>'is_anonymous') is distinct from 'true');
create policy tarrus_own_memberships on public.tarrus_campaign_members for select to authenticated
  using (user_id = (select auth.uid()) and revoked_at is null and (select auth.jwt()->>'is_anonymous') is distinct from 'true');
create policy tarrus_member_campaigns on public.tarrus_campaigns for select to authenticated
  using (exists (
    select 1 from public.tarrus_campaign_members as m
    where m.campaign_id = id and m.user_id = (select auth.uid()) and m.revoked_at is null
  ));
create policy tarrus_own_feed on public.tarrus_campaign_feed for select to authenticated
  using (user_id = (select auth.uid()) and (select auth.jwt()->>'is_anonymous') is distinct from 'true');

create function public.tarrus_ensure_profile() returns void
language sql set search_path = '' as $$
  insert into public.tarrus_profiles (user_id) values (auth.uid()) on conflict (user_id) do nothing;
$$;
revoke all on function public.tarrus_ensure_profile() from public, anon, authenticated;
grant execute on function public.tarrus_ensure_profile() to authenticated;

create function tarrus_private.signal(p_user uuid) returns void
language sql set search_path = '' as $$
  insert into public.tarrus_campaign_feed (user_id) values (p_user)
  on conflict (user_id) do update set revision = public.tarrus_campaign_feed.revision + 1;
$$;

create function tarrus_private.actor() returns uuid
language sql stable set search_path = '' as $$
  select auth.uid() where auth.jwt()->>'is_anonymous' is distinct from 'true';
$$;

create function tarrus_private.create_campaign(p_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := tarrus_private.actor();
  created uuid;
begin
  if actor is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  insert into public.tarrus_campaigns (name) values (btrim(p_name)) returning id into created;
  insert into public.tarrus_campaign_members (campaign_id, user_id, role) values (created, actor, 'owner');
  perform tarrus_private.signal(actor);
  return created;
end;
$$;

create function tarrus_private.lock_campaign(p_campaign uuid) returns void
language plpgsql set search_path = '' as $$
begin
  perform 1 from public.tarrus_campaigns where id = p_campaign for update;
end;
$$;

create function tarrus_private.create_invite(p_campaign uuid, p_role public.tarrus_campaign_role, p_hours integer, p_uses integer)
returns table (invite_id uuid, code text)
language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := tarrus_private.actor();
  generated text;
begin
  if actor is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  perform tarrus_private.lock_campaign(p_campaign);
  if not exists (select 1 from public.tarrus_campaign_members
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

create function tarrus_private.join_campaign(p_code text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := tarrus_private.actor();
  invitation tarrus_private.invites%rowtype;
begin
  if actor is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  if p_code is null or p_code !~ '^[0-9a-f]{64}$' then
    raise exception 'Invalid or expired invite' using errcode = '22023';
  end if;
  select * into invitation from tarrus_private.invites where token_hash = sha256(convert_to(p_code, 'UTF8'));
  if not found then raise exception 'Invalid or expired invite' using errcode = '22023'; end if;
  perform tarrus_private.lock_campaign(invitation.campaign_id);
  select * into invitation from tarrus_private.invites where id = invitation.id for update;
  if not found or invitation.expires_at <= clock_timestamp() or invitation.remaining < 1 then
    raise exception 'Invalid or expired invite' using errcode = '22023';
  end if;
  if exists (select 1 from public.tarrus_campaign_members
      where campaign_id = invitation.campaign_id and user_id = actor and revoked_at is not null) then
    raise exception 'Invalid or expired invite' using errcode = '22023';
  end if;
  insert into public.tarrus_campaign_members (campaign_id, user_id, role)
    values (invitation.campaign_id, actor, invitation.role) on conflict do nothing;
  if found then
    update tarrus_private.invites set remaining = remaining - 1 where id = invitation.id;
    perform tarrus_private.signal(actor);
  end if;
  return invitation.campaign_id;
end;
$$;

create function tarrus_private.set_member(p_campaign uuid, p_user uuid, p_role public.tarrus_campaign_role)
returns void
language plpgsql security definer set search_path = '' as $$
declare actor uuid := tarrus_private.actor();
begin
  if actor is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  perform tarrus_private.lock_campaign(p_campaign);
  if actor = p_user or p_role = 'owner' or not exists (
    select 1 from public.tarrus_campaign_members where campaign_id = p_campaign and user_id = actor and role = 'owner'
  ) then raise exception 'Campaign owner required' using errcode = '42501'; end if;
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

create function tarrus_private.campaign_roster(p_campaign uuid)
returns table (user_id uuid, role public.tarrus_campaign_role, revoked_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare actor uuid := tarrus_private.actor();
begin
  if actor is null or not exists (
    select 1 from public.tarrus_campaign_members m where m.campaign_id = p_campaign and m.user_id = actor and m.role = 'owner'
  ) then raise exception 'Campaign owner required' using errcode = '42501'; end if;
  return query select m.user_id, m.role, m.revoked_at from public.tarrus_campaign_members m
    where m.campaign_id = p_campaign order by m.joined_at, m.user_id;
end;
$$;

revoke all on all functions in schema tarrus_private from public, anon, authenticated;
revoke all on all tables in schema tarrus_private from public, anon, authenticated;
grant usage on schema tarrus_private to authenticated;
grant execute on function tarrus_private.create_campaign(text),
  tarrus_private.create_invite(uuid, public.tarrus_campaign_role, integer, integer),
  tarrus_private.join_campaign(text), tarrus_private.set_member(uuid, uuid, public.tarrus_campaign_role),
  tarrus_private.campaign_roster(uuid) to authenticated;

create function public.tarrus_create_campaign(p_name text) returns uuid
language sql set search_path = '' as $$
  select tarrus_private.create_campaign(p_name);
$$;
create function public.tarrus_create_invite(p_campaign uuid, p_role public.tarrus_campaign_role, p_hours integer, p_uses integer)
returns table (invite_id uuid, code text)
language sql set search_path = '' as $$
  select * from tarrus_private.create_invite(p_campaign, p_role, p_hours, p_uses);
$$;
create function public.tarrus_join_campaign(p_code text) returns uuid
language sql set search_path = '' as $$
  select tarrus_private.join_campaign(p_code);
$$;
create function public.tarrus_set_member(p_campaign uuid, p_user uuid, p_role public.tarrus_campaign_role)
returns void language sql set search_path = '' as $$
  select tarrus_private.set_member(p_campaign, p_user, p_role);
$$;
create function public.tarrus_campaign_roster(p_campaign uuid)
returns table (user_id uuid, role public.tarrus_campaign_role, revoked_at timestamptz)
language sql stable set search_path = '' as $$
  select * from tarrus_private.campaign_roster(p_campaign);
$$;
revoke all on function public.tarrus_create_campaign(text),
  public.tarrus_create_invite(uuid, public.tarrus_campaign_role, integer, integer),
  public.tarrus_join_campaign(text), public.tarrus_set_member(uuid, uuid, public.tarrus_campaign_role),
  public.tarrus_campaign_roster(uuid) from public, anon, authenticated;
grant execute on function public.tarrus_create_campaign(text),
  public.tarrus_create_invite(uuid, public.tarrus_campaign_role, integer, integer),
  public.tarrus_join_campaign(text), public.tarrus_set_member(uuid, uuid, public.tarrus_campaign_role),
  public.tarrus_campaign_roster(uuid) to authenticated;

alter publication supabase_realtime add table public.tarrus_campaign_feed;

commit;
