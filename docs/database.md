# Koktem Park Hotel database design

## Database overview

The application uses SQLite for local development, classroom demonstrations and tests. SQLite stores the database in one file and requires no separate database server. Django maps Python models to relational tables and applies versioned migrations to install tables, foreign keys, indexes, checks and SQL triggers. The diagram was checked against a fresh temporary database built from those migrations.

Django configures SQLite transactions in `IMMEDIATE` mode, which acquires a write reservation at transaction start and serializes concurrent writers. Booking dates are hotel calendar dates in Asia/Almaty. Prices and paid amounts are denominated in KZT. The service layer calculates money using `Decimal`. SQLite stores decimal fields with numeric affinity, so the declared precision is not a database-native fixed-precision guarantee.

The authoritative definitions are [Django models](../backend/hotel/models.py), [hotel migrations](../backend/hotel/migrations/), [API services](../backend/api/services.py) and [Django settings](../backend/config/settings.py).

## Entity-relationship diagram

- [High-resolution PNG](er.png)
- [Scalable SVG](er.svg)
- [Editable Graphviz DOT source](er.dot)

The main diagram contains **16 entities** and **19 foreign-key relationships**, comprising **2 one-to-one** and **17 one-to-many** links. The three associative entities implement conceptual many-to-many relationships using their own primary keys. Each association is drawn as its two underlying foreign keys.

In the diagram, two bars mean exactly one, a circle with a bar means zero or one, and a circle with a crow's foot means zero to many. `PK` identifies a primary key, `FK` identifies a foreign key, `UQ` identifies a column unique constraint, and `?` marks a nullable column. Composite and conditional unique rules appear at the foot of the relevant entities. The column labelled `SMALLINT+` corresponds to Django's `PositiveSmallIntegerField`, declared as `smallint unsigned` in SQLite. JSON fields use SQLite text storage with database JSON-validity checks.

With Graphviz installed, regenerate the diagram from the editable file in this directory:

```powershell
neato -Tsvg er.dot -o er.svg
neato -Gdpi=270 -Tpng er.dot -o er.png
```

## Entity inventory

Every entity in the main diagram has an `id` integer primary key in SQLite. The hotel models declare `BigAutoField` through Django's defaults. Django's built-in User uses `AutoField`. The diagram lists every scalar column and FK. In the following table, an FK is mandatory unless marked nullable. `CASCADE`, `PROTECT` and `SET_NULL` describe Django's deletion policy. The physical SQLite FKs use deferred references with `NO ACTION`. Direct SQL does not execute Django's deletion collector.

