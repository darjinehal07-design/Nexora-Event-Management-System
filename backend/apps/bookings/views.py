from django.db.models import Sum
from rest_framework.generics import ListAPIView
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import IsAdminUser
from apps.events.models import Event

from .models import Booking
from .serializers import BookingSerializer
from .services import cancel_booking

ADMIN_RECENT_LIMIT = 500


class MyBookingsView(ListAPIView):
    """GET /api/bookings/me/ - the logged-in user's bookings, newest first."""

    serializer_class = BookingSerializer
    pagination_class = None

    def get_queryset(self):
        return Booking.objects.filter(user=self.request.user).select_related("event", "user")


class CancelBookingView(APIView):
    """POST /api/bookings/{id}/cancel/"""

    def post(self, request, booking_id):
        booking = cancel_booking(user=request.user, booking_id=booking_id)
        return Response(BookingSerializer(booking, context={"request": request}).data)


class AdminBookingListView(ListAPIView):
    """GET /api/bookings/ - bookings from all customers with payment details, newest first (admin only)."""

    serializer_class = BookingSerializer
    permission_classes = [IsAdminUser]
    pagination_class = None

    def get_queryset(self):
        return Booking.objects.select_related("event", "user")[:ADMIN_RECENT_LIMIT]


class AdminStatsView(APIView):
    """GET /api/bookings/stats/ - dashboard numbers (admin only)."""

    permission_classes = [IsAdminUser]

    def get(self, request):
        confirmed = Booking.objects.filter(status=Booking.Status.CONFIRMED)
        return Response({
            "total_events": Event.objects.count(),
            "total_bookings": confirmed.count(),
            "tickets_sold": confirmed.aggregate(n=Sum("tickets"))["n"] or 0,
            "available_seats": Event.objects.aggregate(n=Sum("available_seats"))["n"] or 0,
            "revenue": confirmed.aggregate(n=Sum("total_price"))["n"] or 0,
        })
