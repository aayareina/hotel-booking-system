# Inventory seed and local demo

The [inventory seed](../backend/hotel/management/commands/seed_hotel.py) loads three room types, nine rooms, four extras with room-type prices, and the Guest and Admin groups. It can be rerun without overwriting existing room, extra, or price records. It does not create users, reservations, or payments. The [demo command](../backend/hotel/management/commands/seed_demo.py) separately creates synthetic accounts and example stays in an isolated database.

## Initialize the demo

Create the root `.env` using the [README instructions](../README.md#local-environment). Use the local template with `DJANGO_DEBUG=true`, explicit loopback hosts, and the Angular origin `http://localhost:4200`.

From the repository root in PowerShell, start the backend with the explicit demo settings on each Django command:

```powershell
Set-Location backend
if (-not (Test-Path -LiteralPath .\.venv\Scripts\python.exe)) { python -m venv .venv }
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe manage.py migrate --settings=config.demo_settings
.\.venv\Scripts\python.exe manage.py seed_hotel --settings=config.demo_settings
.\.venv\Scripts\python.exe manage.py seed_demo --settings=config.demo_settings
.\.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000 --settings=config.demo_settings
```

The demo settings require debug mode with loopback-only allowed hosts. They use `backend/demo.sqlite3` and `backend/demo-media/`, separate from the normal database and media. Both demo paths are ignored by Git. Keep the demo server on loopback.

When first run, `seed_demo` prompts for two passwords without displaying them. For automation, pass `--no-input` and provide `KOKTEM_DEMO_GUEST_PASSWORD` and `KOKTEM_DEMO_STAFF_PASSWORD` as process environment variables. Remove those variables from the process after initialization. Django validates and hashes both passwords. Demo passwords have no defaults and do not belong in source files, command arguments, screenshots, or shared documentation.

Open a second PowerShell window from the repository root and start the frontend:

```powershell
Set-Location frontend
npm.cmd ci
npm.cmd start
```

## Demo login

| Account | Sign-in page | Email | Password |
| --- | --- | --- | --- |
| Demo guest | [Guest sign-in](http://localhost:4200/login) | `guest@koktem-demo.example.test` | The guest password supplied at initialization |
| Demo staff | [Staff sign-in](http://localhost:4200/admin/login) | `staff@koktem-demo.example.test` | The staff password supplied at initialization |

The staff account has staff status and the seeded Admin group permissions, with superuser access disabled. Use separate browser profiles or a private window to keep the two sessions active at the same time.

## Demonstration sequence

Run the first initialization on the day of the demo. Front-desk dates use the Asia/Almaty calendar.

1. **Search, book and pay.** Sign in as the guest. Use **Rooms** to filter by stay dates, party size, and room type or price. Choose an available room, add a paid extra such as breakfast where offered, and book. On the payment page choose a simulated card payment or payment at the hotel. For the card simulator use the [documented test card](../README.md#payments) with a future expiry and a sample CVV. Open **My Bookings** and **Payments** to show the resulting records.
2. **Review existing history.** The guest begins with a completed stay in room **102**, an arrival for today in room **103** with breakfast and a simulated 30% prepayment, and an in-house stay due to depart today in room **201**. Rooms 102 and 201 have synthetic paid ledger entries.
3. **Show staff operations.** Open the staff dashboard, then **Front Desk**. Check in room 103 and check out room 201. Both operations use the existing date and status rules.
4. **Post a Verified Stay review.** In the guest session, open **My Reviews** and use the eligible stay for room 102. Submit feedback and check the Verified Stay badge on that room. The completed stay is seeded without a review.

Initialization is atomic. A second run on an initialized demo database keeps passwords, dates, bookings, and payments as they are. The command rejects an unrecognized database that already contains users or reservations. For a rehearsal on a new day, prepare a separate clean checkout and reinitialize its demo database. The command does not reset or advance existing stays.

The [demo regression tests](../backend/hotel/test_seed_demo.py) cover permissioned sign-in, front-desk actions, review eligibility, reruns, and rollback. Run them from `backend/` with `.\.venv\Scripts\python.exe manage.py test hotel.test_seed_demo`.
