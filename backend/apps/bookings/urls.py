from django.urls import path

from .views import AdminBookingListView, AdminStatsView, CancelBookingView, MyBookingsView

urlpatterns = [
    path("me/", MyBookingsView.as_view()),
    path("stats/", AdminStatsView.as_view()),
    path("<int:booking_id>/cancel/", CancelBookingView.as_view()),
    path("", AdminBookingListView.as_view()),
]