| Entity and table | Purpose and important attributes | Relationships and constraints |
| --- | --- | --- |
| User · `auth_user` | Login identity for guests and staff. Stores `username`, password hash, email, names, staff and activity flags, and login/account dates. | Unique `username`. Email uniqueness is checked by the registration API and is not a database constraint. Related to bookings, profiles, payments, receipts, favorites, reviews, audit records and notifications. |
| UserProfile · `hotel_userprofile` | Phone, photo path, preferred language, and timestamps. | Unique mandatory `user_id → auth_user.id` (**CASCADE**). A user has zero or one profile. Blank phone and photo values are stored as strings. |
| RoomType · `hotel_roomtype` | Room category with a name, description, amenities JSON and creation timestamp. | Unique `name`. One room type can have multiple rooms and extra prices. |
| Room · `hotel_room` | Inventory item with room number, description, nightly price, capacity, availability status and timestamps. | `room_type_id → hotel_roomtype.id` (**PROTECT**). Unique `room_number`, `capacity >= 1`, and `price_per_night >= 0`. |
| RoomImage · `hotel_roomimage` | Uploaded room photo path and primary-image flag. | `room_id → hotel_room.id` (**CASCADE**). Partial unique index permits at most one primary image per room. |
| Booking · `hotel_booking` | Reservation with arrival and departure dates, guest count, nightly price and total snapshots, status, and timestamps. | `user_id → auth_user.id` and `room_id → hotel_room.id` (both **PROTECT**). Dates are ordered, guest count is at least one, and prices are nonnegative. Overlap triggers protect each room's calendar. |
| Extra · `hotel_extra` | Additional service with a stable code, name, description, charging unit and active flag. | Unique `code`. ExtraPrice describes offers, and BookingExtra can reference the service as the source of a snapshot. |
| ExtraPrice · `hotel_extraprice` | Associative entity for a room type's offer of one extra. Stores price and whether the extra is included. | `extra_id → hotel_extra.id` and `room_type_id → hotel_roomtype.id` (both **CASCADE**). Unique pair `(extra_id, room_type_id)`. Price is nonnegative. Models RoomType ↔ Extra. |
| BookingExtra · `hotel_bookingextra` | Associative entity for an extra on a booking. Stores the name, unit, unit price, included flag and extended amount at booking time. | `booking_id → hotel_booking.id` (**CASCADE**) and nullable `extra_id → hotel_extra.id` (**SET_NULL**). Unique pair `(booking_id, extra_id)` for non-null extras. Amount is nonnegative. Models Booking ↔ Extra while retaining historical lines after a catalog deletion. |
| Payment · `hotel_payment` | Ledger entry with amount, coded method and display label, status, note, paid timestamp and row timestamps. | `booking_id → hotel_booking.id` (**PROTECT**) and nullable `recorded_by_id → auth_user.id` (**SET_NULL**). Amount is nonnegative. A booking can have multiple payments. |
| PaymentReceipt · `hotel_paymentreceipt` | Idempotency receipt with request key, request path, response JSON, HTTP status code and timestamp. | `user_id → auth_user.id` (**CASCADE**). Unique triple `(user_id, key, path)`. The row has no Payment or Booking FK. |
| Review · `hotel_review` | Room review with display name, rating, comment, visibility flag and timestamps. | `room_id → hotel_room.id` (**CASCADE**), nullable `user_id → auth_user.id` (**SET_NULL**), and nullable unique `booking_id → hotel_booking.id` (**PROTECT**). Review ↔ Booking is optional on both sides. Rating must be 1–5. |
| Favorite · `hotel_favorite` | Saved room with a creation timestamp. | `user_id → auth_user.id` and `room_id → hotel_room.id` (both **CASCADE**). Unique pair `(user_id, room_id)`. Models User ↔ Room. |
| ContactMessage · `hotel_contactmessage` | Contact form submission with sender name, email, subject, message and creation timestamp. | Standalone. The sender email is a submitted value. |
| AuditLog · `hotel_auditlog` | Staff activity with an action, description, textual entity type/ID and timestamp. | Nullable `administrator_id → auth_user.id` (**SET_NULL**). The affected entity is represented by text fields and has no FK. |
| Notification · `hotel_notification` | In-app message with event key, kind, JSON parameters, route, read flag and timestamp. | `recipient_id → auth_user.id` (**CASCADE**). Unique pair `(recipient_id, event_key)`. The stored route and parameters are payload data. |

Guest and staff identities are both User accounts. Check-in and check-out are status transitions on Booking, with date and occupancy validation in [the staff API](../backend/api/management_views.py). The schema therefore has no separate Guest or CheckIn table.

### Django authentication and infrastructure

The main diagram includes `auth_user`. The other nine framework tables are outside its business scope:

| Tables | Role |
| --- | --- |
| `auth_group`, `auth_permission`, `django_content_type` | Groups collect permissions. Permissions refer to model content types. |
| `auth_user_groups`, `auth_group_permissions`, `auth_user_user_permissions` | Unique-pair joins for user–group membership, group–permission grants, and direct user–permission grants. All six join-table FKs are mandatory. |
| `django_admin_log` | Django Admin's built-in log. The hotel's staff activity feed uses `hotel_auditlog`. |
| `django_session`, `django_migrations` | Framework session state and applied migration history. |

## Data integrity and enforcement

