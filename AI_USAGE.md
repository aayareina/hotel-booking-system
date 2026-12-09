# AI Usage Disclosure — Team 12

This disclosure covers AI assistance on the Koktem Park Hotel Booking System. It distinguishes the checks reported in the original team disclosure from checks executed by Codex during implementation and End-Term preparation.

| AI Tool | Used For | What We Checked or Changed |
| ------- | -------- | -------------------------- |
| **ChatGPT** | Drafting SQL examples for third normal form, ER diagram review checklists, and starter TypeScript for the staff portal. | The original team disclosure reports checking fields and keys against Django models, adjusting staff sign-in and session endpoint paths, and checking the dashboard in a browser. |
| **ChatGPT** | Explaining Django migration conflicts, SQL joins, local CORS and CSRF configuration, and inventory seed errors. | The original team disclosure reports running migrations, inventory seeding, and test suites, and checking database rejection of overlapping bookings and overpayments. |
| **GitHub Copilot in VS Code** | Completing TypeScript interfaces, reactive form bindings, translation keys, and Markdown formatting. | The original team disclosure reports reviewing suggestions, removing unused boilerplate, and checking English, Russian, and Kazakh labels, permission-based navigation, and staff redirects in the browser. |
| **OpenAI Codex** | Translating requirements into an implementation plan and developing guest and staff workflows, including reservations, profiles, Verified Stay reviews, the front desk, and reporting. | Codex inspected routes and permission checks and exercised account and staff workflows on disposable data. [Implementation report](docs/IMPROVEMENTS.md) · [Use-case traceability](docs/use-cases.md#traceability-and-verification) |
| **OpenAI Codex** | Implementing Django models and migrations, booking overlap protection, and payment idempotency. | Codex tested overlapping and adjacent stays, concurrent reservations, direct SQLite writes, and payment-request replay without duplicate payment records. [Database integrity rules](docs/database.md#data-integrity-and-enforcement) · [Booking tests](backend/api/tests.py) · [Payment replay tests](backend/api/test_expansion.py) |
| **OpenAI Codex** | Redesigning guest and staff navigation and extending multilingual support. | Codex debugged staff translation and preference persistence, then checked keyboard navigation, guest and staff layouts, and language switching in Chrome. [Redesign report](docs/ui-review/README.md#проверка) |
| **OpenAI Codex** | Hardening environment configuration and preparing the repository for a clean installation. | Codex moved Django’s signing key to environment configuration, verified local CORS and CSRF behaviour, and repaired the frontend lockfile after a clean install failed (Phase 1, commit `7ce3b33`). [Environment setup](README.md#local-environment) |
| **OpenAI Codex** | Preparing the ER, use-case and architecture diagrams and revising the academic analysis and technology documentation. | Codex checked diagrams against the migrated schema, implemented routes and permissions, and the application tiers. It rendered the exports, checked declared and installed versions, and sourced competitor claims. [Database design](docs/database.md) · [Use cases](docs/use-cases.md) · [Architecture](docs/architecture.md) · [Project analysis](docs/analysis.md) |
| **OpenAI Codex** | Creating the isolated demo workflow and adding regression tests for setup, permissions, repeatability, and rollback. | Codex verified clean dependency installation, migrations, the original inventory seed, and opt-in demo initialization in a separate checkout with isolated SQLite databases. [Demo setup](seed/README.md) · [Demo tests](backend/hotel/test_seed_demo.py) |

## Latest verification

Codex ran the following Phase 6 checks in a clean temporary environment:

- **Automated tests and build.** All **127 Django tests** and **74 Angular tests** passed. The Angular production build succeeded.
- **Database integrity.** SQLite `integrity_check` returned `ok`, `foreign_key_check` returned no violations, and all four booking-overlap and payment-total triggers were present. The working database and uploaded media matched their original checksums.
- **Browser verification.** Automated Chrome checks covered guest and staff sign-in, the staff dashboard, booking history, filtered search, booking with extras, simulated card payment, check-in, checkout, and submission of a Verified Stay review.

The original team disclosure records earlier student checks at team level. Individual reviewers remain unconfirmed, and independent student repeats of the Phase 6 checks are not documented.
