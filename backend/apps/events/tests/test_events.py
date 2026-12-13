import datetime as dt
from decimal import Decimal

import pytest
from django.db import IntegrityError, transaction
from django.utils import timezone

from apps.bookings.models import Booking
from apps.events.models import Event

pytestmark = pytest.mark.django_db
LIST = "/api/events/"


def detail(pk):
    return f"/api/events/{pk}/"


def payload(**overrides):
    start = timezone.localtime() + dt.timedelta(days=10)
    data = {
        "event_code": "NEW001",
        "name": "Cobalt Nights",
        "description": "Live electronic music.",
        "venue": "Skyline Arena",
        "category": "music",
        "date": start.date().isoformat(),
        "time": "20:00:00",
        "ticket_price": "250.00",
        "total_seats": 100,
    }
    data.update(overrides)
    return data


# ---------- model ----------
def test_event_code_unique_in_database(make_event):
    make_event(event_code="DUP1")
    with pytest.raises(IntegrityError), transaction.atomic():
        make_event(event_code="DUP1")


def test_has_started_flags(make_event, past_event):
    assert make_event().has_started is False
    assert past_event.has_started is True


# ---------- listing, search, filters ----------
def test_list_is_public_and_paginated(api_client, make_event):
    make_event()
    r = api_client.get(LIST)
    assert r.status_code == 200
    assert {"count", "results"} <= set(r.data) and r.data["count"] == 1


def test_search_by_name(api_client, make_event):
    make_event(name="Jazz Evening")
    make_event(name="Tech Summit")
    r = api_client.get(LIST, {"search": "jazz"})
    assert [e["name"] for e in r.data["results"]] == ["Jazz Evening"]


def test_search_by_venue(api_client, make_event):
    make_event(name="A", venue="Harbour Theatre")
    make_event(name="B", venue="City Dome")
    r = api_client.get(LIST, {"search": "harbour"})
    assert [e["name"] for e in r.data["results"]] == ["A"]


def test_venue_filter(api_client, make_event):
    make_event(name="A", venue="Harbour Theatre")
    make_event(name="B", venue="City Dome")
    r = api_client.get(LIST, {"venue": "dome"})
    assert [e["name"] for e in r.data["results"]] == ["B"]


def test_search_endpoint_works_like_list(api_client, make_event):
    make_event(name="Jazz Evening")
    make_event(name="Tech Summit")
    r = api_client.get("/api/events/search/", {"search": "tech"})
    assert r.status_code == 200 and r.data["count"] == 1


def test_category_filter(api_client, make_event):
    make_event(name="M", category="music")
    make_event(name="T", category="tech")
    r = api_client.get(LIST, {"category": "tech"})
    assert [e["name"] for e in r.data["results"]] == ["T"]


def test_date_range_filter(api_client, make_event):
    today = timezone.localdate()
    make_event(name="Soon", date=today + dt.timedelta(days=2))
    make_event(name="Later", date=today + dt.timedelta(days=30))
    r = api_client.get(LIST, {"date_from": (today + dt.timedelta(days=20)).isoformat()})
    assert [e["name"] for e in r.data["results"]] == ["Later"]
    r = api_client.get(LIST, {"date_to": (today + dt.timedelta(days=5)).isoformat()})
    assert [e["name"] for e in r.data["results"]] == ["Soon"]


def test_price_range_filter(api_client, make_event):
    make_event(name="Cheap", ticket_price=Decimal("20"))
    make_event(name="Mid", ticket_price=Decimal("100"))
    make_event(name="Pricey", ticket_price=Decimal("500"))
    r = api_client.get(LIST, {"min_price": 50, "max_price": 200})
    assert [e["name"] for e in r.data["results"]] == ["Mid"]


def test_upcoming_filter_hides_started_events(api_client, make_event, past_event):
    make_event(name="Future")
    r = api_client.get(LIST, {"upcoming": "true"})
    assert [e["name"] for e in r.data["results"]] == ["Future"]


def test_ordering_by_price(api_client, make_event):
    make_event(name="B", ticket_price=Decimal("300"))
    make_event(name="A", ticket_price=Decimal("100"))
    r = api_client.get(LIST, {"ordering": "-ticket_price"})
    assert [e["name"] for e in r.data["results"]] == ["B", "A"]


