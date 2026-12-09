# Koktem Park Hotel — Demonstration evidence

These screenshots show the running Angular and Django application with synthetic accounts and an isolated SQLite demo database. Each image uses a 1440 × 1080 desktop viewport without browser chrome. The [testing report](../testing.md) records the automated run and its scope.

## Assessed components

| Component | Status (Works / Partly / Missing) | What is implemented | Source code links | Screenshot links | Verification evidence |
| --- | --- | --- | --- | --- | --- |
| Five or more working functions | Works | Guest sign-in, room discovery and availability, booking with extras, simulated payment, booking history, favorites, and Verified Stay reviews | [Guest routes](../../frontend/src/app/app.routes.ts) · [Booking and payment services](../../backend/api/services.py) · [Account API](../../backend/api/account_views.py) | [Room availability](room-availability.png) · [Booking with extras](booking-with-extras.png) · [Confirmation](booking-confirmation.png) · [Payment result](simulated-payment.png) · [My Bookings](my-bookings.png) · [Favorites](guest-favorites.png) · [Verified Stay](verified-stay-review.png) | [Guest workflow results](../testing.md#browser-verification) |
| Multilingual functionality | Works | English, Russian, and Kazakh interfaces with a saved language preference | [Language switcher](../../frontend/src/app/shared/language-switcher.ts) · [Staff translations](../../frontend/src/app/core/i18n-staff.ts) · [Profile preferences](../../frontend/src/app/core/member.ts) | [English](interface-en.png) · [Russian](interface-ru.png) · [Kazakh](interface-kk.png) | [Language switching and persistence](../testing.md#browser-verification) |
| Search and filtering | Works | Date, party size, room type, and price filtering with a separate availability calendar | [Room search](../../frontend/src/app/features/rooms.ts) · [Catalog API](../../backend/api/views.py) · [Availability calendar](../../frontend/src/app/shared/availability-calendar.ts) | [Guest homepage](guest-homepage.png) · [Filtered results](room-search-results.png) · [Room details and availability](room-availability.png) | [Search criteria and matching results](../testing.md#browser-verification) |
| Administration panel | Works | Permissioned staff dashboard, reservation lookup, front-desk check-in and checkout, and date-range reports | [Staff routes](../../frontend/src/app/features/admin/admin.routes.ts) · [Permissions](../../backend/api/management_permissions.py) · [Management API](../../backend/api/management_views.py) | [Dashboard](administrator-dashboard.png) · [Reservations](reservations-management.png) · [Front Desk before actions](front-desk-actions.png) · [Front Desk after actions](front-desk-completed.png) · [Reports](administrative-reports.png) | [Access controls, status transitions, and report checks](../testing.md#browser-verification) |

## Presentation checklist

1. **Prepare the demo.** Follow the [isolated setup](../../seed/README.md#initialize-the-demo) on presentation day so the seeded arrival and departure match the Asia/Almaty date. Keep guest and staff sessions in separate browser windows.
2. **Show guest search.** Start at Home, sign in as the demo guest, and search for two guests with a maximum nightly price of 30,000 KZT. Choose a two-night stay several days ahead. Show the results and a room’s availability calendar.
3. **Book and pay.** Select breakfast, review the total, create the booking, and complete the simulated payment. Show the confirmation and the new record in My Bookings.
4. **Show account features.** Save a room to Favorites. Open My Reviews, select the completed demo stay for room 102, and show the Verified Stay badge after submitting a review.
5. **Show localization.** In the staff dashboard, switch between English, Russian, and Kazakh. Refresh in Kazakh to demonstrate persistence, then restore the presentation language.
6. **Show hotel operations.** Open Reservations, search for the new booking by ID, and open Front Desk. Check in room 103 and check out room 201. Show the status changes.
7. **Close with reporting.** Run a date range that includes the seeded stays and the new booking. Show the reservation count, occupancy, and recorded revenue. Use the linked screenshots if a live step is interrupted.
