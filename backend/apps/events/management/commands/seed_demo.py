"""python manage.py seed_demo  - creates demo users, events and generated poster images."""
import datetime as dt
import io
import random
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from django.utils import timezone
from PIL import Image, ImageDraw, ImageFont

from apps.events.models import Event

User = get_user_model()

# (code, name, category, venue, days from now, hour, price, seats, description)
DEMO_EVENTS = [
    ("NX-MUS-01", "Aurora Live: Electric Dreams", "music", "Skyline Arena, Mumbai", 9, 20, 2499, 120, "A cinematic night of electronic music with live visuals and a 360-degree light show."),
    ("NX-TEC-02", "Future Stack Summit 2027", "tech", "Convention Centre, Bengaluru", 14, 10, 1999, 300, "One day of talks on AI, cloud and developer tooling from engineers building the next decade."),
    ("NX-SPO-03", "City Derby: Finals Night", "sports", "Narendra Modi Stadium, Ahmedabad", 20, 19, 899, 500, "The season finale under floodlights. Arrive early for the fan zone and food stalls."),
    ("NX-ART-04", "The Glass Theatre: Opening Gala", "arts", "Royal Opera House, Mumbai", 6, 19, 3200, 80, "A black-tie opening night of contemporary theatre with a post-show reception."),
    ("NX-FOO-05", "Midnight Street Food Festival", "food", "Riverfront, Ahmedabad", 11, 18, 399, 400, "Forty chefs, one riverfront. Taste regional street food and live cooking showdowns."),
    ("NX-BUS-06", "Founders Circle Mixer", "business", "The Leela, Delhi", 17, 17, 1499, 150, "An evening of curated introductions between founders, operators and investors."),
    ("NX-COM-07", "Laugh Riot: Stand-up Special", "comedy", "Comedy Cellar, Pune", 5, 21, 799, 90, "Five of the country's sharpest comics in one late-night lineup."),
    ("NX-MUS-08", "Indigo Jazz Sessions", "music", "Blue Frog, Bengaluru", 23, 20, 1299, 70, "Intimate live jazz with a rotating cast of guest players."),
    ("NX-TEC-09", "Hack the Night 24h", "tech", "Innovation Hub, Hyderabad", 28, 9, 499, 200, "A 24-hour hackathon with mentors, prizes and a very large amount of coffee."),
    ("NX-SPO-10", "Sunrise Marathon 10K", "sports", "Marine Drive, Mumbai", 32, 6, 599, 1000, "A flat, fast 10K along the coast. Timing chips and finisher medals included."),
    ("NX-ART-11", "Light & Shadow Art Walk", "arts", "National Gallery, Delhi", 8, 16, 699, 60, "A guided evening through new light installations from emerging artists."),
    ("NX-FOO-12", "Chef's Table: Seven Courses", "food", "Taj Lands End, Mumbai", 13, 20, 4999, 24, "A seven-course tasting menu with wine pairing, hosted by the head chef."),
]

PALETTES = {  # gradient start, gradient end, glow colour
    "music": ("#080F1B", "#173FAD", "#329DD2"),
    "tech": ("#050505", "#0D1B42", "#329DD2"),
    "sports": ("#080F1B", "#173FAD", "#FF4C2B"),
    "arts": ("#0D1B42", "#173FAD", "#FF4C2B"),
    "food": ("#080F1B", "#7a2312", "#FF4C2B"),
    "business": ("#050505", "#173FAD", "#E8ECF5"),
    "comedy": ("#0D1B42", "#329DD2", "#FF4C2B"),
}


def make_poster(name, category, seed):
    """Draw a simple branded poster with Pillow and return JPEG bytes."""
    rng = random.Random(seed)
    w, h = 900, 560
    c1, c2, glow = PALETTES[category]
    img = Image.new("RGB", (w, h), c1)
    draw = ImageDraw.Draw(img)
    r1, r2 = Image.new("RGB", (1, 1), c1).getpixel((0, 0)), Image.new("RGB", (1, 1), c2).getpixel((0, 0))
    for x in range(w):                      # left-to-right gradient
        t = x / w
        draw.line([(x, 0), (x, h)], fill=tuple(int(a + (b - a) * t) for a, b in zip(r1, r2)))
    overlay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    for _ in range(5):                      # soft glowing circles
        r = rng.randint(80, 220)
        x, y = rng.randint(0, w), rng.randint(0, h)
        rgb = tuple(int(glow.lstrip("#")[i:i + 2], 16) for i in (0, 2, 4))
        od.ellipse([x - r, y - r, x + r, y + r], fill=rgb + (rng.randint(28, 60),))
    img = Image.alpha_composite(img.convert("RGBA"), overlay).convert("RGB")
    draw = ImageDraw.Draw(img)
    font = ImageFont.load_default(size=54)
    small = ImageFont.load_default(size=26)
    words, lines, line = name.upper().split(), [], ""
    for word in words:                      # wrap the title
        if len(line + word) > 18:
            lines.append(line.strip()); line = ""
        line += word + " "
    lines.append(line.strip())
    y = h - 60 - 62 * len(lines)
    for text in lines:
        draw.text((48, y), text, font=font, fill="#FFFFFF"); y += 62
    draw.text((48, 40), "NEXORA EVENTS", font=small, fill="#E8ECF5")
    buf = io.BytesIO()
    img.save(buf, "JPEG", quality=85)
    return buf.getvalue()


class Command(BaseCommand):
    help = "Create demo users and events (safe to run more than once)."

    def add_arguments(self, parser):
        parser.add_argument("--events-only", action="store_true",
                            help="Only create events, no demo logins. Use this on the live site.")

    def handle(self, *args, **options):
        if not options["events_only"]:
            self.create_demo_users()
        self.create_events()

    def create_demo_users(self):
        if not User.objects.filter(username="admin").exists():
            User.objects.create_superuser("admin", "admin@nexora.local", "Admin@12345", full_name="Nexora Admin")
            self.stdout.write("Admin user created  ->  login: admin / Admin@12345")
        if not User.objects.filter(username="demo").exists():
            User.objects.create_user("demo", "demo@nexora.local", "Demo@12345", full_name="Demo User")
            self.stdout.write("Demo user created   ->  login: demo / Demo@12345")
        # Give the demo accounts a phone number so the "code by SMS" login can be tried.
        User.objects.filter(username="admin", phone="").update(phone="+919999900001")
        User.objects.filter(username="demo", phone="").update(phone="+919999900002")

    def create_events(self):
        today = timezone.localdate()
        created = 0
        for i, (code, name, cat, venue, days, hour, price, seats, desc) in enumerate(DEMO_EVENTS):
            event, was_new = Event.objects.get_or_create(
                event_code=code,
                defaults=dict(
                    name=name, category=cat, venue=venue, description=desc,
                    date=today + dt.timedelta(days=days), time=dt.time(hour, 0),
                    ticket_price=Decimal(price), total_seats=seats, available_seats=seats,
                ),
            )
            # Draw the poster for new events, and again if the file was lost (Render wipes the disk on restart).
            if was_new or not event.poster or not event.poster.storage.exists(event.poster.name):
                event.poster.save(f"{code.lower()}.jpg", ContentFile(make_poster(name, cat, i)), save=True)
            if was_new:
                created += 1
        self.stdout.write(self.style.SUCCESS(f"Done. {created} new events created."))