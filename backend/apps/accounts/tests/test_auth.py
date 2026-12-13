import pytest
from django.contrib.auth import get_user_model

User = get_user_model()
pytestmark = pytest.mark.django_db


@pytest.fixture(autouse=True)
def otp_off(settings):
    """These tests cover plain password login; the OTP step has its own file (test_otp.py)."""
    settings.OTP_REQUIRED = False

REGISTER = "/api/auth/register/"
LOGIN = "/api/auth/login/"
REFRESH = "/api/auth/refresh/"
LOGOUT = "/api/auth/logout/"
ME = "/api/auth/me/"

VALID = {
    "full_name": "Carol King",
    "username": "carol",
    "email": "carol@example.com",
    "password": "StrongPass123!",
    "confirm_password": "StrongPass123!",
}


def test_register_success_returns_tokens_and_hashes_password(api_client):
    r = api_client.post(REGISTER, VALID, format="json")
    assert r.status_code == 201
    assert {"access", "refresh", "user"} <= set(r.data)
    user = User.objects.get(username="carol")
    assert user.password != VALID["password"]          # stored hashed
    assert user.check_password(VALID["password"])
    assert user.is_staff is False
    assert "password" not in r.data["user"]


def test_register_duplicate_username(api_client, user):
    r = api_client.post(REGISTER, {**VALID, "username": "ALICE"}, format="json")
    assert r.status_code == 400 and "username" in r.data


def test_register_duplicate_email(api_client, user):
    r = api_client.post(REGISTER, {**VALID, "email": "Alice@Example.com"}, format="json")
    assert r.status_code == 400 and "email" in r.data


def test_register_password_mismatch(api_client):
    r = api_client.post(REGISTER, {**VALID, "confirm_password": "Different123!"}, format="json")
    assert r.status_code == 400 and "confirm_password" in r.data


def test_register_weak_password(api_client):
    r = api_client.post(REGISTER, {**VALID, "password": "123", "confirm_password": "123"}, format="json")
    assert r.status_code == 400 and "password" in r.data


def test_register_missing_fields(api_client):
    r = api_client.post(REGISTER, {"username": "x"}, format="json")
    assert r.status_code == 400
    assert {"full_name", "email", "password"} <= set(r.data)


def test_login_with_username(api_client, user):
    r = api_client.post(LOGIN, {"login": "alice", "password": "StrongPass123!"}, format="json")
    assert r.status_code == 200
    assert r.data["access"] and r.data["refresh"]
    assert r.data["user"]["username"] == "alice"


def test_login_with_email(api_client, user):
    r = api_client.post(LOGIN, {"login": "ALICE@example.com", "password": "StrongPass123!"}, format="json")
    assert r.status_code == 200


def test_login_invalid_password(api_client, user):
    r = api_client.post(LOGIN, {"login": "alice", "password": "wrong"}, format="json")
    assert r.status_code == 401


def test_login_unknown_user(api_client):
    r = api_client.post(LOGIN, {"login": "ghost", "password": "whatever123"}, format="json")
    assert r.status_code == 401


def test_protected_endpoint_requires_token(api_client):
    assert api_client.get(ME).status_code == 401


def test_me_with_valid_token(api_client, user):
    tokens = api_client.post(LOGIN, {"login": "alice", "password": "StrongPass123!"}, format="json").data
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {tokens['access']}")
    r = api_client.get(ME)
    assert r.status_code == 200 and r.data["email"] == "alice@example.com"


def test_refresh_returns_new_access_token(api_client, user):
    tokens = api_client.post(LOGIN, {"login": "alice", "password": "StrongPass123!"}, format="json").data
    r = api_client.post(REFRESH, {"refresh": tokens["refresh"]}, format="json")
    assert r.status_code == 200 and "access" in r.data


def test_logout_blacklists_refresh_token(api_client, user):
    tokens = api_client.post(LOGIN, {"login": "alice", "password": "StrongPass123!"}, format="json").data
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {tokens['access']}")
    assert api_client.post(LOGOUT, {"refresh": tokens["refresh"]}, format="json").status_code == 205
    assert api_client.post(REFRESH, {"refresh": tokens["refresh"]}, format="json").status_code == 401


def test_logout_requires_authentication(api_client):
    assert api_client.post(LOGOUT, {"refresh": "x"}, format="json").status_code == 401
