"""python manage.py test_email you@gmail.com  - checks that email sending works."""
from django.conf import settings
from django.core.mail import send_mail
from django.core.management.base import BaseCommand

from apps.bookings.emails import explain_email_error
from config.mail import CONSOLE_BACKEND


class Command(BaseCommand):
    help = "Send a test email so you can check your Gmail settings."

    def add_arguments(self, parser):
        parser.add_argument("recipient", help="Email address that should receive the test message")

    def handle(self, *args, **options):
        recipient = options["recipient"]
        console = settings.EMAIL_BACKEND == CONSOLE_BACKEND
        self.stdout.write(f"Email mode : {'CONSOLE (printed here, not delivered)' if console else 'SMTP ' + settings.EMAIL_HOST}")
        self.stdout.write(f"Sending as : {settings.DEFAULT_FROM_EMAIL}")
        try:
            send_mail("Nexora Events test email", "If you can read this, email sending works.",
                      settings.DEFAULT_FROM_EMAIL, [recipient])
        except Exception as exc:  # noqa: BLE001
            self.stdout.write(self.style.ERROR(f"FAILED: {explain_email_error(exc)}"))
            return
        if console:
            self.stdout.write(self.style.WARNING(
                "The message was only printed above. Put EMAIL_HOST_USER and EMAIL_HOST_PASSWORD in backend/.env to send for real."))
        else:
            self.stdout.write(self.style.SUCCESS(f"Test email sent to {recipient}. Check the inbox (and the spam folder)."))
