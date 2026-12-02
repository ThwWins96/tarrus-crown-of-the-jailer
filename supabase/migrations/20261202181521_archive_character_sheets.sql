begin;

alter table public.tarrus_character_sheets add column archived_at timestamptz;

create policy tarrus_active_character on public.tarrus_character_sheets as restrictive
  for select to authenticated using (archived_at is null);

create or replace function tarrus_private.patch_character(p_id uuid,p_version integer,p_patch jsonb,p_private jsonb)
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
  select * into current_sheet from public.tarrus_character_sheets where id=p_id and archived_at is null;
  if actor is null or not found then raise exception 'Character unavailable' using errcode = '42501'; end if;
  perform tarrus_private.lock_campaign(current_sheet.campaign_id);
  if not tarrus_private.character_access(current_sheet.campaign_id,current_sheet.owner_id) then
    raise exception 'Character unavailable' using errcode = '42501';
  end if;
  if not tarrus_private.is_admin() and exists (
    select 1 from public.tarrus_campaign_members
    where campaign_id=current_sheet.campaign_id and user_id=actor and role='observer'
  ) then raise exception 'Character is read-only' using errcode = '42501'; end if;
  select * into current_sheet from public.tarrus_character_sheets where id=p_id and archived_at is null for update;
  if not found then raise exception 'Character unavailable' using errcode='42501'; end if;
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
  update public.tarrus_character_sheets set sheet=next_sheet, version=version+1, updated_at=now() where id=p_id and archived_at is null;
  fields := array(select key from jsonb_each(p_patch) where current_sheet.sheet->key is distinct from value);
  if next_private is distinct from old_private then
    update tarrus_private.character_private set owner_data=next_private where character_id=p_id;
  end if;
  insert into tarrus_private.character_revisions(character_id,version,actor_id,changed_fields,previous_sheet,previous_owner_data)
    values(p_id,current_sheet.version+1,actor,fields,current_sheet.sheet,old_private);
  return current_sheet.version+1;
end;
$$;

