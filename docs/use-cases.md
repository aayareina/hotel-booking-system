# Koktem Park Hotel Booking System use cases

## Scope and notation

The UML model covers 34 distinct use cases for three human actors. The overview shows 12 representative goals. The companion views show the complete catalog. Personal account cases A01–A05 appear in both views and count once.

| Diagram | PNG | SVG |
| --- | --- | --- |
| Overview | [Report image](usecase.png) | [Vector](usecase.svg) |
| Visitor and guest | [Report image](usecase-guest.png) | [Vector](usecase-guest.svg) |
| Staff | [Report image](usecase-staff.png) | [Vector](usecase-staff.svg) |

The [editable diagrams.net file](usecase.drawio) contains all three pages. Stick figures sit outside the Koktem Park Hotel Booking System boundary. Ellipses identify user goals. Plain, undirected lines connect actors to those goals. Repeated actor symbols represent the same role.

The dashed `«extend»` arrow points from **Select optional extras** to **Create a reservation**. Choosing a paid extra is optional and available only for offered services. A reservation can be created without selecting one. Included services are added by the server as part of booking creation. Authentication, ownership and permissions are preconditions for protected cases. The diagram models them separately from the sequence of steps, so it uses neither `«include»` nor actor generalization.

## Actors

| Actor | Responsibilities and access |
| --- | --- |
| **Unauthenticated Visitor** | Uses the public catalog, availability calendar and contact form. Registers a guest account or signs in. |
| **Authenticated Guest** | Uses the public features while signed in, makes and manages their own reservations, chooses payment options, writes eligible reviews and manages their own account. The guest detail view places public goals with the visitor to keep those associations readable. |
| **Authorized Staff / Administrator** | Signs in to the staff portal and performs hotel operations granted by Django permissions. Authorized staff can use Django Admin for catalog configuration. Staff also use the shared account features for their own profile. A staff member can have a restricted set of permissions. This is a variation in authorization within the same actor. |

Angular routes in the tables refer to the customer application and its staff portal. **Django Admin** refers to the separate site mounted at `/admin/` on the Django host. In the endpoint column, API paths start with `/api/`. The token endpoint is `GET /api/auth/csrf/`. Session-authenticated mutations require CSRF validation. This includes anonymous registration, sign-in and contact submissions.

## Use-case catalog

### Public website

| ID and goal | Page and endpoint | Success and relevant alternatives |
| --- | --- | --- |
| U01 · Register an account | `/register` · `POST /api/auth/register/` | Valid credentials create a guest account. The frontend offers sign-in next. Invalid fields fail validation and duplicate email registration is rejected. |
| U02 · Sign in as a guest | `/login` · `POST /api/auth/login/`, `GET /api/auth/me/` | The user signs in with email and password and obtains a session. Invalid credentials are denied. |
| U03 · Browse rooms | `/`, `/rooms` · `GET /api/rooms/` | The public catalog shows available room listings. |
| U04 · Search and filter rooms | `/`, `/rooms` · `GET /api/rooms/` with filters | The user searches by stay dates, guest count, room type or price range. Unavailable rooms are excluded for the selected criteria. Invalid filters are rejected and valid filters can return an empty list. |
| U05 · Check room availability | `/rooms/:id` · `GET /api/rooms/{id}/availability/` | The calendar receives booked date ranges and the room's bookable status. Booking creation checks availability again. |
| U06 · View room details | `/rooms/:id` · `GET /api/rooms/{id}/` and `GET /api/rooms/{id}/reviews/` | The page shows room information, applicable extras and visible reviews. An unknown room returns 404. |
| U07 · Contact the hotel | `/contact` · `POST /api/contact/` | A valid contact form is saved. Invalid input or missing CSRF prevents submission. |

### Reservations and guest activity

These cases require an authenticated account for protected requests. Booking, payment and review operations on an existing record are scoped to its owner.

