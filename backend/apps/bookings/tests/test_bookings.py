import threading
from decimal import Decimal
from unittest import mock

import pytest
from django.core import mail
from django.db import connection

from apps.bookings.models import Booking
from apps.bookings.services import book_tickets

pytestmark = pytest.mark.django_db


def book_url(pk):
    return f"/api/events/{pk}/book/"


def cancel_url(pk):
    return f"/api/bookings/{pk}/cancel/"


def make_booking(user, event, tickets=2):
    """Create a confirmed booking and take the seats, like the service does."""
    event.available_seats -= tickets
    event.save()
    return Booking.objects.create(
        user=user, event=event, tickets=tickets,
        price_per_ticket=event.ticket_price, total_price=event.ticket_price * tickets,
    )


# ---------- creating bookings ----------
def test_successful_booking(user_client, user, make_event):
    event = make_event(ticket_price=Decimal("150.00"))
    r = user_client.post(book_url(event.pk), {"tickets": 2}, format="json")
    assert r.status_code == 201
    booking = Booking.objects.get()
    assert (booking.user, booking.event, booking.tickets, booking.status) == (user, event, 2, "confirmed")
    assert booking.price_per_ticket == Decimal("150.00")
    assert booking.booking_date is not None
    assert r.data["event_name"] == event.name


def test_book_one_ticket_decreases_seats(user_client, make_event):
    event = make_event(total_seats=10, available_seats=10)
    assert user_client.post(book_url(event.pk), {"tickets": 1}, format="json").status_code == 201
    event.refresh_from_db()
    assert event.available_seats == 9


def test_book_multiple_tickets_decreases_seats(user_client, make_event):
    event = make_event(total_seats=10, available_seats=10)
    assert user_client.post(book_url(event.pk), {"tickets": 4}, format="json").status_code == 201
    event.refresh_from_db()
    assert event.available_seats == 6


def test_total_price_is_calculated(user_client, make_event):
    event = make_event(ticket_price=Decimal("99.99"))
    r = user_client.post(book_url(event.pk), {"tickets": 3}, format="json")
    assert Decimal(r.data["total_price"]) == Decimal("299.97")


def test_booking_accepts_numeric_string(user_client, make_event):
    event = make_event()
    assert user_client.post(book_url(event.pk), {"tickets": "2"}, format="json").status_code == 201


@pytest.mark.parametrize("bad", [0, -1, 2.5, 2.0, "2.5", "abc", "", None, True, [1]])
def test_invalid_ticket_quantity_rejected_and_seats_untouched(user_client, make_event, bad):
    event = make_event(total_seats=10, available_seats=10)
    r = user_client.post(book_url(event.pk), {"tickets": bad}, format="json")
    assert r.status_code == 400
    event.refresh_from_db()
    assert event.available_seats == 10
    assert Booking.objects.count() == 0


def test_missing_ticket_field_rejected(user_client, make_event):
    event = make_event()
    assert user_client.post(book_url(event.pk), {}, format="json").status_code == 400


def test_more_tickets_than_available_rejected(user_client, make_event):
    event = make_event(total_seats=10, available_seats=3)
    r = user_client.post(book_url(event.pk), {"tickets": 4}, format="json")
    assert r.status_code == 400
    event.refresh_from_db()
    assert event.available_seats == 3


def test_sold_out_event_rejected(user_client, make_event):
    event = make_event(total_seats=10, available_seats=0)
    assert user_client.post(book_url(event.pk), {"tickets": 1}, format="json").status_code == 400


def test_past_event_cannot_be_booked(user_client, past_event):
    before = past_event.available_seats
    assert user_client.post(book_url(past_event.pk), {"tickets": 1}, format="json").status_code == 400
    past_event.refresh_from_db()
    assert past_event.available_seats == before


def test_booking_requires_login(api_client, make_event):
    event = make_event()
    assert api_client.post(book_url(event.pk), {"tickets": 1}, format="json").status_code == 401


def test_booking_unknown_event_404(user_client):
    assert user_client.post(book_url(9999), {"tickets": 1}, format="json").status_code == 404


def test_price_change_does_not_alter_existing_booking(user_client, make_event):
    event = make_event(ticket_price=Decimal("100.00"))
    user_client.post(book_url(event.pk), {"tickets": 2}, format="json")
    event.ticket_price = Decimal("500.00")
    event.save()
    booking = Booking.objects.get()
    assert booking.price_per_ticket == Decimal("100.00")
    assert booking.total_price == Decimal("200.00")


# ---------- my bookings ----------
def test_my_bookings_only_returns_own(user_client, user, other_user, make_event):
    event = make_event()
    make_booking(user, event)
    make_booking(other_user, event)
    r = user_client.get("/api/bookings/me/")
    assert r.status_code == 200 and len(r.data) == 1
    assert r.data[0]["can_cancel"] is True


def test_my_bookings_requires_login(api_client):
    assert api_client.get("/api/bookings/me/").status_code == 401


# ---------- cancelling ----------
def test_cancel_booking_returns_seats(user_client, user, make_event):
    event = make_event(total_seats=10, available_seats=10)
    booking = make_booking(user, event, tickets=3)
    r = user_client.post(cancel_url(booking.pk))
    assert r.status_code == 200 and r.data["status"] == "cancelled"
    booking.refresh_from_db(); event.refresh_from_db()
    assert booking.status == "cancelled" and event.available_seats == 10


