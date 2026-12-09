# Koktem Park Hotel Booking System

- **Lecture day and time** — Thursday, 16:00–19:00
- **Group number** — 12
- **Group name** — [To confirm]
- **Team number** — 12 (pending confirmation)

### Team Members

| Student ID | GitHub Username | Role | My Contribution |
| --- | --- | --- | --- |
| 24B031838 | kenzhebayayala | Systems Analysis & Requirements | Implemented and documented simulated payment and room availability workflows, with regression tests. [Commit `7498937`](https://github.com/A1uaa/Hotel-Booking-System/commit/7498937248206bac17a90179e0f6e38255d23d5b) |
| 24B031663 | A1uaa | Data & Database | Rebuilt the ER diagram and documented SQLite relationships, booking overlap and payment-total triggers, and migration history. [Database design](docs/database.md), local commit `0469f5c`. |
| 24B031708 | erkebulan7 | Application & Development | **Assigned:** Application development, frontend–backend integration, and implementation of hotel booking workflows. |
| 25B032139 | kulimsire07 | Architecture & Security | Added the initial environment template, AI-use disclosure, project analysis, and seed guide. [Commit `5db0e2f`](https://github.com/A1uaa/Hotel-Booking-System/commit/5db0e2ffec5fd3e914708454ca378eaf8f92ed7b) |
| 24B0316662 | binur-lab | Testing & QA | **Assigned:** Functional and regression testing, defect reporting, and verification of guest and administrator workflows. |
| 24B050476 | aayareina | Analytics & Integration | **Assigned:** Dashboard analytics, reporting, system integration, and verification of operational statistics. |

## Project overview

Koktem Park Hotel is a multilingual web application for direct room booking and day-to-day hotel management. Guests use the public site and their account area. Authorized staff use the Angular staff portal and Django Admin for selected configuration tasks.

## Demonstration components

| Component | Status (Works / Partly / Missing) | What is implemented | Relevant source code |
| --- | --- | --- | --- |
| At least five functions | Works | Registration and sign-in, room discovery, booking with extras, simulated payments, booking history and cancellation, and Verified Stay reviews | [Guest routes](frontend/src/app/app.routes.ts) · [REST routes](backend/api/urls.py) · [Booking and payment services](backend/api/services.py) |
| Multi-language support | Works | English, Russian and Kazakh in the guest and Angular staff interfaces, with persisted account preferences | [Localization](frontend/src/app/core/i18n.ts) · [Staff translations](frontend/src/app/core/i18n-staff.ts) · [Preferences](frontend/src/app/core/member.ts) |
| Search and filtering | Works | Filter available rooms by date, guest count, room type and price, with a room-level availability calendar | [Room search](frontend/src/app/features/rooms.ts) · [Catalog API](backend/api/views.py) · [Calendar](frontend/src/app/shared/availability-calendar.ts) |
| Admin panel | Works | Staff authentication and permissions, dashboard, rooms, reservations, guests, front desk, payments, moderation, reports and Activity Log | [Staff routes](frontend/src/app/features/admin/admin.routes.ts) · [Staff API](backend/api/management_urls.py) · [Permissions](backend/api/management_permissions.py) |

These statuses describe the implemented workflows. The [verification report](docs/ui-review/README.md#проверка) and [use-case reference](docs/use-cases.md) record the available evidence.

## Repository structure and documentation

- [Source index](src/README.md) maps the root `src/` directory to the Angular and Django code in `frontend/` and `backend/`.
- [Inventory and demo guide](seed/README.md) explains the root `seed/` directory and the opt-in demo setup.
- [Project analysis](docs/analysis.md) covers the aim, objectives, competitor comparison, and SWOT.
- [ER diagram](docs/er.svg) and [database documentation](docs/database.md) cover the schema, constraints, triggers, and migrations.
- [Use-case diagram](docs/usecase.svg) and [use-case catalog](docs/use-cases.md) cover supported workflows and permissions.
- [Architecture diagram](docs/architecture.svg) and [architecture documentation](docs/architecture.md) explain the technology and how the tiers communicate.

## Local setup

Use Node.js 24 with npm and Python 3.13. Start from the repository root in PowerShell. The following versions were verified in the development workspace. See [Architecture and Technologies](docs/architecture.md#verified-development-versions) for declarations, lockfile versions, and additional tools.

| Tool or dependency | Verified version |
| --- | --- |
| Python | 3.13.0 |
| Django | 5.2.19 |
| Django REST Framework | 3.18.3 |
| SQLite | 3.45.3 through Python |
| Node.js and npm | 24.13.1 and 11.8.0 |
| Angular and Angular CLI | 21.2.26 and 21.2.29 |
| TypeScript | 5.9.3 |

### Local environment

For a new clone or an existing checkout without a root `.env`, run this once. The command generates a unique local signing key without displaying it.

```powershell
if (-not (Test-Path -LiteralPath .env)) {
    $hotelSecret = python -c "import secrets; print(secrets.token_urlsafe(64))"
    if ($LASTEXITCODE -ne 0 -or -not $hotelSecret) { throw "Could not generate a Django secret key." }
    $hotelConfig = (Get-Content -LiteralPath .env.example -Raw).Replace('DJANGO_SECRET_KEY=', "DJANGO_SECRET_KEY=$hotelSecret")
    Set-Content -LiteralPath .env -Value $hotelConfig -Encoding utf8
    Remove-Variable hotelSecret, hotelConfig
}
```

If you already have a root `.env`, keep your settings and update the five supported keys from the template. Supply a newly generated key if you used the previous development value. Django reads only the repository-root `.env`, and process environment variables override it. It accepts `true/false`, `1/0`, `yes/no` and `on/off` for `DJANGO_DEBUG`, regardless of case. Keep both dev URLs on `localhost` for session requests. Use comma-separated values for hosts and the two origin lists.

Outside local development, `DJANGO_DEBUG` defaults to false. Django requires a generated signing key and explicit allowed hosts, uses secure session and CSRF cookies, and defaults both origin lists to empty. SQLite and the Asia/Almaty timezone are configured in Django settings.

Keep `.env` local. The [environment template](.env.example) lists the supported configuration keys. Use the [demo setup](#demo-accounts-and-scenarios) for an isolated SQLite database.

### Backend

```powershell
Set-Location backend
if (-not (Test-Path -LiteralPath .\.venv\Scripts\python.exe)) { python -m venv .venv }
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe manage.py migrate
.\.venv\Scripts\python.exe manage.py seed_hotel
.\.venv\Scripts\python.exe manage.py runserver
```

Open [http://localhost:8000/api/health/](http://localhost:8000/api/health/) to check that the API returns `{"status": "ok"}`.

### Frontend

```powershell
Set-Location frontend
npm.cmd ci
npm.cmd start
```

Open [http://localhost:4200](http://localhost:4200). Django allows requests from this origin. Run `npm.cmd run build` from `frontend/` to check the production build.

Angular's default API URL is `http://localhost:8000/api/`. A custom build takes its API URL from the Angular CLI definition below. Run this optional command in PowerShell 7 from `frontend/`. Keep the trailing slash and configure Django's CORS and CSRF lists with the origin serving that build.

```powershell
node node_modules/@angular/cli/bin/ng.js build --define 'HOTEL_API_URL="https://hotel.example/api/"'
```

## Demo accounts and scenarios

For the assessed demo, follow the [isolated local demo instructions](seed/README.md#initialize-the-demo). Use `config.demo_settings` for migrations, inventory seed, demo initialization, and backend startup. This uses `backend/demo.sqlite3` and creates a synthetic guest and a permissioned staff user after you supply local passwords. The seeded bookings cover booking history, a simulated deposit, today's arrival and departure, and a stay eligible for Verified Stay feedback.

## Hotel database and Django Admin

Sign in at [http://localhost:8000/admin/](http://localhost:8000/admin/) to browse the hotel tables and manage users and groups. To grant hotel management access to a regular account, enable Staff status and assign the Admin group. The Guest group grants no Django Admin permissions.

Room and booking prices and payment amounts are in KZT. Booking dates use the Asia/Almaty time zone. Call `full_clean()` before saving bookings from Python code so the model can validate room capacity and reject past check-in dates for new bookings. Django Admin runs model validation through its forms.

The local SQLite database is `backend/db.sqlite3`. To inspect it through Django, open `manage.py shell` with the virtual environment's Python and query the models from `hotel.models`.

## REST API

See [the backend API reference](backend/API.md) for endpoints, examples, and Angular session and CSRF integration.

See [Architecture and Technologies](docs/architecture.md) for the system diagram, request flows, technology choices, and verified development versions.

## Customer website

The Angular site uses the live Django catalog, sessions, bookings, and contact API. Open `http://localhost:4200` after starting both servers. Keep both development URLs on `localhost`. Django's development CORS and CSRF settings allow Angular on port 4200.

```powershell
# In frontend/
npm.cmd run build
npm.cmd test -- --watch=false

# In backend/
.\.venv\Scripts\python.exe manage.py test
```

Django room photos take precedence when present. The bundled illustrative stock photos are kept in `frontend/public/photos/`, separate from Django media and SQLite. The contact page lists Almaty, Kazakhstan and labels the street address, phone, and email as unpublished.

Photo sources: [Hotel](https://images.unsplash.com/photo-1542314831-068cd1dbfeeb), [exterior](https://images.unsplash.com/photo-1564501049412-61c2a3083791), [standard room](https://images.unsplash.com/photo-1611892440504-42a792e24d32), [deluxe room](https://images.unsplash.com/photo-1618773928121-c32242e63f39), and [suite](https://images.unsplash.com/photo-1590490360182-c33d57733427).

## Ratings and feedback

The rooms page shows each room's average rating and review count. Room details show the distribution of star ratings and published feedback. To write a **Verified Stay** review, sign in and select your own checked-out booking for that room. Each eligible booking supports one review with a rating from 1 to 5 and an optional comment. Legacy reviews without a linked stay can still appear without the badge.

Authorized staff can hide, restore or delete reviews under **Reviews** in the staff portal. Public lists and aggregates exclude hidden reviews. Review submissions are limited to 10 per hour for a signed-in user. For targeted backend tests, run `manage.py test api.test_reviews`. See the [review workflow](docs/use-cases.md#4-submit-a-verified-stay-review-after-checkout) and [database migration history](docs/database.md#migration-history) for details.

## Extras

Guests tick optional extras (breakfast, parking, late check-out, airport transfer) next to the dates on the room page. Prices follow the level of the room: for example breakfast costs more in a Standard Room than in a Deluxe Room, and the Executive Suite includes breakfast, parking and late check-out for free. The estimate on the room page updates as boxes are ticked, and the server works out the final total. Staff change extras and their prices per room type in the Django admin under **Extras**. After pulling these changes run `manage.py migrate` and `manage.py seed_hotel` (the seed adds the extras and never overwrites existing ones).

## Languages

The guest site and staff portal share the EN, RU and KZ language selector. The header exposes it on wider screens, and the left navigation drawer exposes it at every size. The account preference takes priority when a session starts, followed by the browser's saved choice (`koktem.language`) and English. Language changes take effect immediately and authenticated changes also save to the profile.

The Angular dictionaries in `frontend/src/app/core/` supply the translated interface, with staff labels in `i18n-staff.ts`. Hotel dates use Asia/Almaty and prices are displayed in KZT. The content dictionary translates seeded room text, while custom descriptions and historical free text are displayed as stored.

## Payments

Guests choose how to pay on `/bookings/:id/payment`:

- **Card** - pays the whole balance now; the booking is confirmed at once.
- **Prepayment** - pays a 30% deposit by card now (`PREPAYMENT_PERCENT` in `backend/api/services.py`); the rest is due at the hotel.
- **Pay at the hotel (cash)** - the room is reserved and a `pending` payment is created; staff mark it received.

The gateway is simulated: `4242 4242 4242 4242` succeeds, `4000 0000 0000 0002` is declined. Only the last four digits are stored. Staff manage everything under **Payments** in the staff portal (mark cash received, refund, void) and can record money received from a reservation's detail panel. After pulling these changes run `manage.py migrate` (migration `0003` adds the payment method fields and a database trigger that stops paid payments from exceeding the booking total). Run `manage.py test api.test_payments` to check the payment rules.

## Custom staff dashboard

Start Django and Angular as shown above. Visit [Angular staff sign-in](http://localhost:4200/admin/login) to open the custom dashboard. The separate [Django Admin](http://localhost:8000/admin/) can provision staff accounts.

To create the first administrator, run from `backend/`:

```powershell
.\.venv\Scripts\python.exe manage.py createsuperuser
```

Supply a unique, nonblank email and choose a password at the prompt. The Angular sign-in uses the email. For a regular manager, create a Django user, enable **Staff status**, and assign the **Admin** group. The `seed_hotel` command gives that group the hotel management permissions and **Can view user** for guest management. Assign only the model permissions needed for restricted staff accounts.

See the [staff API reference](backend/API.md#hotel-management-api) for routes, permissions, status rules, and report definitions.

## Обновление личных кабинетов и событий

Добавлены /account/profile, favorites, bookings, reviews, payments, security, preferences и notifications. Администратор использует общие формы профиля в /admin/profile, /admin/security и /admin/preferences. Read-only журнал доступен в /admin/activity с permission hotel.view_auditlog.

Детальный отчёт, список изменённых файлов по ролям команды, API и сценарии ручной проверки находятся в [docs/IMPROVEMENTS.md](docs/IMPROVEMENTS.md).

Перед миграциями обновления создана локальная SQLite-копия в backend/backups/. Этот каталог исключён из Git. Старые отзывы сохранены без Verified Stay, если подтверждённая связь с завершённым бронированием отсутствует.
