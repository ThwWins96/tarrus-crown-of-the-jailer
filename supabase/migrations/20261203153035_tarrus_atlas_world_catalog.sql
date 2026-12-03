begin;

create table public.tarrus_atlas_world_catalog (
  name text primary key check (length(trim(name)) > 0),
  kind text not null check (kind in ('world', 'continent', 'state', 'sea', 'ocean', 'strait', 'region', 'city')),
  parent_name text references public.tarrus_atlas_world_catalog(name) on update cascade,
  publication_status text not null default 'draft' check (publication_status in ('draft', 'published')),
  check ((kind = 'world') = (parent_name is null)),
  check (name is distinct from parent_name)
);

create index tarrus_atlas_world_catalog_parent_idx on public.tarrus_atlas_world_catalog (parent_name);
alter table public.tarrus_atlas_world_catalog enable row level security;
revoke all on public.tarrus_atlas_world_catalog from public, anon, authenticated;
grant select on public.tarrus_atlas_world_catalog to anon, authenticated;

create policy tarrus_atlas_read_published on public.tarrus_atlas_world_catalog
  for select to anon, authenticated using (publication_status = 'published');

create policy tarrus_atlas_admin_read_drafts on public.tarrus_atlas_world_catalog
  for select to authenticated using ((select tarrus_private.is_admin()));

insert into public.tarrus_atlas_world_catalog (name, kind, parent_name, publication_status)
values
  ('Таррус', 'world', null, 'published'),
  ('Вальден', 'continent', 'Таррус', 'published'),
  ('Королевство Остмарк', 'state', 'Вальден', 'published'),
  ('Империя Вестгард', 'state', 'Вальден', 'published'),
  ('Священный Престол Соларии', 'state', 'Вальден', 'published'),
  ('Вольная Лига Рейнмарка', 'state', 'Вальден', 'published'),
  ('Великое Княжество Бранден', 'state', 'Вальден', 'published'),
  ('Герцогство Валуа-дель-Мар', 'state', 'Вальден', 'published'),
  ('Скагерра', 'continent', 'Таррус', 'published'),
  ('Конунгство Хальвдан', 'state', 'Скагерра', 'published'),
  ('Подгорный Союз Каз-Дурна', 'state', 'Скагерра', 'published'),
  ('Ярлство Свартхейм', 'state', 'Скагерра', 'published'),
  ('Торговая Марка Нордхавен', 'state', 'Скагерра', 'published'),
  ('Княжество Валгард', 'state', 'Скагерра', 'published'),
  ('Аскалон', 'continent', 'Таррус', 'published'),
  ('Султанат Аль-Кадир', 'state', 'Аскалон', 'published'),
  ('Ханство Тархан-Орда', 'state', 'Аскалон', 'published'),
  ('Серебряная Республика Миралья', 'state', 'Аскалон', 'published'),
  ('Эмират Захара', 'state', 'Аскалон', 'published'),
  ('Вольный Берег Корсаров', 'state', 'Аскалон', 'published'),
  ('Морвейн', 'continent', 'Таррус', 'published'),
  ('Королевство Эринмор', 'state', 'Морвейн', 'published'),
  ('Герцогство Грейвмир', 'state', 'Морвейн', 'published'),
  ('Колониальная Марка Сент-Клер', 'state', 'Морвейн', 'published'),
  ('Союз Племён Древней Чащи', 'state', 'Морвейн', 'published'),
  ('Владычество Туманных Островов', 'state', 'Морвейн', 'published'),
  ('Пепельное море', 'sea', 'Таррус', 'published'),
  ('Студёное (Железное) море', 'sea', 'Таррус', 'published'),
  ('Море Туманов', 'sea', 'Таррус', 'published'),
  ('Полуденное (Солёное) море', 'sea', 'Таррус', 'published'),
  ('Седой океан', 'ocean', 'Таррус', 'published'),
  ('Ледяной океан', 'ocean', 'Таррус', 'published'),
  ('Немой океан', 'ocean', 'Таррус', 'published'),
  ('Змеиный пролив', 'strait', 'Таррус', 'published'),
  ('Волчий пролив', 'strait', 'Таррус', 'published'),
  ('Графство Вереск', 'region', 'Королевство Остмарк', 'draft'),
  ('Брокенбург', 'city', 'Графство Вереск', 'draft');

commit;