def test_user_cannot_cancel_someone_elses_booking(other_client, user, make_event):
    event = make_event(total_seats=10, available_seats=10)
    booking = make_booking(user, event, tickets=2)
    assert other_client.post(cancel_url(booking.pk)).status_code == 404
    booking.refresh_from_db(); event.refresh_from_db()
    assert booking.status == "confirmed" and event.available_seats == 8


def test_double_cancellation_rejected(user_client, user, make_event):
    event = make_event(total_seats=10, available_seats=10)
    booking = make_booking(user, event, tickets=2)
    assert user_client.post(cancel_url(booking.pk)).status_code == 200
    assert user_client.post(cancel_url(booking.pk)).status_code == 400
    event.refresh_from_db()
    assert event.available_seats == 10            # seats returned only once


def test_cancel_after_event_started_rejected(user_client, user, past_event):
    booking = make_booking(user, past_event)
    seats = past_event.available_seats
    assert user_client.post(cancel_url(booking.pk)).status_code == 400
    booking.refresh_from_db(); past_event.refresh_from_db()
    assert booking.status == "confirmed" and past_event.available_seats == seats


def test_cancel_requires_login(api_client, user, make_event):
    booking = make_booking(user, make_event())
    assert api_client.post(cancel_url(booking.pk)).status_code == 401


# ---------- concurrency ----------
@pytest.mark.django_db(transaction=True)
def test_concurrent_bookings_never_oversell(user, make_event):
    event = make_event(total_seats=2, available_seats=2)
    results = []

    def worker():
        try:
            book_tickets(user=user, event_id=event.pk, tickets=1)
            results.append("ok")
        except Exception:
            results.append("fail")
        finally:
            connection.close()

    threads = [threading.Thread(target=worker) for _ in range(6)]
    for t in threads: t.start()
    for t in threads: t.join()

    event.refresh_from_db()
    assert results.count("ok") == 2
    assert event.available_seats == 0
    assert Booking.objects.filter(event=event).count() == 2


# ---------- confirmation email ----------
def test_booking_sends_one_confirmation_email(user_client, user, make_event, django_capture_on_commit_callbacks):
    event = make_event(name="Cobalt Nights")
    with django_capture_on_commit_callbacks(execute=True):
        user_client.post(book_url(event.pk), {"tickets": 2}, format="json")
    assert len(mail.outbox) == 1
    message = mail.outbox[0]
    assert message.to == [user.email]
    assert "Cobalt Nights" in message.subject and "Cobalt Nights" in message.body


def test_rejected_booking_sends_no_email(user_client, make_event, django_capture_on_commit_callbacks):
    event = make_event(total_seats=1, available_seats=1)
    with django_capture_on_commit_callbacks(execute=True):
        user_client.post(book_url(event.pk), {"tickets": 5}, format="json")
    assert len(mail.outbox) == 0


def test_email_failure_does_not_break_booking(user_client, make_event, django_capture_on_commit_callbacks):
    event = make_event()
    with mock.patch("apps.bookings.emails.send_mail", side_effect=OSError("smtp down")):
        with django_capture_on_commit_callbacks(execute=True):
            r = user_client.post(book_url(event.pk), {"tickets": 1}, format="json")
    assert r.status_code == 201 and Booking.objects.count() == 1


# ---------- admin ----------
def test_admin_stats(staff_client, user, make_event):
    event = make_event(total_seats=10, available_seats=10)
    make_booking(user, event, tickets=3)
    r = staff_client.get("/api/bookings/stats/")
    assert r.status_code == 200
    assert (r.data["total_events"], r.data["total_bookings"], r.data["tickets_sold"], r.data["available_seats"]) == (1, 1, 3, 7)


def test_admin_stats_non_admin_rejected(user_client):
    assert user_client.get("/api/bookings/stats/").status_code == 403


def test_admin_can_list_all_bookings(staff_client, user, other_user, make_event):
    event = make_event()
    make_booking(user, event); make_booking(other_user, event)
    r = staff_client.get("/api/bookings/")
    assert r.status_code == 200 and len(r.data) == 2


def test_booking_list_non_admin_rejected(user_client):
    assert user_client.get("/api/bookings/").status_code == 403


def test_admin_booking_list_is_not_capped_and_has_payment_details(staff_client, user, make_event):
    event = make_event(ticket_price=Decimal("250.00"), total_seats=500, available_seats=500)
    Booking.objects.bulk_create(
        Booking(user=user, event=event, tickets=2, price_per_ticket=Decimal("250.00"), total_price=Decimal("500.00"))
        for _ in range(55)
    )
    r = staff_client.get("/api/bookings/")
    assert r.status_code == 200 and len(r.data) == 55
    first = r.data[0]
    assert first["customer_name"] == "Alice Doe" and first["customer_email"] == "alice@example.com"
    assert first["event_name"] == event.name and first["tickets"] == 2
    assert first["price_per_ticket"] == "250.00" and first["total_price"] == "500.00"
