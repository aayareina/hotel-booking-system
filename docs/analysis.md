# Project Analysis and Design — Koktem Park Hotel (Team 12)

## 1. Project overview

Koktem Park Hotel is a university project for a single hotel in Almaty. It connects a guest booking website to a staff portal that works with the same inventory and reservation records. The system uses an Angular and TypeScript single-page application, a Django REST Framework API, and a local SQLite database. Rates and payment records are denominated in KZT. Operational dates use the Asia/Almaty time zone. See the [architecture diagram and technology reference](architecture.md), [setup guide](../README.md), [API reference](../backend/API.md) and [technical improvement report](IMPROVEMENTS.md).

## 2. Project aim

To develop a multilingual web-based system for Koktem Park Hotel that simplifies direct room reservations for guests, supports day-to-day hotel administration, and protects the integrity and confidentiality of hotel data.

## 3. Implemented objectives

Each objective has an observable outcome in the current application. Proposed work appears in [Future improvements](#10-future-improvements).

| Objective | Observable outcome |
| --- | --- |
| 1. Authenticate guests and support account management | A guest can register, sign in and out, update their profile, and change their password. Account data is scoped to the authenticated user. |
| 2. Support room discovery and availability checks | Guests can filter rooms by stay dates, party size, room type and price, open room details, and check the availability calendar. |
| 3. Manage the guest reservation lifecycle | An authenticated guest can create a reservation for an eligible room, view their own booking history, and cancel their own pending or confirmed reservation. |
| 4. Price additional services on the server | Django calculates totals from the nightly rate and room-type extras. It adds included services at zero charge and retains the original prices on the booking. |
| 5. Demonstrate payment and refund workflows | Guests can choose a simulated card payment, an eligible 30% prepayment or payment at the hotel. Staff can record payments received and refund eligible entries in the ledger. |
| 6. Support hotel administration and front-desk operations | Authorized staff can manage rooms, photos and reservations, look up guests, and check guests in or out under the applicable date and status rules. Authorized operators configure room types and extras through Django Admin. |
| 7. Enforce relational integrity and prevent double booking | Foreign keys and constraints protect relationships and valid values. SQLite triggers reject overlapping non-cancelled stays for the same room and allow a new stay to start on the previous checkout date. Separate triggers reject payment writes that would exceed the booking total. |
| 8. Provide three-language interfaces | The guest site and Angular staff portal switch between English, Russian and Kazakh. Signed-in users can persist their language preference in their profile. |
| 9. Support Verified Stay reviews and guest engagement | A signed-in guest can submit one review per eligible completed booking, save favorites, read in-app notifications, and contact the hotel. Authorized staff can moderate reviews. |
| 10. Provide administrative reporting and activity tracking | Permissioned staff can inspect dashboard statistics and date-range reports for bookings, occupancy and payment records. Staff with the audit permission can search the read-only Activity Log. |
| 11. Apply security controls and regression tests | The API uses Django sessions, CSRF validation, record ownership, and staff permissions. Django and Angular tests cover critical workflows including access denial, booking conflicts, payment retries, reviews and language preferences. |

The [use-case catalog](use-cases.md) maps these objectives to Angular routes and API endpoints. [Verification evidence](#11-verification-evidence) distinguishes implementation, regression tests and observed browser behaviour.

## 4. Project scope

- **Visitors and guests.** Visitors can browse rooms, inspect availability, read published reviews and submit a contact form. Authenticated guests can reserve rooms with extras, manage their own bookings and payment history, and use account features such as favorites and notifications. New reviews require a checked-out booking for that room owned by the reviewer.
- **Hotel staff.** The Angular staff portal covers the dashboard, room inventory, reservations, guest lookup, front desk, payments, review moderation and reports. Django checks model permissions on management endpoints. The separate Django Admin site supports room-type configuration, extras and their prices, and account provisioning for staff with the relevant permissions.
- **Database.** The design uses Django's built-in user model and a related profile. Bookings link a user to a room. Check-in and checkout are booking status transitions. Room-type prices for extras and price snapshots on bookings have distinct tables. The schema also records payments, payment replay records, reviews, favorites, notifications, contact messages and audit entries. See the [database design](database.md).
- **Operating environment.** The verified setup uses local Angular and Django servers, with SQLite on the backend host. Environment settings supply the signing key and configure allowed hosts, CORS and trusted CSRF origins. Secure session and CSRF cookies are enabled when debug is off. A public deployment would require HTTPS and an operational review. See the [local setup](../README.md#local-setup) and [Django settings](../backend/config/settings.py).

## 5. Competitor analysis

**Booking.com** and **Airbnb** are online marketplaces. They connect travellers to independently supplied accommodation and offer tools for providers to manage their listings and marketplace bookings. Booking.com is a reference for hotel distribution, property search and partner operations. Airbnb provides a comparison for listing discovery, reviews, host calendars and separately bookable services or experiences. See the [Booking.com sources](#bookingcom) and [Airbnb sources](#airbnb).

**Cloudbeds** is a commercial property management system (PMS) with a direct booking engine available through its platform. Its calendar, front-desk workflows, integrated payments and reporting offer a closer operational comparison. Its pricing page describes plans for independent hotels as well as other property types. See the [Cloudbeds sources](#cloudbeds).

## 6. Comparative feature matrix

The reference codes point to the vendor documents in [References](#14-references). Features can depend on configuration, contract or plan. The comparison covers workflows and published commercial terms.

| Criterion | Koktem Park Hotel | Booking.com | Airbnb | Cloudbeds |
| --- | --- | --- | --- | --- |
| Target users | Guests and staff of one hotel | Travellers and accommodation providers (B1) | Travellers and hosts offering homes or other stays (A1, A2) | Independent hotels and other hospitality operators (C1) |
| Business model | University project for a direct hotel booking channel | Online travel marketplace (B1, B2) | Marketplace for stays, services and experiences (A1, A2) | Commercial PMS and related cloud tools (C1) |
| Accommodation search | Date, guest, room-type and price filters within one hotel | Destination search and filters across participating properties (B2) | Destination, date and party search with listing filters (A1) | Direct search for available rooms and rates at the property (C2) |
| Availability management | Room status, availability calendar and overlap checks | Properties maintain rates and availability through partner tools (B3, B5) | Hosts open and block dates in listing calendars (A3) | PMS manages inventory and updates availability after direct bookings (C2, C3) |
| Reservation management | Guest booking and cancellation, with staff handling and status transitions | Platform reservations and partner Extranet (B2, B3) | Guest booking and host reservation tools (A1, A3) | Direct reservations and PMS calendar operations (C2, C3) |
| Payments | Simulated card and prepayment, recorded pay-at-hotel option, and ledger refunds | Platform-facilitated or property-collected payments, depending on the booking (B2, B4) | Platform collection of guest payments and host payouts under applicable terms (A4) | Configured processing can authorize or charge guest cards (C2) |
| Reviews | Verified Stay tied to an eligible completed booking, with staff moderation | Guest reviews linked to platform bookings (B2) | Hosts and guests can review eligible home reservations (A6) | Reputation tools monitor reviews from connected channels (C7) |
| Multilingual support | English, Russian and Kazakh on both Angular interfaces | Multilingual traveller interface (B1) | Traveller language selection (A2) | Configurable guest languages in the booking engine (C5) |
| Hotel administration | Inventory, guest lookup, reservations, front desk and permissioned Activity Log | Extranet tools for listing, reservation and distribution administration (B3, B5) | Host tools for listing, calendars and reservations (A3) | PMS for property, inventory and front-desk operations (C3, C4) |
| Additional services | Included or paid extras priced by room type | Rate inclusions and selected pre-arrival extras under partner terms (B3) | Separately bookable marketplace services and experiences (A7) | Configurable booking-engine add-ons and rate inclusions (C6) |
| Reporting | Internal booking, occupancy and payment summaries | Partner Extranet analytics (B5) | Host earnings reports and listing insights (A3) | PMS reporting, with booking-engine analytics options (C1, C2) |
| Pricing or commission | No marketplace commission logic or commercial pricing model in the project | Accommodation partner commission under the agreement (B3) | Service fees under split-fee or single-fee arrangements (A5) | Quote-based software plans. Cloudbeds describes its direct booking engine as commission-free (C1, C2) |
| Fit for an individual hotel | Demonstrates a single hotel's direct booking and staff workflows | Useful as an external distribution channel (B1, B3) | Useful as a listing channel where the property is eligible (A1, A2) | Designed to support independent properties that need a PMS and direct booking (C1, C2) |

## 7. Competitive positioning

Koktem Park Hotel focuses on guests considering this property and staff who need to process their stay. Its academic contribution is to connect availability, extras, payment records, front-desk status and review eligibility through one reservation. Booking.com and Airbnb bring multiple providers together for discovery and distribution. Cloudbeds serves a wider set of hotel operations, including commercial payment processing and channel management. These comparisons place the project within direct booking and single-property operations. Costs and booking conversion would need separate evaluation. See the [vendor references](#14-references).

## 8. SWOT analysis

### Strengths — internal

- **Integrated workflows.** Guests reserve from the inventory used by staff. Front-desk actions update the same booking record on which review eligibility depends.
- **Localized, responsive interfaces.** Guest and staff areas share navigation and a language selector. The team verified both areas across six viewport widths and recorded the three staff dashboard locales. [Browser verification](ui-review/README.md#проверка)
- **Layered transaction safeguards.** SQL triggers protect room availability and paid totals independently of normal API validation. Stored extra prices preserve the booking total when the catalog changes. Supported payment requests can replay an earlier response when retried with the same idempotency key. [Database integrity rules](database.md)
- **Permission enforcement and regression coverage.** Django checks ownership and staff permissions on the API. Existing tests exercise prohibited actions, valid transitions and error cases. [Staff permissions](../backend/api/management_permissions.py) · [Staff API tests](../backend/api/test_management.py)

### Weaknesses — internal

- **Payment simulation and limited integrations.** The application supports a payment ledger, but the demonstration cannot validate real settlement, disputes, provider reconciliation or delivery through external channels.
- **Limited write concurrency and deployment evidence.** SQLite serializes writes to the database file. Local validation and a successful Angular build provide no estimate of throughput, recovery time or production uptime. (T1)
- **Some integrity rules depend on Django.** Capacity checks, review eligibility and case-insensitive registration email uniqueness are evaluated by the application. Direct database changes can bypass rules that have no database constraint. [Integrity rules by layer](database.md)
- **Partial content localization.** Interface labels and supported messages are translated. Custom room descriptions, historical free text and unmapped server messages can retain their original language. [Localization report](ui-review/README.md#локализация)

### Opportunities — external

- **Direct booking channels for independent hotels.** Commercial booking engines demonstrate that direct booking is an established product category. Interviews with local operators could test whether this project's narrower workflow addresses their needs. (C1, C2)
- **Local and mobile guest needs.** A trial with Almaty guests could identify where Kazakh-language content and a short mobile booking flow make the most difference. The project has no measured adoption data.
- **Partner channels and payment providers.** Published travel connectivity tools and payment options offer integration paths if the property confirms eligibility and establishes the necessary agreements. (B4, B6)

### Threats — external

- **Established competitors and guest expectations.** Marketplaces offer travellers a broad choice of properties, while commercial PMS products offer integrations and support. A direct channel must earn repeat use through clear availability, pricing and cancellation information. (B1, A1, C1)
- **Account abuse and personal-data exposure.** Deploying a system that stores profiles, contact submissions and travel dates would increase exposure to credential abuse and data disclosure. Review local data-protection obligations before using real guest information. (T2)
- **Dependency on future partners.** Outages or changes in a payment or distribution partner's interface could interrupt confirmation or leave inventory out of sync. Any future integration would need a way to detect and reconcile incomplete updates. (B4, B6)

## 9. Current limitations

- Card charges and refunds are simulated. Pay-at-hotel records represent pending or staff-recorded payments. Dashboard revenue is an operational estimate based on paid ledger entries and the value of completed bookings with no payment rows. [Payment workflows](use-cases.md#2-complete-a-supported-payment-workflow) · [Reporting calculations](../backend/api/management_stats.py)
- Inventory belongs to one property. Cross-property inventory, marketplace synchronization and dynamic rate management are outside the implemented scope. Notifications are in-app, and the contact form stores submissions. The project has no configured guest email or SMS delivery workflow. [Use-case catalog](use-cases.md) · [Data model](database.md)
- Payment idempotency uses the account, key and endpoint. It does not fingerprint request contents. A client must reuse a key only when retrying the same payment intent. [Payment idempotency](../backend/api/idempotency.py)
- Verification covers local operation. Production recovery and sustained concurrent use remain unverified. Phase 1 addressed the audit's environment configuration findings in commit `7ce3b33`. The historical development signing key remains public through Git history. Any environment that reused it requires a replacement key. [Setup and environment](../README.md#local-environment) · [Current settings](../backend/config/settings.py)

## 10. Future improvements

1. Validate the single-property workflow with staff and guests using synthetic data, including mobile usability and translation of operator-entered content.
2. Before a live pilot, test representative concurrent booking and payment workloads, document backups and recovery, and evaluate a client-server database. Any migration must reproduce the booking-overlap and payment-total protections.
3. Evaluate a hosted payment integration that supports KZT, reliable payment confirmation and reconciliation. If demand warrants it, evaluate guest email delivery and travel-channel synchronization separately.
4. Assess multi-property support only after identifying how inventory, staff permissions and reporting would be isolated by property.

## 11. Verification evidence

| Evidence | What it establishes |
| --- | --- |
| Current source and migrations | Routes, permissions, services, data models and triggers establish implemented behaviour. [Workflow and route traceability](use-cases.md#traceability-and-verification) · [Database checks and migrations](database.md) |
| Automated test evidence | The redesign report records **120 passing Django tests**, **74 passing Angular tests**, a successful production build, and Django checks for model and migration consistency. Test code covers payment replay, booking contention, review eligibility, reporting and locale persistence. These are prior results. [Verification report](ui-review/README.md#проверка) · [Expansion tests](../backend/api/test_expansion.py) · [Locale preference tests](../frontend/src/app/core/preference.spec.ts) |
| Browser verification evidence | The redesign report records Chrome checks of guest and staff navigation, profile editing, notifications and language switching. Its booking scenario used a paid extra and payment at the hotel. The account expansion report separately records a Verified Stay review and an Activity Log entry on test data. Simulated card coverage is in the automated tests. [Browser report and screenshots](ui-review/README.md) · [Account expansion report](IMPROVEMENTS.md) · [Payment tests](../backend/api/test_payments.py) |
| External research | The comparison uses provider documentation accessed on 3 December 2026. Fit assessments are analytical judgements based on those documents. [References](#14-references) |

Phase 4 reviewed the source and existing verification records and checked the updated documentation. It did not rerun the application suites.

## 12. Use-case diagram

- **Overview** — [PNG](usecase.png) · [SVG](usecase.svg)
- **Detailed diagrams** — [Visitor and guest](usecase-guest.svg) · [Staff](usecase-staff.svg) · [Editable diagrams.net source](usecase.drawio)
- **Use-case reference** — [Actors, workflows, permissions and route traceability](use-cases.md)

## 13. ER diagram

- **Relational schema** — [PNG](er.png) · [SVG](er.svg) · [Editable Graphviz source](er.dot)
- **Database reference** — [Entities, integrity rules, migrations and seed data](database.md)

## 14. References

All external sources below were accessed on **3 December 2026**. The matrix compares the features documented by the providers. Commission and other terms can differ by agreement or market.

### Booking.com

- **B1.** Booking.com describes its marketplace, supplier audience and language availability. [About Booking.com](https://www.booking.com/content/about.html)
- **B2.** Booking.com explains accommodation search, platform booking, payment arrangements and reviews from guests who booked through the service. [How we work](https://www.booking.com/content/how_we_work.html)
- **B3.** The accommodation partner terms describe rates, availability, Extranet reservations, commission and eligible extras. [General Delivery Terms](https://admin.booking.com/hotelreg/terms-and-conditions.html)
- **B4.** The partner documentation distinguishes payment handled by Booking.com from payment collected at the property. [Managing payment and payout details](https://developers.booking.com/connectivity/docs/payments-api/managing-payment-and-payout-details)
- **B5.** The report describes provider-facing Extranet data and analytics and shows the partner navigation. [Booking Holdings Digital Markets Act Compliance Report, 2026, p. 23](https://www.bookingholdings.com/wp-content/uploads/2026/11/2026-DMA-Compliance-Report.pdf#page=23)
- **B6.** Booking.com documents connectivity for rates, availability and reservations, subject to partner access. [About the Booking.com Connectivity APIs](https://developers.booking.com/connectivity/docs)

### Airbnb

- **A1.** The guest terms describe marketplace search, listing filters, reservations and booking charges. [Terms of Service](https://www.airbnb.com/help/article/2908)
- **A2.** The guest interface shows stays, services and experiences, plus language selection. [Airbnb homepage](https://www.airbnb.com/)
- **A3.** Airbnb describes host calendars, reservation views, earnings reports and insights. [Exploring your hosting tools](https://www.airbnb.com/resources/hosting-homes/a/exploring-your-hosting-tools-738)
- **A4.** Airbnb sets out guest payment collection and host payout arrangements by region. [Payments Terms of Service](https://www.airbnb.com/help/article/2909)
- **A5.** Airbnb describes split-fee and single-fee models for stays. [Airbnb service fees](https://www.airbnb.com/help/article/1857)
- **A6.** The review guide describes eligibility and the guest and host review process for homes. [Reviews for homes](https://www.airbnb.com/help/article/13)
- **A7.** Airbnb explains how travellers book services and experiences with or without a lodging reservation. [Booking services and experiences](https://www.airbnb.com/help/article/1584)

### Cloudbeds

- **C1.** Cloudbeds documents quote-based plans, intended property types and reporting capabilities. [Cloudbeds pricing plans](https://www.cloudbeds.com/pricing/)
- **C2.** Cloudbeds describes its direct booking engine, PMS inventory updates, configured card processing and analytics options. [Cloudbeds Booking Engine overview and features](https://myfrontdesk.cloudbeds.com/hc/en-us/articles/218512197-Cloudbeds-Booking-Engine-overview-and-features)
- **C3.** The calendar guide describes property inventory, availability and reservation operations. [Getting Started with the New Cloudbeds Calendar](https://myfrontdesk.cloudbeds.com/hc/en-us/articles/48372183498907-Getting-Started-with-the-New-Cloudbeds-Calendar)
- **C4.** The PMS guide describes staff check-in and checkout workflows. [Check-in and check-out guests in Cloudbeds PMS](https://myfrontdesk.cloudbeds.com/hc/en-us/articles/221677468-Check-in-and-check-out-guests-in-Cloudbeds-PMS)
- **C5.** The settings guide describes how operators choose the languages available to guests. [Booking Engine Settings page overview](https://myfrontdesk.cloudbeds.com/hc/en-us/articles/50076487181211-Booking-Engine-Settings-page-overview)
- **C6.** The add-ons guide describes optional versus included services and charging rules. [Create and Configure Add-Ons in Cloudbeds PMS](https://myfrontdesk.cloudbeds.com/hc/en-us/articles/360004338693-Create-and-Configure-Add-Ons-in-Cloudbeds-PMS)
- **C7.** The FAQ describes monitoring reviews from supported channels. [Reputation FAQ](https://myfrontdesk.cloudbeds.com/hc/en-us/articles/35825508346395-Reputation-FAQ)

### Technical and operating context

- **T1.** SQLite documents that only one write transaction can run at a time for a database file. [SQLite transaction documentation](https://www.sqlite.org/lang_transaction.html)
- **T2.** Kazakhstan's personal-data law establishes the local legislative context for collecting, processing and protecting personal data. [On Personal Data and their Protection, Adilet](https://old.adilet.zan.kz/eng/docs/Z1300000094)
