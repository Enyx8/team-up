# AGENTS.md — Dream-Team

> Инструкции для AI-агентов (Codex, Claude Code, Cursor и т.п.), работающих в этом репозитории.
> Пункты с пометкой **TODO** — решения, которые команда ещё не приняла. Не выдумывай их, спроси или предложи варианты.

## О проекте

**Dream-Team** — сайт для поиска команды на хакатон среди студентов.

Что умеет (целевая функциональность):
- Просмотр анкет студентов, которые ищут команду: стек, университет, курс, о себе, статус.
- Публикация запроса команды: «нужно N человек с таким-то стеком/ролью».
- Связь с автором анкеты/запроса (кнопка «Написать» / «Познакомиться»).
- Регистрация и вход (отдельные действия: «Войти» и «Зарегистрироваться»).

Язык интерфейса: **русский**.

Каталог — **GET /listings** (`src/api/listings.ts`). Справочники фильтра и формы — `src/data/catalogOptions.ts`. Вход — `src/api/auth.ts`. Создание анкеты — `POST /listings` (нужен JWT). «Откликнуться» / «Позвать в команду» — тосты, переписки нет.

Сейчас (ноябрь 2026):
- Каталог, регистрация, вход и публикация анкеты ходят в API и Postgres. Демо-список анкет на фронте не используется.
- В API есть пользователи и JWT (`backend/auth.py`, `backend/config.py`). Создание/правка/удаление анкеты — только автор (Bearer). Список анкет публичный.
- JSON каталога уже с именем, вузом, навыками, слотами и GitHub (`listing_catalog.py`).

## Команда и зоны ответственности

| Человек | Зона |
| --- | --- |
| Автор проекта (Игорь) | Frontend |
| Илья | Backend |
| Данил | Backend |
| Бахтияр | База данных |

Правила для агента:
- Работай только в зоне, которую просит пользователь. Не переписывай чужие части без явной просьбы.
- Контракт между frontend и backend (эндпоинты, формат JSON) — общий. Меняешь его — явно напиши об этом в описании PR, чтобы остальные поправили свои части.
- Изменения схемы БД — только через миграции в `database/migrations/`. Не «чинь» схему правкой ORM в обход SQL.
- Источник правды по таблицам — SQL-миграции. `backend/models.py` сейчас с ними совпадает (вуз, `telegram`, `listing_status`, `skill_id`). Новую колонку сначала добавляй миграцией, потом в модель.

## Стек

- Frontend: **React 19 + TypeScript + Vite** (папка `frontend/`)
- Backend: **FastAPI + SQLAlchemy + Pydantic** (папка `backend/`)
- БД: **PostgreSQL 16** (локально в Docker через `docker-compose.yml`; образ `postgres:16-alpine`)
- Контейнеризация: **Docker Compose** (пока поднимает только БД)

## База данных и локальное окружение (Docker)

Для локальной разработки развёрнут контейнер с PostgreSQL:

- **Конфигурация**: в корне проекта лежат `docker-compose.yml` и `.env.example`.
- **Безопасность**: реальный файл `.env` внесён в `.gitignore` и **никогда не коммитится**.
- **Контейнер**: имя `dream_team_db`, образ `postgres:16-alpine`, том данных `pgdata`, healthcheck (`pg_isready`).
- **База и пользователь**: БД `dream_team_db`, пользователь `postgres`.
- **Порты**: привязка `127.0.0.1:5433:5432`. На хосте порт **`5433`**, потому что `5432` может быть занят локальным PostgreSQL / pgAdmin. База открыта только для `127.0.0.1`.
- **Первый запуск контейнера**: папка `database/migrations/` смонтирована в `/docker-entrypoint-initdb.d`, SQL выполняется при инициализации пустого тома.
- **Повторное применение** на уже существующей базе: `database/migrate.sh` (ведёт таблицу `schema_migrations`). Скрипт по умолчанию ходит на `localhost:5432` — для Docker-БД передай `DB_PORT=5433`.

### Команды для запуска

```powershell
Copy-Item .env.example .env     # затем указать свой пароль POSTGRES_PASSWORD
docker compose up -d            # запуск контейнера в фоне
docker compose ps               # проверка: статус должен быть (healthy)
```

