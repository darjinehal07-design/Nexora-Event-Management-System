"""Shared pytest fixtures: users, API clients and an event factory."""
import datetime as dt
from decimal import Decimal

import pytest
from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework.test import APIClient

from apps.events.models import Event

User = get_user_model()


@pytest.fixture
def api_client():
    return APIClient()


def _client_for(user):
    client = APIClient()
    client.force_authenticate(user=user)
    return client


@pytest.fixture
def user(db):
    return User.objects.create_user(
        username="alice", email="alice@example.com", password="StrongPass123!", full_name="Alice Doe"
    )


@pytest.fixture
def other_user(db):
    return User.objects.create_user(
        username="bob", email="bob@example.com", password="StrongPass123!", full_name="Bob Roe"
    )


@pytest.fixture
def staff_user(db):
    return User.objects.create_user(
        username="boss", email="boss@example.com", password="StrongPass123!", full_name="Boss", is_staff=True
    )


@pytest.fixture
def user_client(user):
    return _client_for(user)


@pytest.fixture
def other_client(other_user):
    return _client_for(other_user)


@pytest.fixture
def staff_client(staff_user):
    return _client_for(staff_user)


@pytest.fixture
def make_event(db):
    """Factory: make_event(name="X", total_seats=10, available_seats=10, ...)"""
    counter = {"n": 0}

    def _make(**overrides):
        counter["n"] += 1
        start = timezone.localtime() + dt.timedelta(days=7)
        data = dict(
            event_code=f"EVT{counter['n']:03d}",
            name=f"Event {counter['n']}",
            description="A great event.",
            venue="Grand Hall",
            category="music",
            date=start.date(),
            time=dt.time(19, 0),
            ticket_price=Decimal("100.00"),
            total_seats=50,
            available_seats=50,
        )
        data.update(overrides)
        return Event.objects.create(**data)

    return _make


@pytest.fixture
def past_event(make_event):
    """An event that started two hours ago."""
    started = timezone.localtime() - dt.timedelta(hours=2)
    return make_event(date=started.date(), time=started.time().replace(microsecond=0))
