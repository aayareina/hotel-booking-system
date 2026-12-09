# Koktem Park Hotel — Architecture and Technologies

## Group Report Section 4

Koktem Park Hotel uses a **three-tier web architecture** for one hotel. The presentation tier is an Angular single-page application that runs in the browser and serves both guests and staff. The application tier is a single Django backend that exposes a REST API through Django REST Framework and enforces security and hotel business rules. The data tier uses the Django ORM to read and write a local SQLite database. SQLite runs in the backend process, so the three tiers describe logical responsibilities rather than three separate servers. The development frontend uses port **4200** and the backend uses port **8000**, both on `localhost`. Card payments and refunds are simulated.

![Three-tier architecture showing the browser, Angular, Django and SQLite](architecture.png)

[High-resolution PNG](architecture.png) · [Scalable SVG](architecture.svg) · [Editable diagrams.net source](architecture.drawio)

*Figure 4.1. Three-tier architecture of the Koktem Park Hotel Booking System.* The diagram fits at 170 mm wide on a portrait A4 page.

### Technology table

The third column explains each technology’s suitability for this project.

| Technology | Used for | Why we chose it |
| --- | --- | --- |
| Angular | Guest website, staff portal, routing, reactive forms and HTTP requests | Lets related guest and staff screens share navigation, forms and API services in one application. |
| TypeScript | Components, services and request and response types | Static checks catch changes that break the types used by multiple screens. |
| HTML | Templates for forms, listings, tables and navigation | Semantic elements provide structure and built-in browser interaction. |
| SCSS and Sass | Shared styling, page layouts and responsive rules | Supports reuse of style variables and rules across guest and staff views. |
| Python | Django backend, booking and payment calculations, migrations and tests | Supports readable domain logic and decimal arithmetic for KZT amounts. |
| Django | Settings, sessions, user permissions, Django Admin and the backend lifecycle | Provides established authentication and administration components that reduce custom infrastructure for a small project. |
| Django REST Framework | REST views, serializers, permissions and JSON rendering | Gives the Angular client a consistent interface for resource data, validation errors and access checks. |
| Django ORM and migrations | Relational models, queries, transactions and versioned schema changes | Keeps data access beside the domain logic and installs the same schema and trigger definitions in fresh databases. |
| SQLite | File-backed relational storage in `backend/db.sqlite3` | Supports constraints, transactions and triggers without provisioning a database server for local coursework. |
| python-dotenv | Loading the repository-root `.env` file | Allows local configuration and a unique signing key to be supplied separately from versioned source. |
| django-cors-headers | CORS handling for the Angular development origin | Supports the two local origins with explicit origin and credential settings. |
| Node.js and npm | Angular tooling and dependency installation | Run the frontend build and tests, and reproduce frontend dependencies from the lockfile with `npm ci`. |
| Git and GitHub | Version control, collaboration and pull-request review | Preserve change history and support review of development and documentation changes. |
| Django test runner and DRF test clients | Model, API, permission and transaction regression tests | Exercise Django routing, sessions and validation against a test database. |
| Angular TestBed, Vitest and jsdom | Component, service, navigation and localization regression tests | Test browser-like interactions and Angular behaviour in the frontend unit-test runner. |

### Verified development versions

Versions were checked in the existing Windows workspace on **3 December 2026**. Repository guidance and dependency declarations are shown separately from the runtimes and packages found in the local environment.