`.env.example` содержит переменные Docker и строку для бэкенда:

```
POSTGRES_DB=dream_team_db
POSTGRES_USER=postgres
POSTGRES_PASSWORD=change_me
DATA_BASE_URL=postgresql+psycopg://postgres:password@127.0.0.1:5433/dream_team_db
SECRET_KEY=change_me_to_a_long_random_string
```

`backend/database.py` читает `DATA_BASE_URL` (если строки нет — собирает URL из `POSTGRES_PASSWORD` и порта 5433). `backend/config.py` читает **корневой** `.env`: обязателен `SECRET_KEY`. Пароль в `DATA_BASE_URL` и `POSTGRES_PASSWORD` в примере разные (`password` и `change_me`). В своём `.env` поставь один пароль в оба места. URL: `postgresql+psycopg://`, порт **5433**. JWT живёт `access_token_expire_minutes` минут (сейчас 10).

### Подключение (для Backend и GUI-клиентов)

- **Строка подключения**:
  `postgresql://postgres:<пароль_из_.env>@localhost:5433/dream_team_db`
- **Параметры для pgAdmin / DBeaver**:
  - Host: `127.0.0.1` (или `localhost`)
  - Port: `5433` (не 5432!)
  - Username: `postgres`
  - Maintenance database: `dream_team_db`
  - Password: пароль из вашего локального `.env`

### Схема (миграции)

Файлы в `database/migrations/`, порядок по номеру:

| Файл | Что создаёт |
| --- | --- |
| `001_create_universities.sql` | `universities` (`id`, `name`, `city`) |
| `002_create_extensions.sql` | расширение `pgcrypto` (для `gen_random_uuid()`) |
| `003_create_skills.sql` | `skills` (`id`, `name`, `category`) |
| `004_create_users.sql` | `users` (UUID, email, `password_hash`, ФИО, вуз, курс 1–6, telegram, цвет аватара; GitHub — в `012`) |
| `005_create_listings.sql` | enum-типы + таблица `listings` |
| `006_create_user_skills.sql` | M2M пользователь ↔ навык |
| `007_create_listing_skills.sql` | M2M анкета ↔ навык |
| `008_create_listing_roles.sql` | роли в запросе команды (`role_focus`, `slots_needed`) |
| `009_create_messages.sql` | личные сообщения (отправитель, получатель, опционально анкета) |
| `010_seed_users.sql` | тестовые вузы (ИТМО, СПбГУ, Бауманка), навыки и 5 пользователей. Хэш пароля в сиде — заглушка, им нельзя войти |
| `011_seed_frontend_data.sql` | вузы и навыки под демо-каталог, 8 студентов и 2 авторов команд, их анкеты, навыки анкет и слоты ролей. Повторный email не перезаписывает строку из `010` |
| `012_add_github_to_users.sql` | `users.github_url` — личный GitHub |
| `013_add_github_to_listings.sql` | `listings.github_url` — репозиторий проекта у анкеты |
| `014_seed_github_urls.sql` | демо-ссылки GitHub у части студентов и команд |
| `015_seed_popular_skills.sql` | схлопывает дубли имён, `UNIQUE(name)`, сид ~77 навыков (языки, фронт, бэк, мобайл, БД, ML, DevOps, дизайн, QA). Имена = `STACK_GROUPS` |
| `016_seed_spbguap.sql` | вуз `СПбГУАП` (Санкт-Петербург). Имя = `UNIVERSITY_OPTIONS` |

Enum-типы в БД:

- `listing_type`: `seeking_team`, `seeking_members`
- `listing_format`: `online`, `offline`
- `listing_status`: `active`, `closed`
- `role_focus`: `backend`, `frontend`, `fullstack`, `mobile`, `ml`, `data`, `devops`, `qa`, `design`, `pm`

Пароли в таблице `users` хранятся только как `password_hash`.

## Backend

Код в `backend/`:

