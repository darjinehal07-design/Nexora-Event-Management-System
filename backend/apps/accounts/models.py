import uuid

from django.contrib.auth.models import AbstractUser
from django.db import models
from django.utils import timezone


class User(AbstractUser):
    """Custom user: Django's AbstractUser (username, password, is_staff,
    is_active, date_joined ...) plus a unique email and a full name."""

    email = models.EmailField("email address", unique=True)
    full_name = models.CharField(max_length=150)
    phone = models.CharField(max_length=20, blank=True)   # optional, used for SMS login codes

    REQUIRED_FIELDS = ["email", "full_name"]

    def __str__(self):
        return self.username


class OTPChallenge(models.Model):
    """One pending login code. The code itself is never stored, only a hash of it."""

    class Channel(models.TextChoices):
        EMAIL = "email", "Email"
        PHONE = "phone", "Phone"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)   # unguessable id sent to the browser
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="otp_challenges")
    channel = models.CharField(max_length=5, choices=Channel.choices)
    code_hash = models.CharField(max_length=64)
    sent_at = models.DateTimeField(default=timezone.now)
    expires_at = models.DateTimeField()
    attempts = models.PositiveSmallIntegerField(default=0)
    is_used = models.BooleanField(default=False)

    def __str__(self):
        return f"OTP for {self.user} via {self.channel}"
