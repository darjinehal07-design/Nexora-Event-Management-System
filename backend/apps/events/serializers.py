from rest_framework import serializers
from rest_framework.validators import UniqueValidator

from .models import Event


class EventSerializer(serializers.ModelSerializer):
    event_code = serializers.CharField(
        max_length=20,
        validators=[UniqueValidator(queryset=Event.objects.all(), message="An event with this event code already exists.")],
    )
    has_started = serializers.BooleanField(read_only=True)
    is_sold_out = serializers.BooleanField(read_only=True)

    class Meta:
        model = Event
        fields = [
            "id", "event_code", "name", "description", "venue", "category", "date", "time",
            "ticket_price", "total_seats", "available_seats", "poster",
            "has_started", "is_sold_out", "created_at", "updated_at",
        ]
        read_only_fields = ["available_seats", "created_at", "updated_at"]

    def validate(self, attrs):
        # An admin may not shrink an event below the seats already sold.
        if self.instance and "total_seats" in attrs:
            booked = self.instance.total_seats - self.instance.available_seats
            if attrs["total_seats"] < booked:
                raise serializers.ValidationError(
                    {"total_seats": [f"Cannot be lower than the {booked} seats already booked."]}
                )
        return attrs

    def create(self, validated_data):
        validated_data["available_seats"] = validated_data["total_seats"]   # new event: all seats free
        return super().create(validated_data)

    def update(self, instance, validated_data):
        if "total_seats" in validated_data:
            booked = instance.total_seats - instance.available_seats
            validated_data["available_seats"] = validated_data["total_seats"] - booked
        return super().update(instance, validated_data)
