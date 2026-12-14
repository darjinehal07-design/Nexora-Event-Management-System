"""python manage.py create_admin

Creates the admin account from environment variables (ADMIN_USERNAME, ADMIN_EMAIL,
ADMIN_PASSWORD), so no password is written in the code. Safe to run on every deploy:
it never changes an account that already exists.
"""
import os

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand

User = get_user_model()


class Command(BaseCommand):
    help = "Create the admin account from the ADMIN_* environment variables (skips if it exists)."

    def handle(self, *args, **options):
        username = os.getenv("ADMIN_USERNAME", "").strip()
        email = os.getenv("ADMIN_EMAIL", "").strip()
        password = os.getenv("ADMIN_PASSWORD", "")
        if not (username and email and password):
            self.stdout.write("create_admin: ADMIN_* variables not set, skipping.")
            return
        if User.objects.filter(username__iexact=username).exists():
            self.stdout.write(f"create_admin: '{username}' already exists, nothing changed.")
            return
        User.objects.create_superuser(username=username, email=email, password=password, full_name="Site Admin")
        self.stdout.write(self.style.SUCCESS(f"create_admin: admin '{username}' created."))