| Rule | Database enforcement | Django/API/service enforcement |
| --- | --- | --- |
| Room numbers and capacity | Unique room number and `room_capacity_positive` check. | Model and serializer validate room input. Booking capacity is checked by comparing guest count with the linked room. Staff room edits check applicable existing bookings. |
| Nonnegative prices and quantities | Checks cover room nightly price, both booking price fields, ExtraPrice price, BookingExtra amount and Payment amount. Booking guest count must be at least one. | Price serializers and validators check allowed ranges. BookingExtra's `unit_price` has a model validator. |
| Ordered booking dates | `booking_dates_ordered` requires `check_in < check_out`. | API validation checks date inputs, and `Booking.clean()` rejects a past arrival date for new reservations. |
| Availability and overlaps | Two booking triggers enforce non-overlapping reservations for the same room, excluding cancelled reservations. | The catalog and booking service use `Booking.overlapping()`. Booking creation also checks the room status and runs `full_clean()` inside an atomic transaction. |
| Adjacent and cancelled bookings | Strict inequalities implement half-open intervals `[check_in, check_out)`. A departure on the next arrival date is permitted. Cancelled stays do not participate in the check. | Cancellation preserves the booking record, refunds paid rows and closes pending rows in the simulated ledger. |
| Overpayment | Two payment triggers cap the rounded sum of paid rows at the booking total on relevant payment writes. | The services enforce remaining balance and state transitions. Pending, failed, refunded and cancelled rows do not count toward the paid sum. |
| Idempotent payments | `unique_payment_request` covers `(user_id, key, path)`. | The optional `Idempotency-Key` is checked by an atomic decorator on guest payment and staff payment recording. The stored status and response are replayed for matching requests. Recorded responses are status 200, 201 or 402. The replay key does not include a request-body fingerprint. |
| Verified Stay | The nullable unique `Review.booking_id` allows at most one linked review per booking. `review_rating_between_1_and_5` restricts ratings. | The review API requires an authenticated owner and matches the room and `checked_out` status. The public serializer also checks those conditions before displaying the badge. Legacy reviews may lack a booking. |
| Unique favorites | `unique_favorite` enforces one row per user/room pair. | Favorites endpoints scope operations to the authenticated user. |
| Unique notification events | `unique_recipient_event` enforces per-recipient uniqueness for an event key. | Event handling creates or reuses notifications and scopes read operations to the recipient. |
| Extras price history | The BookingExtra pair is unique for a non-null extra. Amount is nonnegative. The nullable catalog FK allows archived lines after an extra is removed through Django. | The booking service adds included offers at zero, validates selected active extras against the room type, and snapshots the extra's name, unit price and line amount. Supported charge units are per stay, per night and per guest per night. |

See [booking and payment services](../backend/api/services.py), [idempotency](../backend/api/idempotency.py), [API serializers](../backend/api/serializers.py), [account endpoints](../backend/api/account_views.py) and [event handling](../backend/api/events.py).

### Indexes

SQLite's integer PKs provide row lookup. Django creates ordinary indexes on FK columns unless the column's unique index already serves that purpose, as with `UserProfile.user_id` and `Review.booking_id`. The schema has unique indexes for username, room type name, room number and extra code, and for the composite rules in the inventory.

The inspected partial index is `one_primary_image_per_room` on `hotel_roomimage(room_id)` with the predicate `is_primary`. AuditLog has additional indexes on `action` and `created_at`. Notification has a non-unique composite index `hotel_notif_recipie_5704bd_idx` on `(recipient_id, is_read, created_at DESC)` as well as its unique event-key pair. Booking has FK indexes on `room_id` and `user_id`, with no additional combined date/status index.

### SQLite triggers

| Installed trigger | Write event and rule |
| --- | --- |
| `hotel_booking_no_overlap_insert` | Before inserting a booking, aborts an overlapping non-cancelled reservation for the same room. |
| `hotel_booking_no_overlap_update` | Before updating `room_id`, `check_in`, `check_out` or `status`, applies the overlap test against other bookings. |
| `hotel_payment_no_overpay_insert` | Before inserting a `paid` payment, aborts if the existing paid sum plus the new amount would exceed `Booking.total_price` at two decimal places. |
| `hotel_payment_no_overpay_update` | Before updating `amount`, `status` or `booking_id`, applies the paid-total check to the resulting paid row, excluding its existing amount from the sum. |

Booking checks compare `other.check_in < new.check_out` and `other.check_out > new.check_in` for the same room. Payment checks use `ROUND(..., 2)` on the compared amounts. The payment triggers run on the payment table. A direct change to a booking's total is outside that trigger scope. The overlap triggers address calendar conflicts. The front-desk service checks the separate rule that a guest cannot check in while another stay is still marked checked in. [Overlap migration](../backend/hotel/migrations/0002_booking_overlap_guards.py) · [Payment migration](../backend/hotel/migrations/0003_payment_methods_and_guards.py)

## Migration history

The shared chain runs from `0001` through `0005`. The two changes with prefix `0006` descend independently from `0005`. Their dependency order is:

```text
0001 -> 0002 -> 0003 -> 0004 -> 0005
                                 +--> 0006 audit/profile -> 0007 payment receipt --+
                                 +--> 0006 extras --------------------------------+--> 0008 merge
```