| ID and goal | Page and endpoint | Success and relevant alternatives |
| --- | --- | --- |
| G01 · Create a reservation | `/rooms/:id` · `POST /api/bookings/` | Confirm valid dates, room and party size. The server prices the reservation and creates a pending booking. A conflicting stay or unavailable room is rejected. |
| G02 · Select optional extras | `/rooms/:id` · offers from `GET /api/rooms/{id}/`, selected codes in `POST /api/bookings/` | The guest may select offered paid extras. The server prices them and adds included offers at zero charge. Unknown or inapplicable codes are rejected. |
| G03 · Choose payment option or make a simulated payment | `/bookings/:id/payment`, `/bookings/:id/confirmation` · `GET /api/bookings/{id}/`, `POST /api/bookings/{id}/pay/` | A payable booking offers simulated card payment, eligible prepayment or payment at the hotel. A failure is shown and the guest can defer payment from the form. |
| G04 · View booking history | `/bookings` or `/account/bookings` · `GET /api/bookings/`, `GET /api/bookings/{id}/` | The guest sees their own history, including status, price and extras. Requests for someone else's booking are out of scope and return 404. |
| G05 · Cancel own reservation | `/bookings` · `POST /api/bookings/{id}/cancel/` | A pending or confirmed reservation is cancelled and retained in history. The simulated ledger refunds paid entries and cancels pending requests. Repeating an already completed cancellation returns the cancelled booking. Other states are rejected. |
| G06 · Submit a Verified Stay review | `/rooms/:id` · `GET/POST /api/rooms/{id}/reviews/` | The owner selects a matching checked-out booking without a review and submits a valid rating. An ineligible or duplicate submission is rejected. |
| G07 · Manage favorites | `/rooms`, `/rooms/:id`, `/account/favorites` · `GET /api/account/favorites/`, `POST/DELETE /api/account/favorites/{room_id}/` | The guest saves, views or removes their own favorites. Repeated saves do not create duplicates. |
| G08 · Manage own reviews | `/account/reviews` · `GET /api/account/reviews/`, `PATCH/DELETE /api/account/reviews/{id}/` | The guest views, edits or removes their own reviews. Ownership is checked for writes. |
| G09 · View payment history | `/account/payments`, booking confirmation · `GET /api/account/payments/`, `GET /api/bookings/{id}/payments/` | The guest sees their payment records and balances. A request for another guest's booking returns 404. |

### Personal account cases shared by guests and staff

| ID and goal | Guest page / staff page | API and result |
| --- | --- | --- |
| A01 · Manage personal profile | `/account/profile` / `/admin/profile` | `GET/PATCH /api/account/profile/` views or updates own names and phone. `POST/DELETE /api/account/profile/photo/` replaces or removes the user's photo. Invalid uploads fail validation. |
| A02 · Change password | `/account/security` / `/admin/security` | `POST /api/account/password/` requires the current password, matching new entries and successful password validation. The current session is refreshed. |
| A03 · Manage language preferences | `/account/preferences` / `/admin/preferences`, shared navigation selector | `PATCH /api/account/profile/` persists `en`, `ru` or `kk` for the current user. The browser also remembers a local choice for the public site. |
| A04 · View notifications | Header bell and `/account/notifications` / `/admin/notifications` | `GET /api/account/notifications/` lists the user's messages and unread count. `POST /api/account/notifications/{id}/read/` and `POST /api/account/notifications/read-all/` update read state. |
| A05 · Sign out | Guest and staff navigation drawers | `POST /api/auth/logout/` ends the active session. |

### Hotel operations

The Angular staff portal requires an active account with `is_staff` and at least one qualifying hotel permission. Each management operation then checks its own permissions. In this table, unqualified permission names have the `hotel.` prefix. Django Admin uses its own sign-in and model permissions for room types and extras.

