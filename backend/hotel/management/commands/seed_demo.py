import os
import warnings
from datetime import timedelta
from getpass import GetPassWarning, getpass

from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.db.models import Q
from django.utils import timezone

from api.services import create_booking, pay_booking, record_payment
from hotel.models import Booking, ExtraPrice, Payment, Room


GUEST_EMAIL = "guest@koktem-demo.example.test"
STAFF_EMAIL = "staff@koktem-demo.example.test"
DEMO_SETTINGS = "config.demo_settings"
User = get_user_model()


def demo_exists():
    reserved_users = list(User.objects.filter(
        Q(username__iexact=GUEST_EMAIL) | Q(email__iexact=GUEST_EMAIL)
        | Q(username__iexact=STAFF_EMAIL) | Q(email__iexact=STAFF_EMAIL)
    ).values_list("username", "email"))
    if reserved_users:
        expected = {(GUEST_EMAIL, GUEST_EMAIL), (STAFF_EMAIL, STAFF_EMAIL)}
        if set(reserved_users) == expected and Booking.objects.filter(user__username=GUEST_EMAIL).exists():
            return True
        raise CommandError("A demo identity is in use or the demo is incomplete. Use a fresh demo database.")
    if User.objects.exists() or Booking.objects.exists():
        raise CommandError("Demo initialization requires a database with no existing accounts or bookings.")
    return False


def demo_password(user, variable, interactive):
    password = os.environ.get(variable)
    if password is None:
        if not interactive:
            raise CommandError(f"Set {variable} for a non-interactive run.")
        try:
            with warnings.catch_warnings():
                warnings.simplefilter("error", GetPassWarning)
                password = getpass(f"Password for {user.email}: ")
                confirmation = getpass("Confirm password: ")
        except (GetPassWarning, EOFError) as exc:
            raise CommandError(f"Secure input is unavailable. Set {variable} for this process.") from exc
        if password != confirmation:
            raise CommandError(f"The passwords for {user.email} did not match.")
    try:
        validate_password(password, user=user)
    except ValidationError as exc:
        raise CommandError(f"Invalid password for {user.email}: {' '.join(exc.messages)}") from exc
    return password


def historical_booking(guest, room, check_in, check_out, status):
    # Completed and in-house fixtures deliberately start in the past.
    return Booking.objects.create(
        user=guest, room=room, check_in=check_in, check_out=check_out, status=status,
        guest_count=1, price_per_night=room.price_per_night,
        total_price=room.price_per_night * (check_out - check_in).days,
    )


@transaction.atomic
def initialize_demo(guest, staff, today):
    if demo_exists():
        return False
    rooms = Room.objects.in_bulk(("102", "103", "201"), field_name="room_number")
    groups = Group.objects.in_bulk(("Guest", "Admin"), field_name="name")
    if len(rooms) != 3 or len(groups) != 2 or any(room.status != Room.Status.AVAILABLE for room in rooms.values()):
        raise CommandError("Run seed_hotel on a fresh demo database first to load available rooms and groups.")
    if not ExtraPrice.objects.filter(
        extra__code="breakfast", extra__is_active=True, room_type=rooms["103"].room_type,
        included=False, price__gt=0,
    ).exists():
        raise CommandError("The demo requires the paid breakfast offer for room 103 from seed_hotel.")

    guest.save()
    guest.groups.add(groups["Guest"])
    staff.save()
    staff.groups.add(groups["Admin"])

    completed = historical_booking(
        guest, rooms["102"], today - timedelta(days=7), today - timedelta(days=5), Booking.Status.CHECKED_OUT,
    )
    departure = historical_booking(
        guest, rooms["201"], today - timedelta(days=1), today, Booking.Status.CHECKED_IN,
    )
    for stay in (completed, departure):
        record_payment(
            stay.pk, method=Payment.Method.CASH, amount=stay.total_price,
            note="Synthetic demo payment", user=staff,
        )

    arrival = create_booking(
        guest, room=rooms["103"].pk, check_in=today, check_out=today + timedelta(days=2),
        guest_count=1, extras=("breakfast",),
    )
    pay_booking(
        Booking.objects.filter(user=guest), arrival.pk, method=Payment.Method.PREPAYMENT,
        card_number="4242424242424242",  # The application's documented simulator card.
    )
    return True


class Command(BaseCommand):
    help = "Initialize synthetic guest and staff accounts and hotel scenarios in the isolated local demo database."

    def add_arguments(self, parser):
        parser.add_argument("--no-input", action="store_false", dest="interactive", help="Read passwords from the environment.")

    def handle(self, *args, **options):
        if settings.SETTINGS_MODULE != DEMO_SETTINGS or not settings.DEBUG:
            raise CommandError(f"Use --settings={DEMO_SETTINGS} with the local development environment.")
        if demo_exists():
            self.stdout.write("The demo is already initialized. Existing accounts, bookings and payments were kept.")
            return

        guest = User(username=GUEST_EMAIL, email=GUEST_EMAIL, first_name="Demo", last_name="Guest")
        staff = User(username=STAFF_EMAIL, email=STAFF_EMAIL, first_name="Demo", last_name="Staff", is_staff=True)
        guest.set_password(demo_password(guest, "KOKTEM_DEMO_GUEST_PASSWORD", options["interactive"]))
        staff.set_password(demo_password(staff, "KOKTEM_DEMO_STAFF_PASSWORD", options["interactive"]))

        today = timezone.localdate()
        if not initialize_demo(guest, staff, today):
            self.stdout.write("The demo was already initialized by another invocation.")
            return
        self.stdout.write(self.style.SUCCESS(f"Demo initialized for {today} (Asia/Almaty)."))
        self.stdout.write(f"Guest: {GUEST_EMAIL}. Staff: {STAFF_EMAIL}.")
        self.stdout.write("Room 102: review eligible. Room 103: arrival today. Room 201: departure today.")