def test_retrieve_event(api_client, make_event):
    event = make_event()
    r = api_client.get(detail(event.pk))
    assert r.status_code == 200 and r.data["event_code"] == event.event_code
    assert r.data["has_started"] is False and r.data["is_sold_out"] is False


def test_retrieve_missing_event_404(api_client):
    assert api_client.get(detail(9999)).status_code == 404


# ---------- admin create / update / delete ----------
def test_admin_creates_event(staff_client):
    r = staff_client.post(LIST, payload(), format="json")
    assert r.status_code == 201
    event = Event.objects.get(event_code="NEW001")
    assert event.available_seats == event.total_seats == 100


def test_duplicate_event_code_rejected(staff_client, make_event):
    make_event(event_code="NEW001")
    r = staff_client.post(LIST, payload(), format="json")
    assert r.status_code == 400 and "event_code" in r.data


def test_non_admin_cannot_create_event(user_client):
    assert user_client.post(LIST, payload(), format="json").status_code == 403


def test_anonymous_cannot_create_event(api_client):
    assert api_client.post(LIST, payload(), format="json").status_code == 401


def test_admin_updates_event(staff_client, make_event):
    event = make_event()
    r = staff_client.put(detail(event.pk), payload(event_code=event.event_code, name="Renamed"), format="json")
    assert r.status_code == 200
    event.refresh_from_db()
    assert event.name == "Renamed"


def test_update_total_seats_keeps_booked_seats(staff_client, make_event):
    event = make_event(total_seats=50, available_seats=40)   # 10 already booked
    r = staff_client.patch(detail(event.pk), {"total_seats": 60}, format="json")
    assert r.status_code == 200
    event.refresh_from_db()
    assert event.available_seats == 50


def test_update_total_seats_below_booked_rejected(staff_client, make_event):
    event = make_event(total_seats=50, available_seats=40)
    r = staff_client.patch(detail(event.pk), {"total_seats": 5}, format="json")
    assert r.status_code == 400 and "total_seats" in r.data


def test_non_admin_cannot_update_or_delete(user_client, make_event):
    event = make_event()
    assert user_client.patch(detail(event.pk), {"name": "Hack"}, format="json").status_code == 403
    assert user_client.delete(detail(event.pk)).status_code == 403


def test_admin_deletes_event(staff_client, make_event):
    event = make_event()
    assert staff_client.delete(detail(event.pk)).status_code == 204
    assert not Event.objects.filter(pk=event.pk).exists()


def test_event_with_bookings_cannot_be_deleted(staff_client, user, make_event):
    event = make_event()
    Booking.objects.create(user=user, event=event, tickets=1, price_per_ticket=100, total_price=100)
    assert staff_client.delete(detail(event.pk)).status_code == 409
    assert Event.objects.filter(pk=event.pk).exists()


# ---------- add seats ----------
def add_url(pk):
    return f"/api/events/{pk}/add-seats/"


def test_admin_adds_seats(staff_client, make_event):
    event = make_event(total_seats=50, available_seats=20)
    r = staff_client.post(add_url(event.pk), {"seats": 10}, format="json")
    assert r.status_code == 200
    event.refresh_from_db()
    assert (event.total_seats, event.available_seats) == (60, 30)


@pytest.mark.parametrize("bad", [0, -5, "abc", 2.5, None, True])
def test_add_seats_invalid_quantity(staff_client, make_event, bad):
    event = make_event()
    r = staff_client.post(add_url(event.pk), {"seats": bad}, format="json")
    assert r.status_code == 400
    event.refresh_from_db()
    assert (event.total_seats, event.available_seats) == (50, 50)


def test_add_seats_non_admin_rejected(user_client, make_event):
    event = make_event()
    assert user_client.post(add_url(event.pk), {"seats": 5}, format="json").status_code == 403


def test_add_seats_anonymous_rejected(api_client, make_event):
    event = make_event()
    assert api_client.post(add_url(event.pk), {"seats": 5}, format="json").status_code == 401