| Tool or dependency | Repository guidance or declaration | Observed locally |
| --- | --- | --- |
| Python | Python 3.13 in the README | **3.13.0** in the backend virtual environment |
| Django | `5.2.19` pinned in requirements | **5.2.19** |
| Django REST Framework | `3.18.3` pinned in requirements | **3.18.3** |
| Angular core | `^21.1.0` declared, `21.2.26` locked | **21.2.26** |
| Angular CLI and build package | `^21.1.4` declared, `21.2.29` locked | **21.2.29** |
| TypeScript | `~5.9.2` declared, `5.9.3` locked | **5.9.3** |
| Node.js | Node.js 24 in the README | **24.13.1** |
| npm | `npm@11.8.0` declared as the package manager | **11.8.0** |
| SQLite | Django configures the SQLite backend. The library version follows the Python runtime | **3.45.3** through Python’s `sqlite3` |
| python-dotenv | `1.2.4` pinned in requirements | **1.2.4** |
| django-cors-headers | `4.9.0` pinned in requirements | **4.9.0** |
| Sass | `1.97.3` locked through frontend dependencies | **1.97.3** |
| Vitest and jsdom | Vitest `^4.1.12` and jsdom `^29.1.1` declared | **4.1.12** and **29.1.1**, matching the lockfile |
| Git | Local version is independent of application dependencies | **2.47.1.windows.2** |

