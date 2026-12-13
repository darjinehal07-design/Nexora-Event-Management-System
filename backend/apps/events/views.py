from django.db.models import ProtectedError
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from apps.accounts.permissions import IsAdminUser
from apps.bookings.serializers import BookingSerializer
from apps.bookings.services import book_tickets

from .filters import EventFilter
from .models import Event
from .serializers import EventSerializer
from .services import add_seats as add_seats_to_event


class EventViewSet(viewsets.ModelViewSet):
    """Public: list / search / retrieve.  Logged-in: book.  Admin: create / edit / delete / add seats."""

    queryset = Event.objects.all()
    serializer_class = EventSerializer
    filterset_class = EventFilter
    search_fields = ["name", "venue", "event_code", "description"]
    ordering_fields = ["date", "ticket_price", "name", "created_at"]
    ordering = ["date", "time"]
    parser_classes = [JSONParser, MultiPartParser, FormParser]   # multipart = poster upload
    lookup_value_regex = r"\d+"

    def get_permissions(self):
        if self.action in ("list", "retrieve", "search"):
            return [AllowAny()]
        if self.action == "book":
            return [IsAuthenticated()]
        return [IsAdminUser()]

    @action(detail=False, methods=["get"])
    def search(self, request):
        """GET /api/events/search/ - same filters as the list endpoint."""
        return self.list(request)

    def destroy(self, request, *args, **kwargs):
        event = self.get_object()
        try:
            event.delete()
        except ProtectedError:
            return Response(
                {"detail": "This event already has bookings, so it cannot be deleted."},
                status=status.HTTP_409_CONFLICT,
            )
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=["post"])
    def book(self, request, pk=None):
        booking = book_tickets(user=request.user, event_id=pk, tickets=request.data.get("tickets"))
        return Response(BookingSerializer(booking, context={"request": request}).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"], url_path="add-seats")
    def add_seats(self, request, pk=None):
        event = add_seats_to_event(self.get_object().pk, request.data.get("seats"))
        return Response(self.get_serializer(event).data)