| Migration | Depends on within the hotel app | Effect |
| --- | --- | --- |
| `0001_initial` | — | Creates RoomType, Room, RoomImage, Booking, Payment and ContactMessage and their initial constraints. |
| `0002_booking_overlap_guards` | `0001_initial` | Installs the two booking overlap guards. |
| `0003_payment_methods_and_guards` | `0002_booking_overlap_guards` | Adds method, note, recorder and timestamps to Payment, backfills cash methods and paid dates, updates statuses and installs the two overpayment guards. |
| `0004_review` | `0003_payment_methods_and_guards` | Introduces a review associated with a booking. |
| `0005_room_reviews` | `0004_review` | Drops the earlier review table and creates room-based reviews with an optional author and a then-current unique reviewer/room rule. Earlier reviews were not migrated by this operation. |
| `0006_auditlog_favorite_notification_userprofile_and_more` | `0005_room_reviews` | Adds AuditLog, Favorite, Notification and UserProfile. Replaces the reviewer/room uniqueness rule with a nullable one-to-one booking reference on the existing room review model. |
| `0006_extras` | `0005_room_reviews` | Adds Extra, ExtraPrice and BookingExtra with booking snapshots and unique offer/line pairs. |
| `0007_paymentreceipt` | The audit/profile `0006` | Adds PaymentReceipt and the unique user/key/path rule. |
| `0008_merge_0006_extras_0007_paymentreceipt` | `0006_extras` and `0007_paymentreceipt` | Joins the independent branches. Its operation list is empty. It creates no business tables and is the sole hotel migration leaf. |

The migrations that reference Django User also declare the applicable swappable auth dependency. Both branches must be applied before the merge migration. Neither independent branch requires a specific order relative to the other.

## Seed data

Run `manage.py seed_hotel` after migrating. The [seed command](../backend/hotel/management/commands/seed_hotel.py) is atomic and uses `get_or_create` for groups, categories, rooms, extras and extra prices. It adds hotel permissions and the auth user-view permission to the Admin group. Running the command continues to add missing default permissions. Existing catalog settings are preserved.

| Seeded record | Observed on a fresh database |
| --- | --- |
| Room types and rooms | 3 room types and 9 rooms. Standard Room has 101–103, Deluxe Room has 201–203, and Executive Suite has 301–303. |
| Extras and prices | 4 extras and 12 room-type price rows. The extras are breakfast, parking, late check-out, and airport transfer. Breakfast, parking and late check-out are included for Executive Suite. |
| Roles | 2 groups, Guest and Admin. |
| Demo transactions | 0 seeded users, bookings, payments or reviews. The command also adds no room-image rows. |

Two runs on the same fresh database produced identical snapshots for the seeded tables and group grants, and the second run reported zero new room types, rooms and extras.

## Verification and known limitations

The complete migration graph was applied to a temporary SQLite file. Django's system check and migration consistency check passed, with no pending migrations or conflicting leaves. Schema verification compared Django fields with `PRAGMA table_info`, references with `PRAGMA foreign_key_list`, and constraints and indexes with `sqlite_master` and `PRAGMA index_list`/`index_info`. All four expected triggers were present. `PRAGMA integrity_check` returned `ok`, and `PRAGMA foreign_key_check` returned no rows. All 120 Django tests passed in an isolated test environment. The SVG and PNG were rendered and visually inspected. The diagram's 16 tables and 19 FK edges were checked against the generated schema, including the nullable endpoints and unique FKs.

- Room status, past arrival checks, booking capacity relative to the linked room, staff occupancy rules and Verified Stay matching depend on application validation. Some direct writes can bypass these rules.
- Email matching is case-insensitive in the registration and login logic. The underlying Django user table has no unique email index.
- Extra snapshots are preserved by the booking and catalog workflows. The database does not enforce immutable snapshot columns or protect BookingExtra's `unit_price` with a SQL check.
- SQLite serializes writers at database level. The four triggers use SQLite SQL, so a change of database engine would require replacement safeguards and migration testing.
- Payments are simulated and replay receipts are scoped to user, key and path. There is no request-body fingerprint or database retention policy for receipts.

## Data & Database defense examples

1. **Booking overlap guards.** Use `0002_booking_overlap_guards.py` to explain the insert/update coverage, the half-open date interval, the cancelled-booking exception, and the service transaction. The initial commit contains the migration and the repository includes direct insert/update tests. [Initial schema commit](https://github.com/A1uaa/Hotel-Booking-System/commit/64318f3666977219d3dd2fe9264f2671075ad941) · [Booking tests](../backend/api/tests.py)
2. **Payment idempotency and migration.** Use `0007_paymentreceipt.py` and `api/idempotency.py` to explain the composite uniqueness guarantee, atomic persistence of the response, and the distinction between replay protection and payment-total protection. The account improvements commit contains the migration, decorator and tests. [Account improvements commit](https://github.com/A1uaa/Hotel-Booking-System/commit/b5d9dd982b285aa82a0e664149c99fd32384cb03) · [Replay tests](../backend/api/test_expansion.py)

These commits substantiate the code changes. The presenter should confirm their own account attribution and contribution evidence separately.