| ID and goal | Page and endpoint | Authorization and result |
| --- | --- | --- |
| S01 · Sign in to staff portal | `/admin/login` · `POST /api/admin/login/`, `GET /api/admin/me/` | Valid credentials and staff access create a session and return capabilities. A guest or staff account with no qualifying permission is denied. |
| S02 · View management dashboard | `/admin` · `GET /api/admin/dashboard/` | `view_room`, `view_booking`, `view_payment`. Shows current operational metrics and date-based availability. |
| S03 · Manage rooms and photos | `/admin/rooms` · `/api/admin/rooms/`, `/api/admin/rooms/{id}/`, `/api/admin/rooms/{id}/photos/` and `/api/admin/rooms/{id}/photos/{photo_id}/` | Room reads require `view_room` and `view_roomtype`. Room creation, editing and deletion require the corresponding room write permission in addition. Photo changes require `view_room` and the specific photo write permission. Rooms with reservation history cannot be deleted through the staff API. |
| S04 · Manage room types | **Django Admin** `/admin/hotel/roomtype/`. Angular reads options from `GET /api/admin/room-types/`. | Django Admin checks the relevant RoomType model permission for each action. The Angular endpoint requires room and room-type view permissions and is read-only. |
| S05 · Manage reservations | `/admin/reservations` · `GET /api/admin/reservations/`, `GET /api/admin/reservations/{id}/`, `POST /api/admin/reservations/{id}/status/` | `view_booking` for filtered search and details, with `change_booking` added for supported transitions. Invalid transitions are rejected. |
| S06 · Search and view guests | `/admin/guests` · `GET /api/admin/guests/`, `GET /api/admin/guests/{id}/` | `view_booking` and `auth.view_user` allow guest search and detail. Payment and review history in the detail require the corresponding view permissions. |
| S07 · Check in a guest | `/admin/front-desk` · `GET /api/admin/front-desk/`, `POST /api/admin/front-desk/{id}/check-in/` | `view_booking` and `change_booking` for the action. The reservation must be confirmed and due to arrive today, the room must be available, and no other stay may remain checked in to it. |
| S08 · Check out a guest | `/admin/front-desk` · `POST /api/admin/front-desk/{id}/check-out/` | `view_booking` and `change_booking` for the action. The current status must be checked in and the departure date must be today or earlier. |
| S09 · Manage payments and simulated refunds | `/admin/payments`, booking detail in `/admin/reservations` · `/api/admin/payments/`, `/api/admin/payments/{id}/`, `/api/admin/payments/{id}/status/`, `/api/admin/reservations/{id}/payments/` | `view_booking` and `view_payment` for reads. Add `add_payment` to record a payment and `change_payment` to update a payment status. Pending rows may be marked paid or cancelled, and paid rows may be refunded. |
| S10 · Moderate reviews | `/admin/reviews` · `GET /api/admin/reviews/`, `POST /api/admin/reviews/{id}/visibility/`, `DELETE /api/admin/reviews/{id}/` | `view_review` for reads, plus `change_review` for hide/restore or `delete_review` for deletion. |
| S11 · Manage extras and prices | **Django Admin** `/admin/hotel/extra/`, with ExtraPrice rows edited inline | Django Admin enforces Extra and ExtraPrice model permissions for the corresponding actions. Staff configure activity, charging unit, room-type prices and included offers. Existing BookingExtra snapshots retain their prices. |
| S12 · View reports | `/admin/reports` · `GET /api/admin/reports/` | `view_room`, `view_booking`, `view_payment`. Returns date-range booking counts, occupancy, revenue, payment breakdown and room-type popularity. |
| S13 · View Activity Log | `/admin/activity` · `GET /api/admin/activity/` | `hotel.view_auditlog`. Provides searchable, paginated staff activity in a read-only interface. The client hides or redirects this route for staff without permission. |

## Representative workflows

### 1. Find and reserve an available room with optional extras

**Preconditions.** The booking request needs a guest session and a CSRF token. Dates must be valid in the hotel's Asia/Almaty calendar and the room must accommodate the party.

1. On the public catalog, select dates, party size and any room-type or price filters. Open a matching room and inspect its availability calendar.
2. Enter or confirm the stay details. Select any optional paid extras offered for that room type. Review the estimate.
3. Confirm the booking. The server checks room state and overlap in a transaction. It calculates the price from room and extras records, saves the price snapshots and creates a pending reservation. The site opens the payment page.

**Alternatives.** An unauthenticated visitor is asked to sign in before confirming. The room page carries the selected stay details through this path. Invalid dates, excessive party size or unsupported extra codes fail validation. A reservation conflict can still occur after a room appeared in search. The final API write rejects that conflict.

### 2. Complete a supported payment workflow

**Preconditions.** The guest owns the reservation, its state is pending or confirmed, and a balance is due.

1. Open the reservation's payment screen. Select simulated card payment, the eligible 30% deposit, or pay at the hotel when that option is available.
2. Provide the test card fields for the simulated card paths, or submit the pay-at-hotel selection without card details.
3. A successful card action records the paid amount. A deposit leaves a remaining balance. The pay-at-hotel path records a pending cash payment and holds the reservation. The site displays the confirmation and payment state.