- `main.py` — приложение, CORS, health, обработчики ошибок. Эндпоинты анкет сюда не писать: они в роутерах.
- `routers/listings.py` — CRUD анкет. Создание/правка/удаление требуют JWT (`CurrentUser`).
- `routers/users.py` — регистрация, токен, `GET /users`, `GET /users/me`, анкеты автора, PATCH/DELETE своего пользователя.
- `auth.py` — хеш пароля (pwdlib/argon2), JWT.
- `config.py` — `SECRET_KEY`, алгоритм, срок токена; `.env` из корня репозитория.
- `database.py` — engine/session, URL из `DATA_BASE_URL`.
- `listing_catalog.py` — сборка JSON карточки (имя, вуз, навыки, слоты, GitHub).
- `models.py` — ORM всех таблиц схемы.
- `schemas.py` — пользователи, `Token`, `ListingCreate`, `ListingResponse`, `ListingCatalogResponse`, обновления анкеты.
- `requirements.txt` — FastAPI, SQLAlchemy, psycopg, pydantic, python-dotenv, uvicorn, PyJWT, pwdlib и др.

CORS: `http://localhost:5173` и `http://127.0.0.1:8000`. Префикса `/api` нет. `GET /listings` без токена. Писать и менять анкету — только автор с Bearer.

### Эндпоинты

| Метод | Путь | Назначение |
| --- | --- | --- |
| GET | `/`, `/health` | `{ "health": "ok" }` |
| GET | `/listings` | список активных анкет (каталог, без токена) |
| GET | `/listings/{listing_id}` | одна анкета, UUID |
| POST | `/listings` | создать, `201`, **нужен JWT**. Ответ — `ListingCatalogResponse` |
| PUT / PATCH / DELETE | `/listings/{listing_id}` | правка/удаление автором или администратором (JWT) |
| POST | `/users` | регистрация, `201` |
| POST | `/users/token` | вход, form `username`=email, `password`; ответ JWT |
| GET | `/users` | список публичных профилей |
| GET | `/users/me` | текущий пользователь (JWT), включает `is_admin` из таблицы `admins` |
| GET | `/dashboard/category` | администратор: количество связей навыков по категориям |
| GET | `/dashboard/{category}` | администратор: количество профилей с каждым навыком в категории |
| GET | `/users/{user_id}` | публичный профиль |
| GET | `/users/{user_id}/listings` | анкеты автора. Нет пользователя — `404` |
| PATCH / DELETE | `/users/{user_id}` | свой аккаунт или администратор (JWT); PATCH поддерживает `telegram` |

`DELETE /users/{user_id}` необратимо удаляет пользователя и связанные с ним анкеты. Администратор запускает это действие из полной карточки автора.

Тело создания анкеты (`ListingCreate`):

```
type, role_focus, bio, format, github_url, skills[], slots_needed, full_name, university
```

`author_id`, `status`, `hackathons_count` клиент не присылает: автор из токена, статус `active`, хакатоны `0`. `skills` — имена из таблицы `skills` (хотя бы один). `university` — имя вуза из справочника, пишется в `users.university_id`. `full_name` обновляет автора. `github_url`: у `seeking_members` — колонка анкеты, у `seeking_team` — `users.github_url`. `slots_needed` — только для команды (`listing_roles`).

Полная правка `PUT /listings/{id}` принимает **те же поля**, что создание (`ListingUpdateFull` = `ListingCreate`), и реально пересобирает `listing_skills` и `listing_roles`, обновляет имя/вуз/GitHub автора. Ответ — `ListingCatalogResponse` (не `ListingResponse`). `status` и `hackathons_count` правка не меняет. После сохранения фронт перечитывает `GET /listings`, `GET /users/{id}/listings` и `GET /users/me`.

Каталог (`ListingCatalogResponse`) дополнительно: `id`, `author_id`, `created_at`, `name`, `university`, `course`, `avatar_color`, `skills`, `slots_needed`, `author_github_url`, `author_telegram`, `github_url`.

- `type`: `seeking_team` (студент) \| `seeking_members` (команда)
- `role_focus`: enum или `null` (для команды при создании лучше указать)
- `format`: `online` \| `offline`

Сообщения (`messages`) в API нет.

## Контракт frontend ↔ backend (важно)

Каталог и формы уже маппятся на API. Не возвращай демо-каталог и не ломай UUID/`person`↔`seeking_team` без задачи. Меняешь JSON или эндпоинт — напиши в PR.

