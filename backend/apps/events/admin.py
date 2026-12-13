from django.contrib import admin

from .models import Event


@admin.register(Event)
class EventAdmin(admin.ModelAdmin):
    list_display = ("event_code", "name", "venue", "date", "ticket_price", "available_seats", "total_seats")
    search_fields = ("event_code", "name", "venue")
