import os
from decimal import Decimal
from io import StringIO
from secrets import token_urlsafe
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core.management import call_command, CommandError
from django.test import TestCase, override_settings
from django.utils import timezone
from rest_framework.test import APIClient

from hotel.management.commands.seed_demo import DEMO_SETTINGS, GUEST_EMAIL, STAFF_EMAIL
from hotel.models import Booking, Notification, Payment, Review


User = get_user_model()


@override_settings(SETTINGS_MODULE=DEMO_SETTINGS, DEBUG=True)
class DemoSeedTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_hotel", stdout=StringIO())

    def setUp(self):
        self.guest_password = token_urlsafe(32)
        self.staff_password = token_urlsafe(32)
        self.credentials = {
            "KOKTEM_DEMO_GUEST_PASSWORD": self.guest_password,
            "KOKTEM_DEMO_STAFF_PASSWORD": self.staff_password,
        }

    def seed(self):
        output = StringIO()
        with patch.dict(os.environ, self.credentials, clear=True):
            call_command("seed_demo", interactive=False, stdout=output)
        return output.getvalue()

    def sign_in(self, endpoint, email, password):
        client = APIClient(enforce_csrf_checks=True)
        csrf = client.get("/api/auth/csrf/").data["csrf_token"]
        response = client.post(endpoint, {"email": email, "password": password}, format="json", HTTP_X_CSRFTOKEN=csrf)
        self.assertEqual(response.status_code, 200, response.data)
        return client

    def test_builds_login_ready_scenarios(self):
        self.assertNotIn(self.guest_password, self.seed())
        guest = User.objects.get(email=GUEST_EMAIL)
        staff = User.objects.get(email=STAFF_EMAIL)
        self.assertTrue(guest.check_password(self.guest_password))
        self.assertTrue(staff.check_password(self.staff_password))
        self.assertFalse(guest.is_staff)
        self.assertTrue(staff.is_staff)
        self.assertFalse(staff.is_superuser)

        guest_client = self.sign_in("/api/auth/login/", GUEST_EMAIL, self.guest_password)
        staff_client = self.sign_in("/api/admin/login/", STAFF_EMAIL, self.staff_password)
        self.assertEqual(guest_client.get("/api/admin/dashboard/").status_code, 403)
        self.assertEqual(staff_client.get("/api/admin/dashboard/").status_code, 200)
        self.assertEqual(len(guest_client.get("/api/bookings/").data), 3)

        today = timezone.localdate()
        arrival = guest.bookings.get(check_in=today, status=Booking.Status.CONFIRMED)
        departure = guest.bookings.get(check_out=today, status=Booking.Status.CHECKED_IN)
        completed = guest.bookings.get(status=Booking.Status.CHECKED_OUT)
        self.assertEqual(arrival.extras.get().extra.code, "breakfast")
        deposit = arrival.payments.get()
        self.assertEqual(deposit.method, Payment.Method.PREPAYMENT)
        self.assertEqual(deposit.status, Payment.Status.PAID)
        self.assertEqual(deposit.amount, arrival.total_price * Decimal("0.30"))
        self.assertEqual([item["id"] for item in guest_client.get("/api/account/reviews/").data["eligible"]], [completed.pk])
        self.assertFalse(Review.objects.exists())

        csrf = staff_client.get("/api/auth/csrf/").data["csrf_token"]
        for booking, action, status in (
            (arrival, "check-in", Booking.Status.CHECKED_IN),
            (departure, "check-out", Booking.Status.CHECKED_OUT),
        ):
            response = staff_client.post(
                f"/api/admin/front-desk/{booking.pk}/{action}/", {}, format="json", HTTP_X_CSRFTOKEN=csrf,
            )
            self.assertEqual(response.status_code, 200, response.data)
            booking.refresh_from_db()
            self.assertEqual(booking.status, status)

    def test_rerun_keeps_passwords_bookings_and_payments(self):
        self.seed()
        guest = User.objects.get(email=GUEST_EMAIL)
        updated_password = token_urlsafe(32)
        guest.set_password(updated_password)
        guest.save(update_fields=["password"])
        booking = guest.bookings.get(status=Booking.Status.CONFIRMED)
        booking.status = Booking.Status.CHECKED_IN
        booking.save(update_fields=["status", "updated_at"])
        payments = list(Payment.objects.order_by("pk").values())
        with patch.dict(os.environ, {}, clear=True):
            output = StringIO()
            call_command("seed_demo", interactive=False, stdout=output)
        self.assertIn("already initialized", output.getvalue())
        guest.refresh_from_db()
        booking.refresh_from_db()
        self.assertTrue(guest.check_password(updated_password))
        self.assertEqual(booking.status, Booking.Status.CHECKED_IN)
        self.assertEqual(Booking.objects.count(), 3)
        self.assertEqual(list(Payment.objects.order_by("pk").values()), payments)

    @override_settings(SETTINGS_MODULE="config.settings")
    def test_refuses_normal_settings(self):
        with self.assertRaisesMessage(CommandError, "--settings=config.demo_settings"):
            self.seed()
        self.assertFalse(User.objects.exists())

    @override_settings(DEBUG=False)
    def test_refuses_debug_disabled(self):
        with self.assertRaisesMessage(CommandError, "local development environment"):
            self.seed()
        self.assertFalse(User.objects.exists())

    def test_refuses_an_existing_account_or_reserved_email(self):
        user = User.objects.create_user(username="existing", email="existing@example.test", password=self.guest_password)
        with self.assertRaisesMessage(CommandError, "no existing accounts or bookings"):
            self.seed()
        user.email = STAFF_EMAIL.upper()
        user.save(update_fields=["email"])
        with self.assertRaisesMessage(CommandError, "demo identity is in use"):
            self.seed()
        user.refresh_from_db()
        self.assertEqual(user.email, STAFF_EMAIL.upper())
        self.assertTrue(user.check_password(self.guest_password))
        self.assertEqual(User.objects.count(), 1)
        self.assertFalse(Booking.objects.exists())

    def test_non_interactive_credentials_are_required_and_validated(self):
        self.credentials.pop("KOKTEM_DEMO_STAFF_PASSWORD")
        with self.assertRaisesMessage(CommandError, "Set KOKTEM_DEMO_STAFF_PASSWORD"):
            self.seed()
        self.credentials["KOKTEM_DEMO_STAFF_PASSWORD"] = "123"
        with self.assertRaisesMessage(CommandError, f"Invalid password for {STAFF_EMAIL}"):
            self.seed()
        self.assertFalse(User.objects.exists())

    def test_partial_seed_rolls_back(self):
        with patch("hotel.management.commands.seed_demo.record_payment", side_effect=RuntimeError("simulated failure")):
            with self.assertRaisesMessage(RuntimeError, "simulated failure"):
                self.seed()
        self.assertFalse(User.objects.exists())
        self.assertFalse(Booking.objects.exists())
        self.assertFalse(Payment.objects.exists())
        self.assertFalse(Notification.objects.exists())