create or replace function tarrus_private.read_character_private(p_id uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select p.owner_data from tarrus_private.character_private p
  join public.tarrus_character_sheets s on s.id=p.character_id
  where s.id=p_id and s.archived_at is null and s.owner_id=tarrus_private.actor() and tarrus_private.character_access(s.campaign_id,s.owner_id);
$$;

create or replace function tarrus_private.character_history(p_id uuid)
returns table(version integer,actor_id uuid,recorded_at timestamptz,changed_fields text[],previous_sheet jsonb)
language sql stable security definer set search_path = '' as $$
  select r.version,r.actor_id,r.recorded_at,r.changed_fields,r.previous_sheet
  from tarrus_private.character_revisions r join public.tarrus_character_sheets s on s.id=r.character_id
  where s.id=p_id and s.archived_at is null and tarrus_private.character_access(s.campaign_id,s.owner_id)
  order by r.version desc limit 30;
$$;

create or replace function tarrus_private.restore_character(p_id uuid,p_version integer,p_revision integer)
returns integer language plpgsql security definer set search_path = '' as $$
declare actor uuid := tarrus_private.actor(); target public.tarrus_character_sheets; snapshot jsonb;
  previous_private jsonb; restore_private jsonb;
begin
  select * into target from public.tarrus_character_sheets where id=p_id and archived_at is null;
  if not found or actor is null then raise exception 'Character unavailable' using errcode='42501'; end if;
  perform tarrus_private.lock_campaign(target.campaign_id);
  if not tarrus_private.character_access(target.campaign_id,target.owner_id)
    or (not tarrus_private.is_admin() and exists (
      select 1 from public.tarrus_campaign_members where campaign_id=target.campaign_id and user_id=actor and role='observer'
    )) then raise exception 'Character unavailable' using errcode='42501'; end if;
  select * into target from public.tarrus_character_sheets where id=p_id and archived_at is null for update;
  if not found then raise exception 'Character unavailable' using errcode='42501'; end if;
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
  update public.tarrus_character_sheets set sheet=snapshot,version=version+1,updated_at=now() where id=p_id and archived_at is null;
  insert into tarrus_private.character_revisions(character_id,version,actor_id,changed_fields,previous_sheet,previous_owner_data)
    values(p_id,target.version+1,actor,array['restore'],target.sheet,previous_private);
  return target.version+1;
end;
$$;

create or replace function tarrus_private.character_gm_notes(p_id uuid,p_note text)
returns text language plpgsql security definer set search_path='' as $$
declare campaign uuid; body text; actor uuid := tarrus_private.actor();
begin
  select campaign_id into campaign from public.tarrus_character_sheets where id=p_id and archived_at is null;
  if not found or actor is null then raise exception 'Character unavailable' using errcode='42501'; end if;
  if p_note is not null then perform tarrus_private.lock_campaign(campaign); end if;
  if not tarrus_private.is_admin() and not exists (
    select 1 from public.tarrus_campaign_members where campaign_id=campaign and user_id=actor
      and revoked_at is null and role in ('owner','gm')
  ) then raise exception 'GM access required' using errcode='42501'; end if;
  if p_note is not null then
    if char_length(p_note)>8000 then raise exception 'GM note too long' using errcode='22023'; end if;
    if not exists(select 1 from public.tarrus_character_sheets where id=p_id and archived_at is null) then
      raise exception 'Character unavailable' using errcode='42501';
    end if;
    update tarrus_private.character_private set gm_data=jsonb_build_object('notes',p_note) where character_id=p_id;
  end if;
  select gm_data->>'notes' into body from tarrus_private.character_private where character_id=p_id;
  return coalesce(body,'');
end;
$$;

create or replace function tarrus_private.create_character(p_campaign uuid,p_payload jsonb,p_import boolean)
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
    select i.character_id into char_id from tarrus_private.character_imports i
      join public.tarrus_character_sheets s on s.id=i.character_id and s.archived_at is null
      where i.owner_id=actor and i.campaign_id=p_campaign and i.source_hash=code;
    if found then return char_id; end if;
  end if;
  shared := tarrus_private.character_shared(p_payload);
  insert into public.tarrus_character_sheets(campaign_id,owner_id,sheet)
    values(p_campaign,actor,shared) returning id into char_id;
  insert into tarrus_private.character_private(character_id,owner_data)
    values(char_id,p_payload-array(select jsonb_object_keys(shared)));
  insert into tarrus_private.character_revisions(character_id,version,actor_id,changed_fields)
    values(char_id,1,actor,array(select jsonb_object_keys(shared)));
  if p_import then insert into tarrus_private.character_imports values(actor,p_campaign,code,char_id)
    on conflict (owner_id,campaign_id,source_hash) do update set character_id=excluded.character_id; end if;
  return char_id;
end;
$$;

create function tarrus_private.archive_character(p_id uuid) returns void
language plpgsql security definer set search_path='' as $$
declare target public.tarrus_character_sheets; affected uuid;
begin
  select * into target from public.tarrus_character_sheets where id=p_id;
  if not found or not tarrus_private.is_admin() then
    raise exception 'Administrator required' using errcode='42501';
  end if;
  perform tarrus_private.lock_campaign(target.campaign_id);
  update public.tarrus_character_sheets set archived_at=now(),updated_at=now(),version=version+1
    where id=p_id and archived_at is null;
  if not found then return; end if;
  for affected in
    select user_id from public.tarrus_campaign_members
      where campaign_id=target.campaign_id and revoked_at is null
        and (user_id=target.owner_id or role in ('owner','gm'))
    union select user_id from tarrus_private.ecosystem_admins
    order by 1
  loop
    perform tarrus_private.signal(affected);
  end loop;
end;
$$;
create function public.tarrus_archive_character(p_id uuid) returns void
language sql set search_path='' as $$ select tarrus_private.archive_character(p_id); $$;
revoke all on function tarrus_private.archive_character(uuid),public.tarrus_archive_character(uuid) from public,anon,authenticated;
grant execute on function tarrus_private.archive_character(uuid),public.tarrus_archive_character(uuid) to authenticated;

commit;
