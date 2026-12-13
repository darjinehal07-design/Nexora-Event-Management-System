import pytest
from django.core import mail

from apps.engagement.models import Subscriber

pytestmark = pytest.mark.django_db


def test_newsletter_subscribe_and_duplicate(api_client):
    assert api_client.post("/api/newsletter/", {"email": "fan@example.com"}, format="json").status_code == 201
    assert api_client.post("/api/newsletter/", {"email": "FAN@example.com"}, format="json").status_code == 200
    assert Subscriber.objects.count() == 1


def test_newsletter_invalid_email(api_client):
    assert api_client.post("/api/newsletter/", {"email": "nope"}, format="json").status_code == 400


def test_contact_form_sends_email(api_client):
    r = api_client.post("/api/contact/", {"name": "Ann", "email": "ann@example.com", "message": "Hello team"}, format="json")
    assert r.status_code == 200
    assert len(mail.outbox) == 1 and "Hello team" in mail.outbox[0].body


def test_contact_form_requires_message(api_client):
    assert api_client.post("/api/contact/", {"name": "Ann", "email": "ann@example.com"}, format="json").status_code == 400


def test_public_stats(api_client, make_event):
    make_event()
    r = api_client.get("/api/stats/")
    assert r.status_code == 200 and r.data["upcoming_events"] == 1
