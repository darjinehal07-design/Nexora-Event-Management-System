"""Tests for the email setup: automatic Gmail switch, clear status in the API, and the test_email command."""
from io import StringIO
from smtplib import SMTPAuthenticationError
from unittest import mock

import pytest
from django.core import mail
from django.core.management import call_command

from config.mail import CONSOLE_BACKEND, SMTP_BACKEND, choose_email_backend, clean_app_password

pytestmark = pytest.mark.django_db


# ---------- settings helpers ----------
def test_gmail_credentials_switch_to_smtp_automatically():
    assert choose_email_backend("", "me@gmail.com", "abcdefghijklmnop") == SMTP_BACKEND


def test_credentials_override_a_leftover_console_line():
    # .env.example used to contain an active EMAIL_BACKEND=console line
    assert choose_email_backend(CONSOLE_BACKEND, "me@gmail.com", "secret") == SMTP_BACKEND


def test_no_credentials_means_console():
    assert choose_email_backend("", "", "") == CONSOLE_BACKEND
    assert choose_email_backend("", "me@gmail.com", "") == CONSOLE_BACKEND


def test_explicit_custom_backend_is_respected():
    assert choose_email_backend("some.other.Backend", "me@gmail.com", "secret") == "some.other.Backend"


def test_app_password_spaces_are_removed():
    assert clean_app_password("abcd efgh ijkl mnop ") == "abcdefghijklmnop"


# ---------- booking response tells the truth about the email ----------
@pytest.mark.django_db(transaction=True)
def test_booking_reports_email_sent(user_client, make_event):
    event = make_event()
    r = user_client.post(f"/api/events/{event.pk}/book/", {"tickets": 1}, format="json")
    assert r.status_code == 201 and r.data["email_status"] == "sent"
    assert len(mail.outbox) == 1


@pytest.mark.django_db(transaction=True)
def test_booking_reports_email_failed_but_still_succeeds(user_client, make_event):
    event = make_event()
    with mock.patch("apps.bookings.emails.send_mail", side_effect=SMTPAuthenticationError(535, b"bad credentials")):
        r = user_client.post(f"/api/events/{event.pk}/book/", {"tickets": 1}, format="json")
    assert r.status_code == 201 and r.data["email_status"] == "failed"


@pytest.mark.django_db(transaction=True)
def test_booking_reports_console_mode(user_client, make_event, settings):
    settings.EMAIL_BACKEND = CONSOLE_BACKEND
    event = make_event()
    r = user_client.post(f"/api/events/{event.pk}/book/", {"tickets": 1}, format="json")
    assert r.status_code == 201 and r.data["email_status"] == "console"


# ---------- test_email command ----------
def test_test_email_command_sends_a_message():
    out = StringIO()
    call_command("test_email", "someone@example.com", stdout=out)
    assert len(mail.outbox) == 1 and mail.outbox[0].to == ["someone@example.com"]
    assert "sent" in out.getvalue().lower()


def test_test_email_command_explains_gmail_login_errors():
    out, err = StringIO(), StringIO()
    with mock.patch("apps.bookings.management.commands.test_email.send_mail", side_effect=SMTPAuthenticationError(535, b"x")):
        call_command("test_email", "someone@example.com", stdout=out, stderr=err)
    assert "app password" in (out.getvalue() + err.getvalue()).lower()


# ---------- admin sees full payment details ----------
def test_admin_booking_list_has_payment_details(staff_client, user, make_event):
    from apps.bookings.models import Booking
    event = make_event(ticket_price=120, name="Gala Night")
    Booking.objects.create(user=user, event=event, tickets=3, price_per_ticket=120, total_price=360)
    r = staff_client.get("/api/bookings/")
    row = r.data[0]
    assert row["customer_name"] == "Alice Doe" and row["customer_username"] == "alice"
    assert row["customer_email"] == "alice@example.com"
    assert row["event_name"] == "Gala Night" and row["event_code"] == event.event_code
    assert (row["tickets"], row["price_per_ticket"], row["total_price"]) == (3, "120.00", "360.00")
