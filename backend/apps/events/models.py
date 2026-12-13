import datetime

from django.core.validators import MinValueValidator
from django.db import models
from django.db.models import F, Q
from django.utils import timezone


class Event(models.Model):
    class Category(models.TextChoices):
        MUSIC = "music", "Music"
        TECH = "tech", "Tech"
        SPORTS = "sports", "Sports"
        ARTS = "arts", "Arts & Theatre"
        FOOD = "food", "Food & Drink"
        BUSINESS = "business", "Business"
        COMEDY = "comedy", "Comedy"

    event_code = models.CharField(max_length=20, unique=True)      # DB enforces uniqueness
    name = models.CharField(max_length=200)
    description = models.TextField()
    venue = models.CharField(max_length=200)
    category = models.CharField(max_length=20, choices=Category.choices, default=Category.MUSIC)
    date = models.DateField()
    time = models.TimeField()
    ticket_price = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(0)])
    total_seats = models.PositiveIntegerField(validators=[MinValueValidator(1)])
    available_seats = models.PositiveIntegerField()                # never negative (DB check)
    poster = models.ImageField(upload_to="posters/", blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["date", "time"]
        indexes = [
            models.Index(fields=["date", "time"]),
            models.Index(fields=["category"]),
        ]
        constraints = [
            models.CheckConstraint(
                condition=Q(available_seats__lte=F("total_seats")),
                name="available_seats_not_above_total",
            )
        ]

    def __str__(self):
        return f"{self.event_code} - {self.name}"

    @property
    def starts_at(self):
        """Event start as a timezone-aware datetime."""
        return timezone.make_aware(datetime.datetime.combine(self.date, self.time))

    @property
    def has_started(self):
        return self.starts_at <= timezone.now()

    @property
    def is_sold_out(self):
        return self.available_seats == 0
