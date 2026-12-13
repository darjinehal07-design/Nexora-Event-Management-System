# NEXORA EVENTS: Event Ticket Booking System

> *Where Every Moment Becomes an Experience.*

A full-stack event ticket booking platform built with **Django REST Framework** and **React**. Users browse and search events, register, book and cancel tickets and receive an **email confirmation**. Admins create, edit and delete events, add seats and view all bookings. Every business rule is enforced in the backend and covered by automated tests.

## Features
- JWT authentication (register, login by email **or** username, refresh, logout with token blacklist)
- **Login codes (OTP):** after the password, a 6-digit code is sent by **email or SMS** and must be entered to finish logging in
- Event explorer with real backend search, category, date-range, price-range and venue filters, sorting, pagination, loading skeletons and empty states
- Booking with strict validation, seat management and cancellation (seats are returned)
- **Booking confirmation email** (Gmail ready), sent only after the booking is safely saved
- A centred **"Your booking is confirmed"** pop-up appears after every booking and stays until you close it (plus the confirmation email)
- Admin dashboard: statistics, event create / edit / delete, add seats, recent bookings
- Real contact form (emails you) and newsletter sign-up (stored in the database)
- Premium design: Midnight Black, Electric Cobalt, Azure Blue and Vermilion Orange palette, glassmorphism, fixed cinematic background (aurora, orbs, mesh, grid, particles, mouse spotlight), page transitions, `prefers-reduced-motion` support

## Technology
| Layer | Tools |
|---|---|
| Backend | Python, Django 5.2, Django REST Framework, Simple JWT, django-filter, SQLite (PostgreSQL compatible) |
| Frontend | React 19, Vite, Tailwind CSS 4, React Router, Axios, Framer Motion, react-hot-toast, lucide-react |
| Testing | pytest, pytest-django, Vitest, React Testing Library |

## Colour palette
| Role | Colour |
|---|---|
| Page background | Midnight Black `#050505` |
| Panels | Midnight Ink `#080F1B` |
| Primary buttons | Electric Cobalt `#173FAD` |
| Links, highlights, glow | Azure Blue `#329DD2` |
| Prices, badges, alerts | Vermilion Orange `#FF4C2B` |

## Architecture
```
backend/
  config/            settings, urls, shared pagination
  apps/
    accounts/        custom User, JWT views, admin permission
    events/          Event model, serializers, filters, services, seed_demo command
    bookings/        Booking model, services (book / cancel), emails, admin stats
    engagement/      newsletter, contact form, public stats
    common.py        strict whole-number validator
frontend/src/
  components/        GlassCard, EventCard, AnimatedBackground, Navbar, Modal ...
  pages/             Home, Events, EventDetails, MyBookings, AdminDashboard, ...
  services/          api.js (JWT + auto refresh), authService, eventService ...
  context/           AuthContext
  routes/            ProtectedRoute (login / admin only)
```
Views stay thin; business rules live in `services.py` so they are easy to read and test.

## Database
- **User**: username, email (unique), full_name, password (hashed), is_staff, is_active, date_joined
- **Event**: event_code (unique), name, description, venue, category, date, time, ticket_price, total_seats, available_seats, poster, created_at, updated_at. Database checks keep `available_seats` between 0 and `total_seats`.
- **Booking**: user, event, tickets, **price_per_ticket** (price copied at booking time), total_price, booking_date, status (confirmed / cancelled), cancelled_at
- **Subscriber**: email (newsletter)

