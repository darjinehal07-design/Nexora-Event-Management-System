"""Shared pytest fixtures used by every app's tests."""
import itertools
from datetime import timedelta
from decimal import Decimal

import pytest
from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework.test import APIClient

User = get_user_model()
_counter = itertools.count(1)


@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def user(db):
    return User.objects.create_user(
        username="alice", email="alice@example.com", password="Str0ng!Pass99", full_name="Alice Doe"
    )


@pytest.fixture
def other_user(db):
    return User.objects.create_user(
        username="bob", email="bob@example.com", password="Str0ng!Pass99", full_name="Bob Roe"
    )


@pytest.fixture
def admin_user(db):
    return User.objects.create_user(
        username="admin", email="admin@example.com", password="Str0ng!Pass99",
        full_name="Admin User", is_staff=True,
    )


def _client_for(user):
    client = APIClient()
    client.force_authenticate(user=user)
    return client


@pytest.fixture
def user_client(user):
    return _client_for(user)


@pytest.fixture
def other_client(other_user):
    return _client_for(other_user)


@pytest.fixture
def admin_client(admin_user):
    return _client_for(admin_user)


@pytest.fixture
def make_event(db):
    """Factory: make_event(total_seats=10, days=7, ...) -> saved Event."""
    from apps.events.models import Event

    def _make(**overrides):
        n = next(_counter)
        when = timezone.localtime() + timedelta(days=overrides.pop("days", 7))
        seats = overrides.pop("total_seats", 10)
        data = dict(
            event_code=f"EVT-{n:04d}",
            name=f"Test Event {n}",
            description="A test event.",
            venue="Grand Hall",
            category="concert",
            date=when.date(),
            time=when.time().replace(microsecond=0),
            ticket_price=Decimal("50.00"),
            total_seats=seats,
            available_seats=seats,
        )
        data.update(overrides)
        return Event.objects.create(**data)

    return _make