| На экране | API / БД |
| --- | --- |
| `Listing.id` string (UUID) | UUID |
| `person` / `team` | `seeking_team` / `seeking_members` |
| фильтр «Гибрид» | в БД только `online` / `offline`; в форме создания гибрида нет |
| роль из `ROLE_OPTIONS` | enum `role_focus` |
| стек кнопками (`STACK_GROUPS` + логотип) | `skills.name` + `listing_skills`; картинки **не** в БД |
| вуз строкой | `universities.name` → `users.university_id` |
| имя на карточке | `users.full_name` |
| GitHub студента | `users.github_url` → каталог `author_github_url` |
| GitHub команды | `listings.github_url` |

## Дизайн (frontend)

Живой интерфейс — одностраничный React-каталог в палитре коралл / жёлтый / голубой / синий на светлом фоне. Фиолетовую палитру paper/purple/lime и тёмную cream/teal/slate не возвращать, пока Игорь отдельно не попросит.

Черновые HTML-макеты: `frontend/sketches/header.html`, кабинет — `frontend/sketches/cabinet.html` (дашборд с боковым меню; не подключать в `App.tsx`). Источник правды для сайта — компоненты в `src/`, не эти файлы. Скиллы агентов: `.cursor/skills/` (`frontend-design`, `anti-slop`). Если они спорят с этим файлом, для Dream-Team побеждает этот файл и просьба Игоря в чате. `anti-slop` держит живые токены из `src/index.css` (коралл / жёлтый / голубой, Sofia Sans). Фиолетовую палитру paper/purple/lime и Inter не возвращать.

Агент по дизайну:
- По задаче на вёрстку работает только в `frontend/`. Не трогает `backend/`, `database/`, `docker-compose.yml`, пока об этом не попросили.
- Каталог уже с API — не отключай его и не подсовывай старый `demoListings`.
- Не выдумывай поля, которых нет в схеме (город на карточке, рейтинг, дедлайн, «победитель хакатона»).
- Язык интерфейса — русский. Стили — в `src/index.css`. `src/App.css` не заполнять.
- Углы карточек и кнопок небольшие (около 8–10px), не капсулы на весь прямоугольник. Круглыми остаются только значок у «Войти» и точка формата.
- После правок вёрстки проверь десктоп (>980px), планшет (701–980px) и мобильный (≤700px).

### Что на экране сейчас

Роутера нет. Состояние в `src/App.tsx`. Hero, TrustStrip и Footer в папке есть, но **не подключены** — не возвращай их без просьбы.