## API
| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/auth/register/` `/login/` `/verify-otp/` `/resend-otp/` `/refresh/` | public |
| POST | `/api/auth/logout/` | logged in |
| GET | `/api/auth/me/` | logged in |
| GET | `/api/events/` and `/api/events/search/` | public. Query: `search, category, venue, date_from, date_to, min_price, max_price, upcoming, ordering, page, page_size` |
| GET | `/api/events/{id}/` | public |
| POST / PUT / PATCH / DELETE | `/api/events/` and `/api/events/{id}/` | admin |
| POST | `/api/events/{id}/book/` body `{"tickets": 2}` | logged in |
| POST | `/api/events/{id}/add-seats/` body `{"seats": 10}` | admin |
| GET | `/api/bookings/me/` | logged in |
| POST | `/api/bookings/{id}/cancel/` | owner only |
| GET | `/api/bookings/` and `/api/bookings/stats/` | admin |
| POST | `/api/newsletter/` `/api/contact/` | public |
| GET | `/api/stats/` | public |

Login is two steps: `POST /api/auth/login/` with `{"login": "email-or-username", "password": "...", "channel": "email" | "phone"}` returns `{otp_required, challenge, destination}` and sends the code; `POST /api/auth/verify-otp/` with `{"challenge": "...", "code": "123456"}` returns the JWT tokens.

## Business rules (all tested)
Unique event code (database enforced) · tickets must be a whole number from 1 up to the seats left (2.5, 2.0, true, "abc", 0 and negatives are rejected and never change seats) · no booking after the event has started · price stored at booking time · only the owner can cancel, only before the event starts, never twice, and seats return · admin-only event management and add-seats · overselling prevented with a database transaction, row lock (PostgreSQL), SQLite immediate write lock and a conditional atomic seat update.

## Installation

### Backend (Windows PowerShell shown; macOS / Linux commands in comments)
```powershell
cd backend
python -m venv venv
venv\Scripts\Activate.ps1          # macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
copy .env.example .env             # macOS/Linux: cp .env.example .env
python -c "import secrets; print(secrets.token_urlsafe(50))"   # paste the result as SECRET_KEY in .env
python manage.py migrate
python manage.py seed_demo         # demo users + 12 events with generated posters
python manage.py runserver
```
Demo logins created by `seed_demo` (for local testing only): **admin / Admin@12345** and **demo / Demo@12345**.

### Frontend (second terminal)
```powershell
cd frontend
npm install
copy .env.example .env
npm run dev                        # http://localhost:5173
```
The admin dashboard is at `/admin` after logging in as `admin`.

## Login codes (OTP) by email or SMS
- **Email codes** use the same Gmail setup as booking emails (below). With no Gmail set up, the email is printed in the backend terminal, so you can copy the code from there.
- **SMS codes** go to the phone number saved on the account (optional field on the register page). By default the SMS text is **printed in the backend terminal**. For real SMS set `SMS_BACKEND=twilio` and the three `TWILIO_*` values in `backend/.env`. The Twilio path has unit tests but has **not been tried against a live Twilio account**.
- Codes expire after 5 minutes, allow 5 wrong tries, can be resent after 30 seconds, are stored only as a hash and work once.
- To switch the second step off, set `OTP_REQUIRED=False` in `backend/.env`.
- After pulling this version run `python manage.py migrate` once (it adds the phone number and OTP tables). `seed_demo` gives the demo accounts phone numbers so you can try the SMS option.

## Booking confirmation emails with Gmail
Without setup, emails are **only printed in the backend terminal** (demo mode), and the booking pop-up says so. To receive real emails:
1. In your Google account turn on **2-Step Verification**.
2. Create an **App Password** at https://myaccount.google.com/apppasswords (16 characters).
3. In `backend/.env` fill in just two lines: `EMAIL_HOST_USER=your-address@gmail.com` and `EMAIL_HOST_PASSWORD=your-app-password` (spaces are fine). Real sending turns on automatically.
4. Restart the backend, then check it: `python manage.py test_email your-address@gmail.com`. It prints the exact problem if something is wrong.

The email goes to the address the customer registered with. If sending fails the booking still succeeds, the pop-up tells the user, and the reason is printed in the backend terminal.

## Tests
```powershell
cd backend ; pytest -v              # backend
cd frontend ; npm test              # frontend
```
Latest results, with full output in `docs/`:
| Suite | Passed | Failed |
|---|---|---|
| Backend (pytest) | **128** | 0 |
| Frontend (Vitest) | **46** | 0 |

Backend tests were written first (they failed before the code existed), then the code was written to make them pass. The concurrency test starts 6 simultaneous bookings for 2 seats and checks exactly 2 succeed. It was run repeatedly with consistent results.

## Screenshots
Add your own screenshots to `docs/screenshots/` and link them here.

## My AI Usage
*(Edit this honestly to match what you really did.)* Claude (Anthropic) generated the first version of the Django backend, React frontend, tests and this README from my written requirements. I reviewed the code, ran the tests myself, and changed: ______. Save the real, unedited chat export in `prompts/` (see `prompts/README.md`).

## Limitations and future improvements
- Payments are not integrated; "total price" is calculated but not charged.
- Event posters are stored on local disk; use cloud storage in production.
- No rate limiting on the contact and newsletter endpoints.
- An event that already has bookings cannot be deleted (protects booking history).
- Real concurrency guarantees are strongest on PostgreSQL; SQLite relies on serialised writes.
- Testimonials on the home page are sample text.
