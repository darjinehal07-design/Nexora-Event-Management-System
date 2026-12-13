"""Send an SMS. Two backends, chosen with SMS_BACKEND in .env:
  console - prints the message in the backend terminal (default, for development)
  twilio  - real SMS through Twilio's REST API (no extra library needed)
"""
import base64
import urllib.parse
import urllib.request

from django.conf import settings


def send_sms(to, message):
    if settings.SMS_BACKEND == "twilio":
        _send_with_twilio(to, message)
    else:
        print(f"\n[SMS to {to}] {message}\n", flush=True)


def _send_with_twilio(to, message):
    sid, token = settings.TWILIO_ACCOUNT_SID, settings.TWILIO_AUTH_TOKEN
    url = f"https://api.twilio.com/2010-04-01/Accounts/{sid}/Messages.json"
    body = urllib.parse.urlencode({"To": to, "From": settings.TWILIO_FROM_NUMBER, "Body": message}).encode()
    request = urllib.request.Request(url, data=body, method="POST")
    credentials = base64.b64encode(f"{sid}:{token}".encode()).decode()
    request.add_header("Authorization", f"Basic {credentials}")
    urllib.request.urlopen(request, timeout=10)   # raises on any HTTP error
