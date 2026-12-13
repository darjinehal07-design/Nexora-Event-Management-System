from django.conf import settings
from django.db import models
from django.db.models import Q

from apps.events.models import Event


class Booking(models.Model):
    class Status(models.TextChoices):
        CONFIRMED = "confirmed", "Confirmed"
        CANCELLED = "cancelled", "Cancelled"

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="bookings")
    # PROTECT: an event with bookings can't be deleted, so booking history is never lost.
    event = models.ForeignKey(Event, on_delete=models.PROTECT, related_name="bookings")
    tickets = models.PositiveIntegerField()
    # Price is copied at booking time, so later price changes never alter old bookings.
    price_per_ticket = models.DecimalField(max_digits=10, decimal_places=2)
    total_price = models.DecimalField(max_digits=12, decimal_places=2)
    booking_date = models.DateTimeField(auto_now_add=True)
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.CONFIRMED)
    cancelled_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-booking_date"]
        indexes = [
            models.Index(fields=["user", "-booking_date"]),
            models.Index(fields=["status"]),
        ]
        constraints = [
            models.CheckConstraint(condition=Q(tickets__gte=1), name="booking_tickets_at_least_one"),
        ]

    def __str__(self):
        return f"Booking #{self.pk} ({self.tickets} x {self.event.name})"

    @property
    def can_cancel(self):
        return self.status == self.Status.CONFIRMED and not self.event.has_started
