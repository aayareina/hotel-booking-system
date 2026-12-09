# Koktem Park Hotel — Final testing report

## Test environment

Codex performed the Phase 8 verification on **3 December 2026** against source snapshot `62d1930` of `feature/endterm-preparation`. The backend and frontend ran on Windows from clean temporary copies of the tracked source. Browser writes used only the isolated `backend/demo.sqlite3` configured by `config.demo_settings`. Django’s test suite used its separate test database.

The environment used Python 3.13.0, Django 5.2.19, Django REST Framework 3.18.3, SQLite 3.45.3, Node.js 24.13.1, npm 11.8.0, Angular 21.2.26 and TypeScript 5.9.3. Angular ran on port 4200 and Django on port 8000. Playwright controlled headless Chrome 158.0.8127.89 with a 1440 × 1080 desktop viewport. Browser verification used synthetic guest and non-superuser staff accounts. See the [technology reference](architecture.md#verified-development-versions), [demo setup](../seed/README.md#initialize-the-demo), and [screenshots and presentation checklist](demo-evidence/README.md).

## Automated verification

| Check | Expected result | Actual result |
| --- | --- | --- |
| Django tests · `manage.py test --settings=config.demo_settings` | All backend and demo regression tests pass. | **127 passed** in 51.838 s. |
| Angular tests · `npm test -- --watch=false` | All frontend tests pass. | **74 passed** across 13 test files. |
| Production build · `npm run build` | Angular generates deployable output. | **Passed.** Initial bundle total was 483.58 kB (112.78 kB estimated transfer). |
| Django system check · `manage.py check` | No system check errors. | **Passed.** Zero issues. |
| Migration consistency · `makemigrations --check --dry-run` and `migrate --check` | No model drift or unapplied migrations after setup. | **Passed.** No changes detected and no pending migrations. |
| SQLite integrity and foreign keys | `integrity_check` returns `ok` and `foreign_key_check` returns no rows. | **Passed** on the isolated demo before and after browser activity. |
| Four SQL triggers | Each trigger is present and rejects its corresponding invalid write. | **Passed.** Overlapping booking inserts and updates, plus overpayment inserts and updates, were rejected. Probes were rolled back. |
| Repository diff and data preservation | No whitespace errors. Working data stays intact. | `git diff --check` **passed**. Working database and media SHA-256 checksums matched the baseline. |

The direct SQL probes exercised `hotel_booking_no_overlap_insert`, `hotel_booking_no_overlap_update`, `hotel_payment_no_overpay_insert`, and `hotel_payment_no_overpay_update`. The checks raised the expected errors, **Overlapping hotel booking** and **Payments exceed the booking total**. See the [database enforcement reference](database.md#data-integrity-and-enforcement).

## Browser verification

| Workflow | Expected result | Actual result |
| --- | --- | --- |
| Guest and staff sign-in | Each account reaches its own area. Ordinary guests cannot enter staff pages. | Both logins succeeded. A guest opening the staff area was redirected to staff sign-in, and the dashboard API rejected that guest with HTTP 403. [Homepage](demo-evidence/guest-homepage.png) · [Dashboard](demo-evidence/administrator-dashboard.png) |
| Search and room details | Results match the stay dates, guest count, and price filter. Room details show availability. | Two rooms, 102 and 103, matched the two-guest search with a 30,000 KZT nightly ceiling. The room 102 calendar loaded and showed bookable status. [Filtered results](demo-evidence/room-search-results.png) · [Availability](demo-evidence/room-availability.png) |
| Booking and extras | The server saves the reservation and calculates room and extra charges. | A two-night stay for two guests in room 102 was created as pending. The server total was **74,000 KZT**, including **18,000 KZT** for breakfast. [Booking review](demo-evidence/booking-with-extras.png) · [Confirmation](demo-evidence/booking-confirmation.png) |
| Simulated payment and booking history | An approved test-card payment confirms the booking, clears the balance, and appears in the booking history. | The payment became paid, the reservation became confirmed, and the balance was zero. My Bookings showed four records, including the new one. [Payment result](demo-evidence/simulated-payment.png) · [My Bookings](demo-evidence/my-bookings.png) |
| Favorites and Verified Stay | A saved room appears in Favorites. An eligible completed stay can receive a verified review. | Room 102 was added to Favorites. A review for the completed stay received the Verified Stay badge. [Favorites](demo-evidence/guest-favorites.png) · [Verified review](demo-evidence/verified-stay-review.png) |
| Language switching | Interface labels change in English, Russian, and Kazakh. The saved selection survives a reload. | All three staff dashboard translations displayed. Kazakh persisted after refresh, and the session was returned to English. [English](demo-evidence/interface-en.png) · [Russian](demo-evidence/interface-ru.png) · [Kazakh](demo-evidence/interface-kk.png) |
| Staff dashboard and reservations | Authorized staff can view operating totals and search reservations by ID. | The initial dashboard showed nine rooms, one arrival, one departure, one occupied room, and one reserved room. Searching by the new reservation ID reduced four rows to the matching booking. [Dashboard](demo-evidence/administrator-dashboard.png) · [Reservations](demo-evidence/reservations-management.png) |
| Front Desk | Eligible arrivals and departures transition to the correct statuses. | Room 103 changed to **Checked in** and room 201 changed to **Checked out**. Both actions returned HTTP 200. [Before](demo-evidence/front-desk-actions.png) · [After](demo-evidence/front-desk-completed.png) |
| Administrative reports | The requested dates determine reservation counts and occupancy. Revenue agrees with the seeded and simulated payment records. | The 25 November–11 December 2026 report returned **four reservations**, **7 of 153 room-nights**, and **4.58% occupancy**. Its **188,100 KZT** revenue matched the paid SQLite entries. [Reports](demo-evidence/administrative-reports.png) |

The first capture attempt stopped at a case-sensitive assertion for the pending booking label. The assertion was corrected to match the rendered label and the full browser run passed on a fresh demo copy.

## Group Report Section 7 summary

| Verification area | Result |
| --- | --- |
| Backend and frontend | 127 Django and 74 Angular tests passed. The production build passed. |
| Database safeguards | Schema checks and SQLite integrity checks passed. All four triggers rejected the intended invalid writes. |
| Assessed demonstration | More than five guest functions, three interface languages, filtered room search, and staff operations were verified in Chrome. |
| Verification attribution | Codex ran the suites, database checks, and Playwright scenarios and captured the evidence. Independent student repetition of the Phase 8 checks has not been recorded. |

## Known limitations

- This browser run covered desktop Chrome. Other browsers, mobile layouts, accessibility audits, and production load testing were outside the Phase 8 scope.
- Card payments used the simulator. The run did not validate a live gateway, settlement, or external hotel integrations.
- Front Desk actions depend on the hotel’s current date. Initialize a fresh demo database on presentation day to recreate eligible arrivals and departures. The existing seed preserves data when rerun.
