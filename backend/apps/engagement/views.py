from django.conf import settings
from django.core.mail import send_mail
from django.db.models import Sum
from django.utils import timezone
from rest_framework import serializers, status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import User
from apps.bookings.models import Booking
from apps.events.models import Event

from .models import Subscriber


class PublicView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []


class EmailSerializer(serializers.Serializer):
    email = serializers.EmailField()


class ContactSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=100)
    email = serializers.EmailField()
    message = serializers.CharField(max_length=3000)


class NewsletterView(PublicView):
    def post(self, request):
        serializer = EmailSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        _, created = Subscriber.objects.get_or_create(email=serializer.validated_data["email"].lower())
        return Response({"detail": "You're subscribed."}, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)


class ContactView(PublicView):
    def post(self, request):
        serializer = ContactSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        send_mail(
            subject=f"Nexora contact form: {data['name']}",
            message=f"From: {data['name']} <{data['email']}>\n\n{data['message']}",
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[settings.CONTACT_RECEIVER_EMAIL],
        )
        return Response({"detail": "Message sent. We'll reply soon."})


class PublicStatsView(PublicView):
    """Numbers for the landing page statistics section."""

    def get(self, request):
        now = timezone.localtime()
        upcoming = Event.objects.filter(date__gte=now.date()).count()
        sold = Booking.objects.filter(status="confirmed").aggregate(n=Sum("tickets"))["n"] or 0
        return Response({
            "upcoming_events": upcoming,
            "tickets_sold": sold,
            "members": User.objects.count(),
            "venues": Event.objects.values("venue").distinct().count(),
        })
