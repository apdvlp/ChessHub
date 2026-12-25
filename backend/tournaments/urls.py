from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    AdminBookingViewSet,
    AdminDashboardView,
    BookingDetailView,
    BookingListCreateView,
    CancelBookingView,
    HealthCheckView,
    HolidayDestroyView,
    HolidayListCreateView,
    TournamentSlotsView,
    TournamentViewSet,
)

router = DefaultRouter()
router.register("tournaments", TournamentViewSet, basename="tournaments")
router.register("admin/bookings", AdminBookingViewSet, basename="admin-bookings")

urlpatterns = [
    path("health/", HealthCheckView.as_view(), name="health-check"),
    path("bookings/", BookingListCreateView.as_view(), name="booking-list-create"),
    path("bookings/<int:pk>/", BookingDetailView.as_view(), name="booking-detail"),
    path("bookings/<int:pk>/cancel/", CancelBookingView.as_view(), name="booking-cancel"),
    path("admin/dashboard/", AdminDashboardView.as_view(), name="admin-dashboard"),
    path("holidays/", HolidayListCreateView.as_view(), name="holiday-list-create"),
    path("holidays/<int:pk>/", HolidayDestroyView.as_view(), name="holiday-destroy"),
    path("tournaments/<int:pk>/slots/", TournamentSlotsView.as_view(), name="tournament-slots"),
    path("", include(router.urls)),
]
