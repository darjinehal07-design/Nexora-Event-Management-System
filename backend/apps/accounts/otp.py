"""One-time passwords for login: create, send, verify and resend a 6-digit code."""
import hashlib
import hmac
import logging
import secrets
from datetime import timedelta

from django.conf import settings
from django.core.mail import send_mail
from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import APIException, NotFound, Throttled, ValidationError

from .models import OTPChallenge
from .sms import send_sms

logger = logging.getLogger(__name__)


class CodeDeliveryFailed(APIException):
    status_code = 503
    default_detail = "We could not send your verification code. Please try again in a moment."


# ---------- small helpers ----------
def generate_code():
    return f"{secrets.randbelow(10**6):06d}"


def hash_code(challenge_id, code):
    return hmac.new(settings.SECRET_KEY.encode(), f"{challenge_id}:{code}".encode(), hashlib.sha256).hexdigest()


def mask_email(email):
    name, _, domain = email.partition("@")
    return f"{name[:1]}***@{domain}"


def mask_phone(phone):
    return f"{phone[:3]}{'*' * max(len(phone) - 7, 0)}{phone[-4:]}"


def destination_for(challenge):
    user = challenge.user
    return mask_email(user.email) if challenge.channel == OTPChallenge.Channel.EMAIL else mask_phone(user.phone)


def is_demo_mode(challenge):
    """True while developing when the code is only printed in the backend terminal (nothing is really sent)."""
    if not settings.DEBUG:
        return False   # never reveal this in production
    if challenge.channel == OTPChallenge.Channel.PHONE:
        return settings.SMS_BACKEND != "twilio"
    return settings.EMAIL_BACKEND == "django.core.mail.backends.console.EmailBackend"


def describe(challenge):
    """The JSON the browser needs to show the 'enter your code' step."""
    return {
        "otp_required": True,
        "challenge": str(challenge.id),
        "channel": challenge.channel,
        "destination": destination_for(challenge),
        "expires_in": settings.OTP_EXPIRY_SECONDS,
        "resend_in": settings.OTP_RESEND_SECONDS,
        "demo_mode": is_demo_mode(challenge),
    }


# ---------- sending ----------
def _deliver(challenge, code):
    user = challenge.user
    minutes = settings.OTP_EXPIRY_SECONDS // 60
    if challenge.channel == OTPChallenge.Channel.PHONE:
        send_sms(user.phone, f"Nexora Events: your login code is {code}. It expires in {minutes} minutes. Do not share it.")
        return
    text = (f"Hi {user.full_name or user.username},\n\nYour Nexora Events login code is {code}\n\n"
            f"It expires in {minutes} minutes. If this wasn't you, ignore this email and do not share the code.\n")
    html = f"""<div style="background:#050505;padding:24px;font-family:Arial,sans-serif;color:#E8ECF5">
      <div style="max-width:440px;margin:auto;background:#080F1B;border:1px solid #173FAD;border-radius:14px;padding:28px;text-align:center">
        <h1 style="margin:0;color:#329DD2;letter-spacing:2px;font-size:20px">NEXORA EVENTS</h1>
        <p style="color:#9CA3AF">Your login code</p>
        <p style="font-size:38px;letter-spacing:10px;margin:12px 0;color:#fff"><b>{code}</b></p>
        <p style="color:#9CA3AF;font-size:13px">Expires in {minutes} minutes. Never share this code.</p>
      </div></div>"""
    send_mail("Your Nexora Events login code", text, settings.DEFAULT_FROM_EMAIL, [user.email], html_message=html)


def _issue_code(challenge):
    """Create a fresh code for the challenge, save its hash and send it."""
    code = generate_code()
    now = timezone.now()
    challenge.code_hash = hash_code(challenge.id, code)
    challenge.sent_at = now
    challenge.expires_at = now + timedelta(seconds=settings.OTP_EXPIRY_SECONDS)
    challenge.attempts = 0
    challenge.save()
    try:
        _deliver(challenge, code)
    except Exception:  # noqa: BLE001 - any mail/SMS problem means the user cannot log in right now
        logger.exception("Could not deliver login code (%s) to user %s", challenge.channel, challenge.user_id)
        raise CodeDeliveryFailed()


# ---------- the three steps ----------
def start_challenge(user, channel):
    if channel == OTPChallenge.Channel.PHONE and not user.phone:
        raise ValidationError({"channel": ["There is no phone number on this account. Choose email instead."]})
    challenge = OTPChallenge(user=user, channel=channel)
    try:
        _issue_code(challenge)
    except CodeDeliveryFailed:
        challenge.delete()
        raise
    return challenge


def verify_code(challenge_id, code):
    """Return the user if the code is right, otherwise raise a 400."""
    problem = None
    with transaction.atomic():
        try:
            challenge = OTPChallenge.objects.select_for_update().select_related("user").get(pk=challenge_id)
        except OTPChallenge.DoesNotExist:
            raise ValidationError({"code": ["This code is not valid. Please log in again."]})

        unusable = (challenge.is_used or challenge.expires_at <= timezone.now()
                    or challenge.attempts >= settings.OTP_MAX_ATTEMPTS or not challenge.user.is_active)
        if unusable:
            problem = "This code has expired or was used too many times. Request a new code."
        elif not hmac.compare_digest(challenge.code_hash, hash_code(challenge.id, str(code).strip())):
            challenge.attempts += 1
            challenge.save(update_fields=["attempts"])
            left = settings.OTP_MAX_ATTEMPTS - challenge.attempts
            problem = f"Incorrect code. {left} attempt{'s' if left != 1 else ''} left." if left else \
                "Too many incorrect codes. Request a new code."
        else:
            challenge.is_used = True
            challenge.save(update_fields=["is_used"])
            return challenge.user
    raise ValidationError({"code": [problem]})   # raised after the block so the attempt count is saved


def resend_code(challenge_id):
    try:
        challenge = OTPChallenge.objects.select_related("user").get(pk=challenge_id, is_used=False)
    except OTPChallenge.DoesNotExist:
        raise NotFound("This login session has ended. Please log in again.")
    wait = int((challenge.sent_at + timedelta(seconds=settings.OTP_RESEND_SECONDS) - timezone.now()).total_seconds()) + 1
    if wait > 0:
        raise Throttled(wait=wait, detail=f"Please wait {wait} seconds before requesting another code.")
    _issue_code(challenge)
    return challenge
