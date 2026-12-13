import django_filters
from django.db.models import Q
from django.utils import timezone
from django_filters.rest_framework import FilterSet

from .models import Event


class EventFilter(FilterSet):
    """?category= &date_from= &date_to= &min_price= &max_price= &venue= &upcoming=true"""

    date_from = django_filters.DateFilter(field_name="date", lookup_expr="gte")
    date_to = django_filters.DateFilter(field_name="date", lookup_expr="lte")
    min_price = django_filters.NumberFilter(field_name="ticket_price", lookup_expr="gte")
    max_price = django_filters.NumberFilter(field_name="ticket_price", lookup_expr="lte")
    venue = django_filters.CharFilter(field_name="venue", lookup_expr="icontains")
    upcoming = django_filters.BooleanFilter(method="filter_upcoming")

    class Meta:
        model = Event
        fields = ["category"]

    def filter_upcoming(self, queryset, name, value):
        if not value:
            return queryset
        now = timezone.localtime()
        return queryset.filter(Q(date__gt=now.date()) | Q(date=now.date(), time__gt=now.time()))