The repository records dependency and tooling information in the setup guide and configuration files. [Local setup](../README.md#local-setup) · [Backend requirements](../backend/requirements.txt) · [Frontend manifest](../frontend/package.json) · [Frontend lockfile](../frontend/package-lock.json) · [Angular build and test configuration](../frontend/angular.json)

## Layer responsibilities

- **Presentation.** Angular Router loads the guest and staff areas. Standalone components and reactive forms manage input and display. Shared navigation and localization services coordinate the interface. Angular’s `HotelApi` service uses `HttpClient` to talk to the backend. `HOTEL_API_URL` can override the URL at build time. The local default is `http://localhost:8000/api/`. [Guest routes](../frontend/src/app/app.routes.ts) · [Staff routes](../frontend/src/app/features/admin/admin.routes.ts) · [HTTP service](../frontend/src/app/core/api.ts)
- **Application.** Django routes requests to DRF views. Serializers validate inputs and shape responses, permission checks control access, and service functions implement booking, payment and review rules. Account views handle profiles, user history and notifications. Front-desk transitions and management reports also run in the backend. The built-in Django Admin site at `http://localhost:8000/admin/` is a separate HTML interface used for authorized tasks such as managing room types and extras. The Angular staff portal is under `http://localhost:4200/admin`. [Django URL configuration](../backend/config/urls.py) · [API routes](../backend/api/urls.py) · [Services](../backend/api/services.py) · [Account views](../backend/api/account_views.py) · [Django Admin registrations](../backend/hotel/admin.py)
- **Data.** Django models describe relational entities and their links. The ORM translates queries and updates into SQL on SQLite. Migrations create tables, primary and foreign keys, constraints, indexes and the booking-overlap and paid-total triggers. The browser communicates with the data tier through the API. [Django models](../backend/hotel/models.py) · [Database design and integrity rules](database.md)

## Request flows

### Room search

1. The Angular room page reads filters from the URL and sends `GET /api/rooms/` with stay dates, guest count, room type and price bounds when supplied.
2. The room filter serializer validates the query. Django builds a room queryset and, when dates are supplied, checks for overlapping bookings. The catalog returns rooms in available status that have no relevant conflict.
3. The ORM reads the records and the API returns serialized JSON for the room cards. The separate availability endpoint supplies occupied date ranges for an individual room’s calendar. Search reports availability at request time. Booking creation performs a fresh check. [Room search component](../frontend/src/app/features/rooms.ts) · [API views](../backend/api/views.py) · [Room search API reference](../backend/API.md#room-search)

### Create a booking

1. The guest selects a room, dates, party size and optional extras. Angular requests a CSRF token from `GET /api/auth/csrf/`, then sends `POST /api/bookings/` with the session cookie, `X-CSRFToken`, and the booking input.
2. The API checks CSRF and authentication. The booking serializer validates the request. Inside an atomic transaction, the service reloads the room, checks room status and overlaps, validates the submitted extras, and calculates the total from stored rates. Model validation checks hotel dates and validates party size against capacity.
3. The ORM writes the pending booking and the extra price snapshots in the same transaction. The API returns the booking as JSON with `201 Created`. Invalid requests and reservation conflicts receive error responses. [Request serializers](../backend/api/serializers.py) · [Booking service](../backend/api/services.py) · [Booking API reference](../backend/API.md#bookings-and-contact)

### Availability and transaction safeguards

Booking dates use the Asia/Almaty hotel calendar. A stay occupies `[check_in, check_out)`, which allows another booking to start on the previous checkout date. Cancelled bookings do not block inventory. Application validation checks dates, capacity and room status. SQLite runs atomic writes in `IMMEDIATE` mode, serializing writers for the database file. Insert and update triggers also reject overlapping stays for the same room, including direct writes to the booking table that would violate the rule. Separate payment triggers reject payment writes that would raise paid totals above the booked amount. [Detailed integrity rules](database.md#data-integrity-and-enforcement)

## Access, localization and environment

- **Authentication and authorization.** Django uses the browser’s session cookie to load the current user. Angular sends credentialed HTTP requests and fetches a fresh CSRF token before each API write. The custom session authenticator checks CSRF even for anonymous mutations such as registration, sign-in and the contact form. Authenticated guest queries are scoped to their owner. Staff management endpoints require an active staff account with qualifying hotel permissions and check the requested action separately. Angular guards reflect those permissions for navigation. Django makes the access decision. [Frontend CSRF flow](../backend/API.md#session-and-csrf-from-angular) · [Session authentication](../backend/api/authentication.py) · [Staff permissions](../backend/api/management_permissions.py)
- **Localization.** Shared Angular dictionaries and a language signal drive English, Russian and Kazakh labels and formatting in both interfaces. The browser remembers the selection, and signed-in preferences are saved to the user profile. The client sends `Accept-Language`. Hotel dates use Asia/Almaty, and currency values are presented in KZT. Custom descriptions and otherwise unmapped text can retain their stored language. [Locale code](../frontend/src/app/core/i18n.ts) · [Account preference service](../frontend/src/app/core/member.ts)
- **Configuration.** Django reads five supported settings from the repository-root `.env` and lets process variables override them. The local template permits Angular’s `http://localhost:4200` origin for credentialed CORS and CSRF. The local setup uses `localhost` for both browser origins. Django requires a suitable signing key. With debug disabled, it requires explicit allowed hosts and enables secure session and CSRF cookies. [Environment template](../.env.example) · [Django settings](../backend/config/settings.py) · [Setup guide](../README.md#local-environment)
- **Static assets and uploads.** The Angular build copies files from `frontend/public/`, including fonts, branding and illustrative photos. Django static files use `STATIC_URL`. Uploaded room and profile images live under `backend/media/`, with file paths stored in SQLite. The development URL configuration serves `/media/` when debug is enabled. A deployment would need to provide media and static-file serving separately from the development server. [Angular asset configuration](../frontend/angular.json) · [Django media URL configuration](../backend/config/urls.py)

## Maintainability, evidence and limitations

The separation lets Angular handle interaction while Django owns authorization, pricing and state changes. Shared services keep API and locale behaviour consistent across screens. Serializers validate the HTTP boundary, service functions handle multi-step transactions, and migrations version the integrity rules alongside the models. The [use-case catalog](use-cases.md) and [API reference](../backend/API.md) trace operations between the interface and backend.

Existing tests cover room filters, concurrent booking attempts, SQL guards, session and CSRF behaviour, staff permissions, payment workflows and language persistence. The prior [verification report](ui-review/README.md#проверка) records the frontend and backend checks and browser scenarios separately. Phase 5 inspected the tests and verified the documentation and diagram exports.

SQLite permits one writer at a time per database file. Some rules, including room capacity and review eligibility, still rely on application validation. The repository demonstrates local operation for one hotel. A public deployment would require capacity and recovery testing, HTTPS and operational configuration. Payment settlement, channel synchronization and other external hotel integrations are outside the implemented scope. See the [database limitations](database.md#verification-and-known-limitations) and [project analysis](analysis.md#9-current-limitations).