**Alternatives.** A declined test card records a failed attempt and returns a failure message. Attempts against an ineligible reservation or already settled balance are rejected. Repeating a request with its existing idempotency key can replay the stored response. Staff settlements and refunds update the simulated ledger.

### 3. Check a guest in and out

**Preconditions.** Staff can view and change bookings. Check-in requires a confirmed booking on its scheduled arrival date and an available, unoccupied room. Check-out requires a checked-in booking and the scheduled departure date or later.

1. Open Front Desk and locate the booking in arrivals.
2. Check in the guest. The booking becomes `checked_in`.
3. On or after the departure date, locate the stay in departures. Check out the guest. The booking becomes `checked_out`.

**Alternatives.** Duplicate actions, invalid statuses, early departure processing and check-in to an unavailable or occupied room are rejected. Read-only staff can see records with view permission and cannot perform either write.

### 4. Submit a Verified Stay review after checkout

**Preconditions.** The authenticated guest owns a checked-out booking for the displayed room, and the booking has no linked review.

1. Open the room feedback form or use the eligible stays list under My Reviews.
2. Select the completed stay, enter a rating and an optional comment, and submit.
3. The server validates ownership, room, booking status and uniqueness. The public review receives the Verified Stay indicator when those conditions hold.

**Alternatives.** A visitor without a session is denied. A booking belonging to another user or room does not resolve in the scoped lookup. An incomplete stay or duplicate review is rejected. Hidden reviews are excluded from the public listing.

### 5. Maintain hotel inventory

**Preconditions.** The operator has access to the relevant interface and the model/action permissions for the requested inventory change.

1. In Angular's Rooms area, open an existing room or add one. Set the room number, type, capacity, rate and status. Authorized users can add or maintain photos.
2. For a new room type or edits to an existing type, use the Room Types section of Django Admin. For a service or a room-type price, use Extras and its inline price forms in Django Admin.
3. Save the change and review the resulting catalog or staff inventory. Previously booked rates and extras keep their stored snapshots.

**Alternatives.** Duplicate room numbers, out-of-range prices or capacities, and invalid uploads fail validation. In the Angular staff API, an inventory room with booking history must be taken out of service rather than deleted. A capacity reduction that conflicts with active bookings is rejected.

### 6. Deny access to protected functionality

**Preconditions.** A request arrives without a session, with insufficient staff permissions, with a missing CSRF token for a mutation, or for a record outside the user's ownership.

1. Angular's guest guard redirects unauthenticated access to a protected guest page to sign-in. The staff guard verifies the session through `GET /api/admin/me/`.
2. Angular routes or links reflect staff capabilities. An unauthorized staff-only route can redirect to an allowed page.
3. Django enforces session, CSRF, method permissions and record scope independently. Forbidden requests are rejected. Ownership-scoped objects can return 404. A denied mutation does not carry out the requested action.

## Traceability and verification

- Route and endpoint mappings were checked against [customer routes](../frontend/src/app/app.routes.ts), [guest account routes](../frontend/src/app/features/member/member.routes.ts), [staff routes](../frontend/src/app/features/admin/admin.routes.ts), [public API routes](../backend/api/urls.py), [account API routes](../backend/api/account_urls.py) and [management API routes](../backend/api/management_urls.py).
- Authorization and administrative interfaces were checked against [session authentication](../backend/api/authentication.py), [management permissions](../backend/api/management_permissions.py), [staff views](../backend/api/management_views.py), [account views](../backend/api/account_views.py) and [Django Admin registrations](../backend/hotel/admin.py). Booking, payment and review rules were checked against [services](../backend/api/services.py).
- Existing test coverage was inspected in the [auth, search and booking tests](../backend/api/tests.py), [availability tests](../backend/api/test_availability.py), [extras tests](../backend/api/test_extras.py), [payment tests](../backend/api/test_payments.py), [review tests](../backend/api/test_reviews.py), [account and activity tests](../backend/api/test_expansion.py), [staff API tests](../backend/api/test_management.py), [Angular guest tests](../frontend/src/app/features/customer.spec.ts) and [Angular staff route tests](../frontend/src/app/features/admin/admin.spec.ts). The Django Admin configuration cases are traced to model registrations and inlines. This phase reviewed the tests rather than rerunning the suites.
- The model describes current user-facing reservation and hotel-operation goals. Framework maintenance, seed commands, hosting, real payment processing and external messaging fall outside its scope.
