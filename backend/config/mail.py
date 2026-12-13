"""Small helpers that decide how emails are sent (kept separate so they are easy to test)."""

CONSOLE_BACKEND = "django.core.mail.backends.console.EmailBackend"
SMTP_BACKEND = "django.core.mail.backends.smtp.EmailBackend"


def choose_email_backend(explicit, host_user, host_password):
    """Gmail username + app password present -> really send via SMTP.
    Otherwise print emails in the terminal (handy while developing)."""
    if host_user and host_password and explicit in ("", CONSOLE_BACKEND):
        return SMTP_BACKEND
    return explicit or CONSOLE_BACKEND


def clean_app_password(value):
    """Google shows app passwords as 'abcd efgh ijkl mnop'. Spaces must be removed."""
    return value.replace(" ", "").strip()
