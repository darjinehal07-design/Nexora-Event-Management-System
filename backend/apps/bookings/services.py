"""Booking business rules. Views stay thin; everything important happens here."""
from django.db import transaction
from django.db.models import F
from django.utils import timezone
from rest_framework.exceptions import NotFound, ValidationError

from apps.common import parse_positive_int
from apps.events.models import Event

from .emails import send_booking_confirmation
from .models import Booking


def book_tickets(user, event_id, tickets):
    """Book `tickets` seats for `user`. All-or-nothing and safe against overselling."""
    tickets = parse_positive_int(tickets, "tickets")

    with transaction.atomic():
        # select_for_update locks the event row (PostgreSQL). SQLite serialises writers instead.
        try:
            event = Event.objects.select_for_update().get(pk=event_id)
        except Event.DoesNotExist:
            raise NotFound("Event not found.")

        if event.has_started:
            raise ValidationError({"detail": ["Booking is closed because this event has already started."]})
        if event.available_seats == 0:
            raise ValidationError({"detail": ["Sorry, this event is sold out."]})
        if tickets > event.available_seats:
            raise ValidationError({"tickets": [f"Only {event.available_seats} seats are left."]})

        # Atomic "decrease only if enough seats" - a second safety net against overselling.
        updated = Event.objects.filter(pk=event.pk, available_seats__gte=tickets).update(
            available_seats=F("available_seats") - tickets
        )
        if not updated:
            raise ValidationError({"tickets": ["Those seats were just taken. Please try fewer tickets."]})

        booking = Booking.objects.create(
            user=user,
            event=event,
            tickets=tickets,
            price_per_ticket=event.ticket_price,          # price snapshot
            total_price=event.ticket_price * tickets,
        )
        # Send the email only after the database transaction has really committed.
        def send_email():
            booking.email_status = send_booking_confirmation(booking.pk)   # "sent", "console" or "failed"

        transaction.on_commit(send_email)

    return booking


def cancel_booking(user, booking_id):
    """Cancel one of the user's own bookings and give the seats back."""
    with transaction.atomic():
        try:
            booking = Booking.objects.select_for_update().get(pk=booking_id, user=user)
        except Booking.DoesNotExist:
            raise NotFound("Booking not found.")   # also hides other people's bookings

        if booking.status == Booking.Status.CANCELLED:
            raise ValidationError({"detail": ["This booking is already cancelled."]})

        event = Event.objects.select_for_update().get(pk=booking.event_id)
        if event.has_started:
            raise ValidationError({"detail": ["This event has already started, so the booking cannot be cancelled."]})

        Event.objects.filter(pk=event.pk).update(available_seats=F("available_seats") + booking.tickets)
        booking.status = Booking.Status.CANCELLED
        booking.cancelled_at = timezone.now()
        booking.save(update_fields=["status", "cancelled_at"])

    booking.refresh_from_db()
    return booking
