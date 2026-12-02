# Текущая и предлагаемая структура данных

## Подтверждённая production-схема

Supabase ambertrail, ref vqzrpgizpzcxmqlmxgod, eu-central-1, ACTIVE_HEALTHY, PostgreSQL 17.12.0.002. Снимок 2026-12-02, metadata API и SQL в READ ONLY. Все перечисленные таблицы в public. Приложенческой схемы ambertrail нет.

| Таблица | Столбцы и ключи | Объём по list_tables |
|---|---|---:|
| "Account" | id text PK, email text UNIQUE, password text (хеш по коду), name text, createdAt timestamp | 1 |
| "Room" | id text PK, ownerId text FK Account и индекс, name text, archived bool, revision int, state jsonb, createdAt/updatedAt timestamp | 1 |
| "Session" | hash text PK, accountId/roomId/memberId nullable text без FK, expiresAt timestamp с индексом | 6 |
| "Receipt" | составной PK roomId/memberId/id (text), revision int, error nullable text, createdAt timestamp | 245 |
| "Character" | id text PK, accountId text FK и индекс (ON DELETE CASCADE по Prisma), data jsonb, updatedAt timestamp | 0 |
| _prisma_migrations | id varchar PK, checksum/migration_name varchar, logs text, started_at/finished_at/rolled_back_at timestamptz, applied_steps_count int | 3 |

Room.state содержит верхние ключи activeId, assets, combat, cover, draftRolls, invite, members, messages, scenes, settings. assets, members и scenes — массивы. Значения, персональные данные и сессионные хеши не выгружались. Отдельный подсчёт дал 0 в auth.users и 6 непросроченных Session. В Supabase Storage есть приватный ambertrail-assets. В pg_policies для public, storage и realtime нет записей. RLS включён на всех шести public-таблицах. Для этих таблиц в проверенных CRUD-grants обнаружен service_role, без соответствующих прямых выдач PUBLIC/anon/authenticated. В pg_publication_tables нет таблиц для supabase_realtime. Это метаданные, тесты под клиентскими ролями ещё нужны.

Prisma-история совпала по именам с репозиторием: 20261112000000_init, 20261112010000_command_outcome, 20261112020000_character_catalog. Все три завершены без отметки rollback. Перед любой миграцией сравнить checksum, grants, runtime DB role, search_path и ownership. Различие RLS и Prisma DDL отдельно закрепить в управляемом baseline.

## Предложение для проектирования после аудита

| Домен | Предлагаемый контракт | Совместимость |
|---|---|---|
| Идентичность | auth.users как общий UUID, profiles, кампании, участники, приглашения и роли по членству | Связь legacy Account с Auth через проверенное владение; Room.state.members остаётся источником гостевых назначений до отдельного переноса |
| Персонаж | Один постоянный UUID, владелец, кампания, версия, JSONB для авторских полей, история и минимальная проекция для VTT | Сопоставить с существующим Character; при отдельной канонической записи legacy использовать только как совместимый источник импорта или проекцию |
| VTT | Явная ссылка токена на UUID персонажа и режим оригинала/копии; положение и сцены остаются в Room.state | Транзакционно менять авторитетные поля; старая версия приложения видит совместимый snapshot |
| Доступ | RLS и grants по членству и роли, серверные транзакции для привилегированных операций, закрытый namespace или отдельные защищённые строки для секретов | Существующие фильтры VTT сохраняются; минимальный DTO по аудитории, приватные каналы и ACL Storage |
| Мир и игровые системы | Поэтапно уточнять таблицы из §5 MASTER_SPEC, кампанию проверять через FK или защищённого родителя | Переиспользовать сущности после инвентаризации и не вводить второй источник истины |

До DDL определить точные имена и владение миграциями, уникальность связей, FK, индексы политик, ограничения, версионирование, идемпотентность и откат. Проверить бэкап PostgreSQL (схема, данные, роли в допустимом объёме), объекты Storage отдельной копией, и восстановление роли/политик, JSON и медиа в изолированной среде.

## Схема этапа 1 в production

`supabase/migrations/20261202125849_shared_campaigns.sql` содержит одну добавочную транзакцию. Она применена 2026-12-02. Срез выше описывает прежние таблицы VTT, которые продолжают работать.

| Объект | Назначение |
|---|---|
| `public.tarrus_profiles` | Один профиль на `auth.users.id`; чтение и создание только для себя |
| `public.tarrus_campaigns` | Постоянный UUID и название; чтение только активному участнику |
| `public.tarrus_campaign_members` | Составной ключ кампании и UUID пользователя, пять ролей, один владелец, отметка отзыва |
| `public.tarrus_campaign_feed` | Персональный счётчик ревизии; RLS ограничивает получателя. Единственная новая таблица в `supabase_realtime` |
| `tarrus_private.invites` | UUID, SHA-256 кода, кампания, срок и остаток использований; выдаются роли игрока и наблюдателя |
| `tarrus_private.legacy_accounts` | Уникальная пара UUID Auth и ID существующего Account, время привязки. VTT проверяет существование legacy-аккаунта под действующей сессией. Таблица не зависит от физической схемы Prisma |

Записи кампаний, ролей и приглашений идут через RPC с проверкой `auth.uid()`. Повышение роли, отзыв и восстановление выполняет владелец. Операции с приглашением и участниками сериализуются на строке кампании. Отметка отзыва блокирует повторный вход по старому коду, пока владелец не восстановит доступ. Записи с секретными кодами, полным состоянием комнаты и токенами в публикацию не входят.
