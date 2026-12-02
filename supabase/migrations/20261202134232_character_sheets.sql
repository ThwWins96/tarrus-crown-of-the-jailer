begin;

create table public.tarrus_character_sheets (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.tarrus_campaigns(id) on delete restrict,
  owner_id uuid not null references auth.users(id) on delete restrict,
  version integer not null default 1 check (version > 0),
  sheet jsonb not null check (jsonb_typeof(sheet) = 'object' and octet_length(sheet::text) <= 1000000),
  updated_at timestamptz not null default now()
);
create index tarrus_character_campaign on public.tarrus_character_sheets(campaign_id, updated_at desc);

create table tarrus_private.character_private (
  character_id uuid primary key references public.tarrus_character_sheets(id) on delete cascade,
  owner_data jsonb not null default '{}',
  gm_data jsonb not null default '{}'
);

create table tarrus_private.character_revisions (
  character_id uuid references public.tarrus_character_sheets(id) on delete cascade,
  version integer not null,
  actor_id uuid not null references auth.users(id) on delete restrict,
  recorded_at timestamptz not null default now(),
  changed_fields text[] not null,
  previous_sheet jsonb,
  previous_owner_data jsonb,
  primary key (character_id, version)
);

create table tarrus_private.character_imports (
  owner_id uuid references auth.users(id) on delete restrict,
  campaign_id uuid references public.tarrus_campaigns(id) on delete restrict,
  source_hash bytea not null,
  character_id uuid references public.tarrus_character_sheets(id) on delete cascade,
  primary key (owner_id,campaign_id,source_hash)
);

alter table public.tarrus_character_sheets enable row level security;
alter table tarrus_private.character_private enable row level security;
alter table tarrus_private.character_revisions enable row level security;
alter table tarrus_private.character_imports enable row level security;
revoke all on public.tarrus_character_sheets from public, anon, authenticated;
revoke all on tarrus_private.character_private, tarrus_private.character_revisions, tarrus_private.character_imports
  from public, anon, authenticated;
grant select on public.tarrus_character_sheets to authenticated;

create policy tarrus_character_reader on public.tarrus_character_sheets for select to authenticated
using ((select tarrus_private.is_admin()) or exists (
  select 1 from public.tarrus_campaign_members m
  where m.campaign_id = tarrus_character_sheets.campaign_id
    and (m.user_id = tarrus_character_sheets.owner_id or m.role in ('owner','gm'))
));

