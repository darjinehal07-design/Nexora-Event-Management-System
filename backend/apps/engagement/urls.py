from django.urls import path

from .views import ContactView, NewsletterView, PublicStatsView

urlpatterns = [
    path("newsletter/", NewsletterView.as_view()),
    path("contact/", ContactView.as_view()),
    path("stats/", PublicStatsView.as_view()),
]
