import datetime as dt
import re
import uuid
from unittest import mock

import pytest
from django.core import mail
from django.utils import timezone

from apps.accounts import otp
from apps.accounts.models import OTPChallenge

pytestmark = pytest.mark.django_db

LOGIN = "/api/auth/login/"
VERIFY = "/api/auth/verify-otp/"
RESEND = "/api/auth/resend-otp/"
REGISTER = "/api/auth/register/"
PASSWORD = "StrongPass123!"


@pytest.fixture(autouse=True)
def otp_on(settings):
    settings.OTP_REQUIRED = True
    settings.OTP_EXPIRY_SECONDS = 300
    settings.OTP_MAX_ATTEMPTS = 5
    settings.OTP_RESEND_SECONDS = 30


@pytest.fixture
def phone_user(user):
    user.phone = "+919876543210"
    user.save()
    return user


def start_login(client, **extra):
    return client.post(LOGIN, {"login": "alice", "password": PASSWORD, **extra}, format="json")


def emailed_code():
    return re.search(r"\b(\d{6})\b", mail.outbox[-1].body).group(1)


# ---------- step 1: password ok -> a code is sent, no tokens yet ----------
def test_login_sends_email_code_and_no_tokens(api_client, user):
    r = start_login(api_client)
    assert r.status_code == 200
    assert r.data["otp_required"] is True and r.data["channel"] == "email"
    assert "access" not in r.data and "refresh" not in r.data
    assert user.email not in r.data["destination"]                       # masked
    assert len(mail.outbox) == 1 and mail.outbox[0].to == [user.email]
    assert re.fullmatch(r"\d{6}", emailed_code())


def test_wrong_password_sends_nothing(api_client, user):
    r = api_client.post(LOGIN, {"login": "alice", "password": "nope"}, format="json")
    assert r.status_code == 401 and len(mail.outbox) == 0
    assert OTPChallenge.objects.count() == 0


def test_code_is_stored_hashed(api_client, user):
    start_login(api_client)
    challenge = OTPChallenge.objects.get()
    assert emailed_code() not in challenge.code_hash and len(challenge.code_hash) == 64


def test_otp_can_be_switched_off(api_client, user, settings):
    settings.OTP_REQUIRED = False
    r = start_login(api_client)
    assert r.status_code == 200 and "access" in r.data and len(mail.outbox) == 0


def test_email_failure_returns_503(api_client, user):
    with mock.patch("apps.accounts.otp.send_mail", side_effect=OSError("smtp down")):
        r = start_login(api_client)
    assert r.status_code == 503
    assert OTPChallenge.objects.count() == 0


# ---------- phone channel ----------
def test_login_sends_sms_code_to_phone(api_client, phone_user):
    with mock.patch("apps.accounts.otp.send_sms") as send_sms:
        r = start_login(api_client, channel="phone")
    assert r.status_code == 200 and r.data["channel"] == "phone"
    to, message = send_sms.call_args.args
    assert to == "+919876543210" and re.search(r"\b\d{6}\b", message)
    assert "3210" in r.data["destination"] and "98765" not in r.data["destination"]
    assert len(mail.outbox) == 0


def test_phone_channel_without_phone_number_rejected(api_client, user):
    r = start_login(api_client, channel="phone")
    assert r.status_code == 400 and "channel" in r.data
    assert OTPChallenge.objects.count() == 0


def test_unknown_channel_rejected(api_client, user):
    assert start_login(api_client, channel="pigeon").status_code == 400


# ---------- step 2: verify ----------
def test_correct_code_returns_working_tokens(api_client, user):
    challenge = start_login(api_client).data["challenge"]
    r = api_client.post(VERIFY, {"challenge": challenge, "code": emailed_code()}, format="json")
    assert r.status_code == 200 and r.data["user"]["username"] == "alice"
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {r.data['access']}")
    assert api_client.get("/api/auth/me/").status_code == 200


def test_code_cannot_be_used_twice(api_client, user):
    challenge = start_login(api_client).data["challenge"]
    code = emailed_code()
    assert api_client.post(VERIFY, {"challenge": challenge, "code": code}, format="json").status_code == 200
    assert api_client.post(VERIFY, {"challenge": challenge, "code": code}, format="json").status_code == 400


def test_wrong_code_rejected_and_counted(api_client, user):
    challenge = start_login(api_client).data["challenge"]
    r = api_client.post(VERIFY, {"challenge": challenge, "code": "000000" if emailed_code() != "000000" else "111111"}, format="json")
    assert r.status_code == 400 and "access" not in r.data
    assert OTPChallenge.objects.get().attempts == 1


def test_challenge_locks_after_too_many_wrong_codes(api_client, user):
    challenge = start_login(api_client).data["challenge"]
    real = emailed_code()
    wrong = "000000" if real != "000000" else "111111"
    for _ in range(5):
        api_client.post(VERIFY, {"challenge": challenge, "code": wrong}, format="json")
    assert api_client.post(VERIFY, {"challenge": challenge, "code": real}, format="json").status_code == 400


