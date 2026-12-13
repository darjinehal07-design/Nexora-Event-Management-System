"""Booking confirmation email (works with Gmail SMTP or the console backend)."""
import logging
from smtplib import SMTPAuthenticationError, SMTPException

from django.conf import settings
from django.core.mail import send_mail

from config.mail import CONSOLE_BACKEND

from .models import Booking

logger = logging.getLogger(__name__)


def explain_email_error(exc):
    """Turn a mail exception into a sentence a beginner can act on."""
    if isinstance(exc, SMTPAuthenticationError):
        return ("Gmail rejected the login. Use a 16-character Google App Password in EMAIL_HOST_PASSWORD "
                "(not your normal Gmail password) and make sure 2-Step Verification is on.")
    if isinstance(exc, (TimeoutError, ConnectionError, OSError)):
        return "Could not reach the email server. Check your internet connection and EMAIL_HOST / EMAIL_PORT."
    if isinstance(exc, SMTPException):
        return f"The email server refused the message: {exc}"
    return f"Unexpected email error: {exc}"


def send_booking_confirmation(booking_id):
    """Email the customer. Never raises: a mail problem must not break a booking.

    Returns "sent", "console" (only printed in the backend terminal) or "failed".
    """
    try:
        booking = Booking.objects.select_related("user", "event").get(pk=booking_id)
        event, user = booking.event, booking.user
        when = f"{event.date:%A, %d %B %Y} at {event.time:%I:%M %p}"

        subject = f"Booking confirmed: {event.name} (#{booking.pk})"
        text = (
            f"Hi {user.full_name or user.username},\n\n"
            f"Your booking is confirmed.\n\n"
            f"Booking ID : #{booking.pk}\n"
            f"Event      : {event.name} ({event.event_code})\n"
            f"When       : {when}\n"
            f"Venue      : {event.venue}\n"
            f"Tickets    : {booking.tickets} x {booking.price_per_ticket}\n"
            f"Total paid : {booking.total_price}\n\n"
            f"Thank you for booking with Nexora Events.\n"
            f"Where Every Moment Becomes an Experience.\n"
        )
        html = f"""
        <div style="background:#050505;padding:24px;font-family:Arial,sans-serif;color:#E8ECF5">
          <div style="max-width:520px;margin:auto;background:#080F1B;border:1px solid #173FAD;border-radius:14px;padding:28px">
            <h1 style="margin:0 0 4px;color:#329DD2;letter-spacing:2px">NEXORA EVENTS</h1>
            <p style="color:#9CA3AF;margin-top:0">Your booking is confirmed</p>
            <h2 style="color:#fff;margin-bottom:4px">{event.name}</h2>
            <p style="margin:0">{when}<br>{event.venue}</p>
            <table style="width:100%;margin-top:18px;border-collapse:collapse">
              <tr><td style="padding:6px 0;color:#9CA3AF">Booking ID</td><td align="right">#{booking.pk}</td></tr>
              <tr><td style="padding:6px 0;color:#9CA3AF">Tickets</td><td align="right">{booking.tickets} x {booking.price_per_ticket}</td></tr>
              <tr><td style="padding:6px 0;color:#9CA3AF">Total</td><td align="right" style="color:#FF4C2B;font-size:18px"><b>{booking.total_price}</b></td></tr>
            </table>
          </div>
        </div>"""
        send_mail(subject, text, settings.DEFAULT_FROM_EMAIL, [user.email], html_message=html)
    except Exception as exc:  # noqa: BLE001 - deliberately broad, see docstring
        logger.error("BOOKING EMAIL FAILED for booking %s: %s", booking_id, explain_email_error(exc))
        return "failed"

    if settings.EMAIL_BACKEND == CONSOLE_BACKEND:
        logger.warning("Email printed in this terminal only. Add EMAIL_HOST_USER and EMAIL_HOST_PASSWORD to backend/.env to send real emails.")
        return "console"
    return "sent"
