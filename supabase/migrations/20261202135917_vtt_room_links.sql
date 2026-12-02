begin;

create table tarrus_private.vtt_room_links (
  room_id text primary key,
  campaign_id uuid not null references public.tarrus_campaigns(id) on delete restrict,
  linked_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now()
);

create index tarrus_vtt_rooms_by_campaign on tarrus_private.vtt_room_links(campaign_id);
alter table tarrus_private.vtt_room_links enable row level security;
revoke all on tarrus_private.vtt_room_links from public, anon, authenticated;

commit;
