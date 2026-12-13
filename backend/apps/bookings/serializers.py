from rest_framework import serializers

from .models import Booking


class BookingSerializer(serializers.ModelSerializer):
    event_id = serializers.IntegerField(source="event.id", read_only=True)
    event_name = serializers.CharField(source="event.name", read_only=True)
    event_code = serializers.CharField(source="event.event_code", read_only=True)
    event_date = serializers.DateField(source="event.date", read_only=True)
    event_time = serializers.TimeField(source="event.time", read_only=True)
    venue = serializers.CharField(source="event.venue", read_only=True)
    poster = serializers.ImageField(source="event.poster", read_only=True)
    customer_name = serializers.CharField(source="user.full_name", read_only=True)
    customer_email = serializers.CharField(source="user.email", read_only=True)
    customer_username = serializers.CharField(source="user.username", read_only=True)
    email_status = serializers.SerializerMethodField()   # only set right after booking
    can_cancel = serializers.BooleanField(read_only=True)

    class Meta:
        model = Booking
        fields = [
            "id", "event_id", "event_name", "event_code", "event_date", "event_time", "venue", "poster",
            "customer_name", "customer_username", "customer_email", "tickets", "price_per_ticket", "total_price",
            "booking_date", "status", "can_cancel", "email_status",
        ]
        read_only_fields = fields

    def get_email_status(self, obj):
        return getattr(obj, "email_status", None)