Сверху вниз:
- **Шапка** (`Header.tsx`). Заголовок `dream` с голубой чертой, наклонная черта, `team` на жёлтой плашке с синей тенью. Справа: «Войти», «Зарегистрироваться», «Создать анкету». Под заголовком две кнопки режима. Фон шапки полупрозрачный и растворяется в страницу градиентом, без жёсткой линии. Подписи «Студенты ищут команду…» нет.
- **Каталог** (`DiscoverPage.tsx` + `Filters.tsx`). Поиск, счётчик, сортировка (новые / опыт / имя), кнопка «Стек технологий», формат (Все / Онлайн / Очно / Гибрид), вуз. Сетки: 3 / 2 / 1 колонка.
- **Карточка** (`ListingCard.tsx`) короткая, **без аватара и без фото**: имя, формат, вуз и курс, роль или проект, до трёх навыков и «+N», описание до 4 строк, бейдж, кнопка действия, закладка. Клик по карточке открывает полную анкету. Администратор видит вместо кнопки контакта «Редактировать» и «Удалить»; обычный пользователь видит действия контакта.
- **Полная анкета** — `<dialog>` в `ListingCard.tsx`. Сверху фон `public/profile-header.jpg`, в центре круга слот аватарки с инициалами. Дальше имя, вуз и курс, роль, Telegram автора (если указан), GitHub (у студента — личный из `users`, у команды — репозиторий из `listings`, если есть), весь стек, «О себе», «Достижения» с текстом «пока нет, но скоро точно буду». У команды ниже — строка бейджа («Нужен 1 участник» и т.п.). У студента этой строки нет. Администратор может удалить аккаунт автора с подтверждением; действие удаляет и его анкеты. Поля `experience` на экран не выводить. Окно само прокручивается, полоса скрыта (`scrollbar-width: none`). Пока диалог открыт, у `document.body` стоит `overflow: hidden`; после закрытия скролл страницы возвращается.
- **Стек** — `<dialog>` в `Filters.tsx` и те же группы в `CreateListingModal`. Список: `src/data/catalogOptions.ts` → `STACK_GROUPS`. Имена **байт в байт** совпадают с `skills.name` (миграция `015`). На чипе и на теге карточки — `StackIcon` (`src/components/StackIcon.tsx`): файл из `public/stack-icons/`, соответствие имя→файл в `src/data/stackIcons.ts`. Логотипы **не** хранятся в PostgreSQL. Цветные SVG/PNG языков, фреймворков, БД и части DevOps — из [bablubambal/All_logo_and_pictures](https://github.com/bablubambal/All_logo_and_pictures) (только картинки, без архивов). Чего там нет (Next.js, FastAPI, Figma, PyTorch, Playwright и т.п.) — Simple Icons. Нет бренда (MATLAB, CI/CD, Product, UX/UI, NLP…) — `generic.svg`. Выбор нескольких навыков → `filters.stacks`. Фильтр — «хотя бы один из выбранных».
- **Вход и регистрация** — `AuthDialog.tsx` ходит в API: `POST /users` (имя, email, пароль ≥ 8, GitHub по желанию) и `POST /users/token` (email как username). Пароль на клиенте не хранится. После успеха JWT и имя лежат в `localStorage`. В шапке у вошедшего: «Мой кабинет», «Выйти». При загрузке страницы профиль сверяется с `GET /users/me`.
- **Кабинет** — отдельный экран (`pages/CabinetPage.tsx`), не диалог. Кнопка «Мой кабинет». Заголовок и вкладки по центру. Профиль: баннер `profile-header.jpg`, круглый аватар с инициалами, имя, Telegram с возможностью добавить/изменить, чипы вуз/курс/email, счётчики анкет/откликов/приглашений/закладок. Рядом с именем показывается `Admin`, только если `GET /users/me` вернул `is_admin: true`; клиент не определяет права самостоятельно. Вкладки: профиль, мои анкеты (`GET /users/{id}/listings`), сохранённые, отклики и приглашения. У своих анкет на карточке и в полной анкете есть «Редактировать». Заявок в API нет: исходящие отклики/приглашения только на этом компьютере; входящие — честный пустой текст. Переписки нет. Логотип ведёт в каталог; «Найти команду» / «Ищу людей» тоже возвращают в каталог.
- **Dashboard** — зелёная кнопка перед «Мой кабинет», только для `is_admin: true`. `pages/DashboardPage.tsx` получает данные через `GET /dashboard/category` и `GET /dashboard/{category}` с Bearer-токеном. API считает связи навыков с профилями, не количество анкет.
- **Создать анкету** — `CreateListingModal.tsx` требует входа. `POST /listings` (JWT): тип, роль из enum, bio, формат online/offline, skills по именам, для команды `slots_needed` и `listings.github_url`, для студента GitHub пишется в `users`. Имя и вуз обновляют автора. После успеха каталог перечитывается. Гибрид в этой форме нет. Тот же компонент в режиме правки открывается из кабинета: поля предзаполнены (тип, имя, роль, вуз, стек, формат, GitHub, слоты), сохранение — `PUT /listings/{id}`, после успеха обновляются каталог, анкеты автора и профиль в шапке.
- **Тосты** справа снизу. «Откликнуться», «Позвать в команду» и закладки — тосты. Закладки и исходящие отклики/приглашения помнит `localStorage` (`src/localStore.ts`).

Режимы шапки (не перепутать):

| Кнопка | `DiscoverView` | Какие карточки |
| --- | --- | --- |
| Найти команду | `teams` | `kind: 'team'` |
| Ищу людей | `people` | `kind: 'person'` |

По умолчанию открыт «Найти команду». В форме создания анкеты смысл другой: «Ищу команду» = автор-студент (`person`), «Ищу людей» = запрос команды (`team`).

Фон страницы — `public/page-background.jpg`, `background-size: cover`, `background-attachment: fixed`. Карточки и кнопки поверх него белые.

Чего в вёрстке ещё нет как настоящего продукта: переписка и заявки на сервере. Не рисуй чат готовым, пока Игорь не попросит.

### Что можно обещать данными

На карточке сейчас с API:

- человек: имя, вуз, курс (если задан), личный GitHub;
- анкета: тип, роль из enum, `bio`, формат `online`/`offline`, навыки из справочника;
- команда: `slots_needed` (бейдж «Нужен N участник»), репозиторий `listings.github_url` если есть.

Email и telegram в каталоге на экран не выводятся. Фильтр «Гибрид» в каталоге есть, в базе и в форме создания — нет. Не добавляй город, рейтинг, дедлайн хакатона.

### Где лежит интерфейс

Клиент в папке `frontend/`:

- `src/App.tsx` — каталог или кабинет, фильтры, сессия (`loginName` + `me` + токен), модалка создания, тосты. Анкеты с API через `fetchListings`. Auth: `src/api/auth.ts`.
- `src/index.css` — единственные стили. Токены: `--coral #f78888`, `--sun #f3d250`, `--paper #ececec`, `--sky #90ccf4`, `--blue #5da2d5`, `--ink #12344c`, `--card #ffffff`.
- `index.html` — шрифт **Sofia Sans**. `src/App.css` пустой, его не заполнять.
- `public/page-background.jpg` — фон страницы. `public/profile-header.jpg` — шапка открытой анкеты (картинка целиком, без `object-fit: cover`); в круге слот аватарки с инициалами.
- `public/stack-icons/` — логотипы стека; карта имён в `src/data/stackIcons.ts`.
- `src/data/catalogOptions.ts` — `STACK_GROUPS`, вузы, роли, форматы (не каталог анкет).
- На экране: `Header.tsx`, `AuthDialog.tsx`, `Filters.tsx`, `pages/DiscoverPage.tsx`, `pages/CabinetPage.tsx`, `ListingCard.tsx`, `CreateListingModal.tsx`, `ToastRegion.tsx`, `StackIcon.tsx`.
- Есть в папке, но не подключены: `Hero.tsx`, `TrustStrip.tsx`, `Footer.tsx`.
- `FiltersState.stacks` — `string[]`. `Listing.experience` — только для сортировки, в текст анкеты не выводить.
- Адаптив: >980px — 3 колонки, 701–980px — 2, ≤700px — 1 колонка и шапка столбиком.


## Git и workflow

- Один проект в двух репозиториях: `Brostall/Dream-Team` ветка **`mega-sliv`**, `Enyx8/team-up` ветка **`main`**. В `Dream-Team` в `main` не коммитить напрямую.

## Деплой

Цель команды: чтобы любая новая фича могла быть выкачена сразу после мерджа.

Обсуждалась связка GitHub + Docker (+ возможно Kubernetes). Решение **TODO**. Ориентир для агента:
- Общий `Dockerfile` хранится в репозитории (а не передаётся файлом вручную), вместе с `docker-compose.yml` для локального запуска.
- Сейчас в репозитории есть `docker-compose.yml` только для PostgreSQL. Dockerfile приложения ещё не заведён.

## Чего не делать

- Не коммить секреты, `.env`, ключи и пароли. Используй `.env.example`.
- Не хранить пароли в открытом виде (только хэш).
- Не менять палитру и общий стиль без запроса. Текущая палитра — коралл, жёлтый, голубой, синий и фон `page-background.jpg`. Фиолетовый paper/purple/lime и тёмную cream/teal/slate не возвращать, пока Игорь отдельно не попросил.
- Не править `backend/` и `database/` в задаче только на вёрстку. Фронт уже вызывает API каталога, входа и создания анкеты — не отключай это.
- Не добавлять тяжёлые зависимости ради мелочей.
- Не выдумывать факты о проекте: если информации нет — спроси.
- Не возвращать числовые id анкет и свободную роль в форме создания.

## Как отвечать пользователю

- Пиши по-русски.
- Автор — студент, объясняй неочевидные решения коротко и по делу.
- Если пользователь ошибается — скажи об этом прямо и предложи, как исправить.
- Если не уверен — так и скажи, не придумывай.
