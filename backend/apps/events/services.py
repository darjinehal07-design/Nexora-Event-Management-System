"""Business logic for events (kept out of the views)."""
from django.db import transaction
from django.db.models import F
from rest_framework.exceptions import NotFound

from apps.common import parse_positive_int

from .models import Event

MAX_SEATS_PER_REQUEST = 100_000


def add_seats(event_id, seats):
    """Add `seats` new seats to an event (total and available both grow)."""
    seats = parse_positive_int(seats, "seats", maximum=MAX_SEATS_PER_REQUEST)
    with transaction.atomic():
        updated = Event.objects.filter(pk=event_id).update(
            total_seats=F("total_seats") + seats,
            available_seats=F("available_seats") + seats,
        )
        if not updated:
            raise NotFound("Event not found.")
    return Event.objects.get(pk=event_id)