-- Only known player-facing fields are included in shared data and Realtime.
create function tarrus_private.character_shared(payload jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select coalesce(jsonb_object_agg(key,value),'{}') from jsonb_each(payload)
  where key in ('name','className','level','race','background','faith','estate','age','gender','archetype',
    'arcaneSubclass','roadScribe','scores','skills','saves','inventory','coins','selectedSpells','spentSlots',
    'conditions','hp','temp','hitDice','hitDie','deadOk','deadFail','exhaustion','portrait','step','mode',
    'injury','injuries','levelChoices','languageSlots','raceSkill','raceTool','featAttribute','featSkill',
    'fightingStyle','feat','language','literacy','lawPlace','estateCredit','estatePaid','kitApplied','kitTracked',
    'kitChoice','variant','plus','minor','abilities','training','alignment','maxHP','armor');
$$;

create function tarrus_private.character_require_object(payload jsonb) returns void
language plpgsql immutable set search_path = '' as $$
begin
  if jsonb_typeof(payload) is distinct from 'object' or octet_length(payload::text) > 1000000 then
    raise exception 'Invalid character document' using errcode = '22023';
  end if;
end;
$$;

create function tarrus_private.character_access(p_campaign uuid,p_owner uuid) returns boolean
language sql stable set search_path = '' as $$
  select tarrus_private.is_admin() or exists (
    select 1 from public.tarrus_campaign_members m
    where m.campaign_id=p_campaign and m.user_id=tarrus_private.actor() and m.revoked_at is null
      and (m.user_id=p_owner or m.role in ('owner','gm'))
  );
$$;

create function tarrus_private.create_character(p_campaign uuid,p_payload jsonb,p_import boolean)
returns uuid language plpgsql security definer set search_path = '' as $$
declare actor uuid := tarrus_private.actor(); char_id uuid; code bytea; shared jsonb;
begin
  perform tarrus_private.character_require_object(p_payload);
  if actor is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  perform tarrus_private.lock_campaign(p_campaign);
  if not tarrus_private.is_admin() and not exists (
    select 1 from public.tarrus_campaign_members where campaign_id=p_campaign and user_id=actor
      and role<>'observer' and revoked_at is null
  ) then raise exception 'Campaign membership required' using errcode = '42501'; end if;
  if p_import then
    if jsonb_typeof(p_payload->'scores') is distinct from 'array' then
      raise exception 'Missing character scores' using errcode = '22023';
    end if;
    if jsonb_array_length(p_payload->'scores')<>6 or exists (
      select 1 from jsonb_array_elements(p_payload->'scores') item where jsonb_typeof(item)<>'number'
    ) then raise exception 'Invalid character scores' using errcode = '22023'; end if;
    code := sha256(convert_to(p_payload::text,'UTF8'));
    select character_id into char_id from tarrus_private.character_imports
      where owner_id=actor and campaign_id=p_campaign and source_hash=code;
    if found then return char_id; end if;
  end if;
  shared := tarrus_private.character_shared(p_payload);
  insert into public.tarrus_character_sheets(campaign_id,owner_id,sheet)
    values(p_campaign,actor,shared) returning id into char_id;
  insert into tarrus_private.character_private(character_id,owner_data)
    values(char_id,p_payload-array(select jsonb_object_keys(shared)));
  insert into tarrus_private.character_revisions(character_id,version,actor_id,changed_fields)
    values(char_id,1,actor,array(select jsonb_object_keys(shared)));
  if p_import then insert into tarrus_private.character_imports values(actor,p_campaign,code,char_id); end if;
  return char_id;
end;
$$;

create function tarrus_private.patch_character(p_id uuid,p_version integer,p_patch jsonb,p_private jsonb)
returns integer language plpgsql security definer set search_path = '' as $$
declare actor uuid := tarrus_private.actor(); current_sheet public.tarrus_character_sheets; next_sheet jsonb;
  old_private jsonb; next_private jsonb; fields text[];
begin
  perform tarrus_private.character_require_object(p_patch);
  if p_patch <> tarrus_private.character_shared(p_patch) then
    raise exception 'Unexpected shared fields' using errcode = '22023';
  end if;
  if p_patch ? 'hp' and (
    p_patch->'hp' <> '""'::jsonb and (jsonb_typeof(p_patch->'hp') <> 'number' or p_patch->>'hp' !~ '^[0-9]{1,6}$')
  ) then raise exception 'Invalid hit points' using errcode = '22023'; end if;
  select * into current_sheet from public.tarrus_character_sheets where id=p_id;
  if actor is null or not found then raise exception 'Character unavailable' using errcode = '42501'; end if;
  perform tarrus_private.lock_campaign(current_sheet.campaign_id);
  if not tarrus_private.character_access(current_sheet.campaign_id,current_sheet.owner_id) then
    raise exception 'Character unavailable' using errcode = '42501';
  end if;
  if not tarrus_private.is_admin() and exists (
    select 1 from public.tarrus_campaign_members
    where campaign_id=current_sheet.campaign_id and user_id=actor and role='observer'
  ) then raise exception 'Character is read-only' using errcode = '42501'; end if;
  select * into current_sheet from public.tarrus_character_sheets where id=p_id for update;
  if p_version is distinct from current_sheet.version then raise exception 'Character version conflict' using errcode = '40001'; end if;
  if p_private is not null then
    if actor <> current_sheet.owner_id then raise exception 'Private fields are owner-only' using errcode = '42501'; end if;
    perform tarrus_private.character_require_object(p_private);
    if tarrus_private.character_shared(p_private) <> '{}'::jsonb then raise exception 'Unexpected private fields' using errcode = '22023'; end if;
    select owner_data into old_private from tarrus_private.character_private where character_id=p_id;
    next_private := old_private || p_private;
    perform tarrus_private.character_require_object(next_private);
  end if;
  next_sheet := current_sheet.sheet || p_patch;
  perform tarrus_private.character_require_object(next_sheet);
  if next_sheet=current_sheet.sheet and next_private is not distinct from old_private then return current_sheet.version; end if;
  update public.tarrus_character_sheets set sheet=next_sheet, version=version+1, updated_at=now() where id=p_id;
  fields := array(select key from jsonb_each(p_patch) where current_sheet.sheet->key is distinct from value);
  if next_private is distinct from old_private then
    update tarrus_private.character_private set owner_data=next_private where character_id=p_id;
  end if;
  insert into tarrus_private.character_revisions(character_id,version,actor_id,changed_fields,previous_sheet,previous_owner_data)
    values(p_id,current_sheet.version+1,actor,fields,current_sheet.sheet,old_private);
  return current_sheet.version+1;
end;
$$;

create function tarrus_private.read_character_private(p_id uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select p.owner_data from tarrus_private.character_private p
  join public.tarrus_character_sheets s on s.id=p.character_id
  where s.id=p_id and s.owner_id=tarrus_private.actor() and tarrus_private.character_access(s.campaign_id,s.owner_id);
$$;

create function public.tarrus_create_character(p_campaign uuid,p_payload jsonb,p_import boolean default false)
returns uuid language sql set search_path = '' as $$
  select tarrus_private.create_character(p_campaign,p_payload,p_import);
$$;
create function public.tarrus_patch_character(p_id uuid,p_version integer,p_patch jsonb,p_private jsonb default null)
returns integer language sql set search_path = '' as $$
  select tarrus_private.patch_character(p_id,p_version,p_patch,p_private);
$$;
create function public.tarrus_read_character_private(p_id uuid)
returns jsonb language sql stable set search_path = '' as $$
  select tarrus_private.read_character_private(p_id);
$$;

revoke all on function tarrus_private.character_shared(jsonb), tarrus_private.character_require_object(jsonb),
  tarrus_private.character_access(uuid,uuid), tarrus_private.create_character(uuid,jsonb,boolean),
  tarrus_private.patch_character(uuid,integer,jsonb,jsonb), tarrus_private.read_character_private(uuid),
  public.tarrus_create_character(uuid,jsonb,boolean), public.tarrus_patch_character(uuid,integer,jsonb,jsonb),
  public.tarrus_read_character_private(uuid) from public, anon, authenticated;
grant execute on function tarrus_private.create_character(uuid,jsonb,boolean), tarrus_private.patch_character(uuid,integer,jsonb,jsonb),
  tarrus_private.read_character_private(uuid), public.tarrus_create_character(uuid,jsonb,boolean),
  public.tarrus_patch_character(uuid,integer,jsonb,jsonb), public.tarrus_read_character_private(uuid) to authenticated;

create function tarrus_private.character_history(p_id uuid)
returns table(version integer,actor_id uuid,recorded_at timestamptz,changed_fields text[],previous_sheet jsonb)
language sql stable security definer set search_path = '' as $$
  select r.version,r.actor_id,r.recorded_at,r.changed_fields,r.previous_sheet
  from tarrus_private.character_revisions r join public.tarrus_character_sheets s on s.id=r.character_id
  where s.id=p_id and tarrus_private.character_access(s.campaign_id,s.owner_id)
  order by r.version desc limit 30;
$$;
create function tarrus_private.restore_character(p_id uuid,p_version integer,p_revision integer)
returns integer language plpgsql security definer set search_path = '' as $$
declare actor uuid := tarrus_private.actor(); target public.tarrus_character_sheets; snapshot jsonb;
  previous_private jsonb; restore_private jsonb;
begin
  select * into target from public.tarrus_character_sheets where id=p_id;
  if not found or actor is null then raise exception 'Character unavailable' using errcode='42501'; end if;
  perform tarrus_private.lock_campaign(target.campaign_id);
  if not tarrus_private.character_access(target.campaign_id,target.owner_id)
    or (not tarrus_private.is_admin() and exists (
      select 1 from public.tarrus_campaign_members where campaign_id=target.campaign_id and user_id=actor and role='observer'
    )) then raise exception 'Character unavailable' using errcode='42501'; end if;
  select * into target from public.tarrus_character_sheets where id=p_id for update;
  if p_version is distinct from target.version then raise exception 'Character version conflict' using errcode='40001'; end if;
  select previous_sheet into snapshot from tarrus_private.character_revisions
    where character_id=p_id and version=p_revision;
  if snapshot is null then raise exception 'Version unavailable' using errcode='22023'; end if;
  if actor=target.owner_id then
    select previous_owner_data into restore_private from tarrus_private.character_revisions
      where character_id=p_id and version>=p_revision and previous_owner_data is not null order by version limit 1;
    if restore_private is not null then
      select owner_data into previous_private from tarrus_private.character_private where character_id=p_id;
      update tarrus_private.character_private set owner_data=restore_private where character_id=p_id;
    end if;
  end if;
  update public.tarrus_character_sheets set sheet=snapshot,version=version+1,updated_at=now() where id=p_id;
  insert into tarrus_private.character_revisions(character_id,version,actor_id,changed_fields,previous_sheet,previous_owner_data)
    values(p_id,target.version+1,actor,array['restore'],target.sheet,previous_private);
  return target.version+1;
end;
$$;

create function tarrus_private.registered_users(p_page integer)
returns table(user_id uuid,login text,created_at timestamptz,last_sign_in_at timestamptz,is_admin boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not tarrus_private.is_admin() then raise exception 'Administrator required' using errcode='42501'; end if;
  if p_page is null or p_page not between 0 and 1000 then raise exception 'Invalid page' using errcode='22023'; end if;
  return query select u.id,
    case when u.email like '%@players.ambertrail.invalid' then left(u.raw_user_meta_data->>'nickname',24) else u.email::text end,
    u.created_at,u.last_sign_in_at,a.user_id is not null
  from auth.users u left join tarrus_private.ecosystem_admins a on a.user_id=u.id
  where not u.is_anonymous
  order by u.created_at desc nulls last,u.id limit 51 offset p_page * 50;
end;
$$;

create function public.tarrus_character_history(p_id uuid)
returns table(version integer,actor_id uuid,recorded_at timestamptz,changed_fields text[],previous_sheet jsonb)
language sql stable set search_path='' as $$ select * from tarrus_private.character_history(p_id); $$;
create function public.tarrus_restore_character(p_id uuid,p_version integer,p_revision integer)
returns integer language sql set search_path='' as $$ select tarrus_private.restore_character(p_id,p_version,p_revision); $$;
create function public.tarrus_registered_users(p_page integer default 0)
returns table(user_id uuid,login text,created_at timestamptz,last_sign_in_at timestamptz,is_admin boolean)
language sql stable set search_path='' as $$ select * from tarrus_private.registered_users(p_page); $$;

revoke all on function tarrus_private.character_history(uuid),tarrus_private.restore_character(uuid,integer,integer),
  tarrus_private.registered_users(integer),public.tarrus_character_history(uuid),
  public.tarrus_restore_character(uuid,integer,integer),public.tarrus_registered_users(integer)
from public,anon,authenticated;
grant execute on function tarrus_private.character_history(uuid),tarrus_private.restore_character(uuid,integer,integer),
  tarrus_private.registered_users(integer),public.tarrus_character_history(uuid),
  public.tarrus_restore_character(uuid,integer,integer),public.tarrus_registered_users(integer) to authenticated;

create function tarrus_private.character_gm_notes(p_id uuid,p_note text)
returns text language plpgsql security definer set search_path='' as $$
declare campaign uuid; body text; actor uuid := tarrus_private.actor();
begin
  select campaign_id into campaign from public.tarrus_character_sheets where id=p_id;
  if not found or actor is null then raise exception 'Character unavailable' using errcode='42501'; end if;
  if p_note is not null then perform tarrus_private.lock_campaign(campaign); end if;
  if not tarrus_private.is_admin() and not exists (
    select 1 from public.tarrus_campaign_members where campaign_id=campaign and user_id=actor
      and revoked_at is null and role in ('owner','gm')
  ) then raise exception 'GM access required' using errcode='42501'; end if;
  if p_note is not null then
    if char_length(p_note)>8000 then raise exception 'GM note too long' using errcode='22023'; end if;
    update tarrus_private.character_private set gm_data=jsonb_build_object('notes',p_note) where character_id=p_id;
  end if;
  select gm_data->>'notes' into body from tarrus_private.character_private where character_id=p_id;
  return coalesce(body,'');
end;
$$;
create function public.tarrus_character_gm_notes(p_id uuid,p_note text default null)
returns text language sql set search_path='' as $$ select tarrus_private.character_gm_notes(p_id,p_note); $$;
revoke all on function tarrus_private.character_gm_notes(uuid,text),public.tarrus_character_gm_notes(uuid,text)
  from public,anon,authenticated;
grant execute on function tarrus_private.character_gm_notes(uuid,text),public.tarrus_character_gm_notes(uuid,text)
  to authenticated;

-- Clients subscribe to the row projection; private notes and originals stay outside the publication.
alter publication supabase_realtime add table public.tarrus_character_sheets;

commit;