def test_expired_code_rejected(api_client, user):
    challenge = start_login(api_client).data["challenge"]
    OTPChallenge.objects.update(expires_at=timezone.now() - dt.timedelta(seconds=1))
    assert api_client.post(VERIFY, {"challenge": challenge, "code": emailed_code()}, format="json").status_code == 400


def test_unknown_or_malformed_challenge_rejected(api_client):
    assert api_client.post(VERIFY, {"challenge": str(uuid.uuid4()), "code": "123456"}, format="json").status_code == 400
    assert api_client.post(VERIFY, {"challenge": "not-a-uuid", "code": "123456"}, format="json").status_code == 400
    assert api_client.post(VERIFY, {"challenge": str(uuid.uuid4())}, format="json").status_code == 400


# ---------- resend ----------
def test_resend_too_soon_is_throttled(api_client, user):
    challenge = start_login(api_client).data["challenge"]
    assert api_client.post(RESEND, {"challenge": challenge}, format="json").status_code == 429
    assert len(mail.outbox) == 1


def test_resend_issues_a_new_code_and_old_one_stops_working(api_client, user):
    challenge = start_login(api_client).data["challenge"]
    old = emailed_code()
    OTPChallenge.objects.update(sent_at=timezone.now() - dt.timedelta(seconds=60))
    assert api_client.post(RESEND, {"challenge": challenge}, format="json").status_code == 200
    new = emailed_code()
    assert len(mail.outbox) == 2
    if old != new:
        assert api_client.post(VERIFY, {"challenge": challenge, "code": old}, format="json").status_code == 400
    assert api_client.post(VERIFY, {"challenge": challenge, "code": new}, format="json").status_code == 200


# ---------- helpers + registration phone ----------
def test_masking():
    assert otp.mask_email("alice@example.com") == "a***@example.com"
    assert otp.mask_phone("+919876543210").endswith("3210") and "98765" not in otp.mask_phone("+919876543210")


def test_register_with_phone_normalises_it(api_client):
    body = {"full_name": "Dan", "username": "dan", "email": "dan@example.com", "password": PASSWORD,
            "confirm_password": PASSWORD, "phone": "98765 43210"}
    r = api_client.post(REGISTER, body, format="json")
    assert r.status_code == 201 and r.data["user"]["phone"] == "+919876543210"


def test_register_rejects_bad_phone(api_client):
    body = {"full_name": "Dan", "username": "dan", "email": "dan@example.com", "password": PASSWORD,
            "confirm_password": PASSWORD, "phone": "abc"}
    r = api_client.post(REGISTER, body, format="json")
    assert r.status_code == 400 and "phone" in r.data


def test_register_without_phone_still_works(api_client):
    body = {"full_name": "Dan", "username": "dan", "email": "dan@example.com", "password": PASSWORD, "confirm_password": PASSWORD}
    assert api_client.post(REGISTER, body, format="json").status_code == 201


# ---------- SMS backends ----------
def test_console_sms_prints_message(capsys, settings):
    from apps.accounts.sms import send_sms
    settings.SMS_BACKEND = "console"
    send_sms("+919876543210", "Your code is 123456")
    assert "123456" in capsys.readouterr().out


def test_twilio_sms_builds_the_right_request(settings):
    from apps.accounts.sms import send_sms
    settings.SMS_BACKEND = "twilio"
    settings.TWILIO_ACCOUNT_SID, settings.TWILIO_AUTH_TOKEN, settings.TWILIO_FROM_NUMBER = "ACtest", "secret", "+15005550006"
    with mock.patch("apps.accounts.sms.urllib.request.urlopen") as urlopen:
        send_sms("+919876543210", "Your code is 123456")
    request = urlopen.call_args.args[0]
    assert "ACtest/Messages.json" in request.full_url
    assert b"To=%2B919876543210" in request.data and b"123456" in request.data


# ---------- demo-mode notice (email/SMS only printed in the terminal) ----------
def test_demo_mode_flag_is_true_when_email_is_only_printed(api_client, user, settings):
    settings.DEBUG = True
    settings.EMAIL_BACKEND = "django.core.mail.backends.console.EmailBackend"
    r = start_login(api_client)
    assert r.status_code == 200 and r.data["demo_mode"] is True


def test_demo_mode_flag_is_false_when_email_is_really_sent(api_client, user, settings):
    settings.DEBUG = True
    settings.EMAIL_BACKEND = "django.core.mail.backends.smtp.EmailBackend"
    with mock.patch("apps.accounts.otp.send_mail"):
        r = start_login(api_client)
    assert r.data["demo_mode"] is False


def test_demo_mode_flag_is_never_shown_in_production(api_client, user, settings):
    settings.DEBUG = False
    settings.EMAIL_BACKEND = "django.core.mail.backends.console.EmailBackend"
    assert start_login(api_client).data["demo_mode"] is False


def test_demo_mode_flag_for_sms(api_client, phone_user, settings):
    settings.DEBUG = True
    settings.SMS_BACKEND = "console"
    assert start_login(api_client, channel="phone").data["demo_mode"] is True
