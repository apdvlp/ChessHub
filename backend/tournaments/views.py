from django.contrib.auth import get_user_model
from django.db.models import Count, Q, Sum
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status, viewsets
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsAdminRole, IsOrganizerOrAdmin, IsOwnerOrAdmin
from .models import Holiday, Tournament, TournamentBooking
from .serializers import (
    AdminBookingUpdateSerializer,
    HolidaySerializer,
    TournamentBookingSerializer,
    TournamentSerializer,
)

User = get_user_model()


class HealthCheckView(APIView):
    """Public health check endpoint."""

    permission_classes = [permissions.AllowAny]

    def get(self, request):
        return Response(
            {
                "status": "ok",
                "service": "ChessHub Tournament Booking Platform",
                "stack": "Django + DRF + React + MUI",
            },
            status=status.HTTP_200_OK,
        )


class TournamentViewSet(viewsets.ModelViewSet):
    """CBV ViewSet for browsing, creating, updating, and deleting tournaments."""

    serializer_class = TournamentSerializer

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [permissions.AllowAny()]
        return [IsOrganizerOrAdmin()]

    def get_queryset(self):
        queryset = Tournament.objects.select_related("organizer").prefetch_related("bookings")
        fmt = self.request.query_params.get("format")
        status_param = self.request.query_params.get("status")
        search = self.request.query_params.get("search")
        is_online = self.request.query_params.get("is_online")

        if fmt:
            queryset = queryset.filter(format__iexact=fmt)
        if status_param:
            queryset = queryset.filter(status__iexact=status_param)
        if is_online in ("true", "false"):
            queryset = queryset.filter(is_online=(is_online == "true"))
        if search:
            queryset = queryset.filter(
                Q(title__icontains=search)
                | Q(venue__icontains=search)
                | Q(description__icontains=search)
            )
        return queryset

    def perform_create(self, serializer):
        serializer.save(organizer=self.request.user)

    def perform_update(self, serializer):
        tournament = self.get_object()
        if not self.request.user.is_admin_role and tournament.organizer != self.request.user:
            raise PermissionDenied("You can only edit tournaments you created.")
        serializer.save()

    def perform_destroy(self, instance):
        if not self.request.user.is_admin_role and instance.organizer != self.request.user:
            raise PermissionDenied("You can only delete tournaments you created.")
        instance.delete()


class BookingListCreateView(generics.ListCreateAPIView):
    """CBV for listing authenticated user's bookings and creating a new booking."""

    serializer_class = TournamentBookingSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return TournamentBooking.objects.filter(user=self.request.user).select_related(
            "tournament", "user"
        )


class BookingDetailView(generics.RetrieveDestroyAPIView):
    """CBV for retrieving or deleting a user's own booking."""

    serializer_class = TournamentBookingSerializer
    permission_classes = [IsOwnerOrAdmin]
    queryset = TournamentBooking.objects.select_related("tournament", "user")


class CancelBookingView(APIView):
    """CBV to cancel an active tournament booking and mark payment refunded."""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        booking = get_object_or_404(TournamentBooking, pk=pk)
        if not request.user.is_admin_role and booking.user != request.user:
            raise PermissionDenied("You do not have permission to cancel this booking.")
        if booking.status == TournamentBooking.Status.CANCELLED:
            return Response(
                {"detail": "Booking is already cancelled."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        booking.status = TournamentBooking.Status.CANCELLED
        if booking.payment_status == TournamentBooking.PaymentStatus.PAID:
            booking.payment_status = TournamentBooking.PaymentStatus.REFUNDED
        booking.save(update_fields=["status", "payment_status", "updated_at"])

        return Response(
            TournamentBookingSerializer(booking, context={"request": request}).data,
            status=status.HTTP_200_OK,
        )


class AdminDashboardView(APIView):
    """RBAC-protected CBV providing tournament, booking, and revenue analytics."""

    permission_classes = [IsOrganizerOrAdmin]

    def get(self, request):
        user = request.user
        tournaments_qs = Tournament.objects.all()
        bookings_qs = TournamentBooking.objects.select_related("tournament", "user")

        if not user.is_admin_role:
            tournaments_qs = tournaments_qs.filter(organizer=user)
            bookings_qs = bookings_qs.filter(tournament__organizer=user)

        active_bookings = bookings_qs.exclude(status=TournamentBooking.Status.CANCELLED)
        total_capacity = tournaments_qs.aggregate(total=Sum("max_players"))["total"] or 0
        total_active_count = active_bookings.count()
        occupancy_rate = (
            round((total_active_count / total_capacity) * 100, 1) if total_capacity > 0 else 0.0
        )

        total_revenue = (
            active_bookings.filter(payment_status=TournamentBooking.PaymentStatus.PAID).aggregate(
                total=Sum("amount_paid")
            )["total"]
            or 0
        )

        format_breakdown = list(
            tournaments_qs.values("format")
            .annotate(count=Count("id"))
            .order_by("-count")
        )

        recent_bookings = TournamentBookingSerializer(
            bookings_qs[:10],
            many=True,
            context={"request": request},
        ).data

        return Response(
            {
                "role": user.role,
                "kpis": {
                    "total_tournaments": tournaments_qs.count(),
                    "upcoming_tournaments": tournaments_qs.filter(
                        status=Tournament.Status.UPCOMING
                    ).count(),
                    "total_bookings": bookings_qs.count(),
                    "active_bookings": total_active_count,
                    "checked_in_bookings": bookings_qs.filter(
                        status=TournamentBooking.Status.CHECKED_IN
                    ).count(),
                    "total_revenue": float(total_revenue),
                    "total_players": User.objects.filter(role=User.Role.PLAYER).count(),
                    "occupancy_rate": occupancy_rate,
                },
                "format_breakdown": format_breakdown,
                "recent_bookings": recent_bookings,
            },
            status=status.HTTP_200_OK,
        )


class AdminBookingViewSet(viewsets.ModelViewSet):
    """RBAC-protected CBV ViewSet for managing tournament bookings and check-ins."""

    permission_classes = [IsOrganizerOrAdmin]
    http_method_names = ["get", "patch", "head", "options"]

    def get_queryset(self):
        qs = TournamentBooking.objects.select_related("tournament", "user")
        if not self.request.user.is_admin_role:
            qs = qs.filter(tournament__organizer=self.request.user)
        return qs

    def get_serializer_class(self):
        if self.action in ("partial_update", "update"):
            return AdminBookingUpdateSerializer
        return TournamentBookingSerializer


class HolidayListCreateView(generics.ListCreateAPIView):
    """CBV for listing holidays (public) and adding holidays (Admin only)."""

    queryset = Holiday.objects.all()
    serializer_class = HolidaySerializer

    def get_permissions(self):
        if self.request.method == "GET":
            return [permissions.AllowAny()]
        return [IsAdminRole()]


class HolidayDestroyView(generics.DestroyAPIView):
    """CBV for deleting a holiday (Admin only)."""

    queryset = Holiday.objects.all()
    serializer_class = HolidaySerializer
    permission_classes = [IsAdminRole]


STANDARD_TIME_SLOTS = [
    "09:00 AM - 10:00 AM",
    "10:00 AM - 11:00 AM",
    "11:00 AM - 12:00 PM",
    "12:00 PM - 01:00 PM",
    "02:00 PM - 03:00 PM",
    "03:00 PM - 04:00 PM",
    "04:00 PM - 05:00 PM",
    "05:00 PM - 06:00 PM",
    "06:00 PM - 07:00 PM",
]


class TournamentSlotsView(APIView):
    """CBV returning hourly slot availability and holiday status for a given tournament & date."""

    permission_classes = [permissions.AllowAny]

    def get(self, request, pk):
        from datetime import date as dt_date
        tournament = get_object_or_404(Tournament, pk=pk)
        date_str = request.query_params.get("date")
        if date_str:
            try:
                target_date = dt_date.fromisoformat(date_str)
            except ValueError:
                return Response(
                    {"detail": "Invalid date format. Use YYYY-MM-DD."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
        else:
            target_date = tournament.start_date

        holiday = Holiday.objects.filter(date=target_date).first()
        booked_slots = set(
            TournamentBooking.objects.filter(
                tournament=tournament,
                booked_date=target_date,
            )
            .exclude(status=TournamentBooking.Status.CANCELLED)
            .values_list("time_slot", flat=True)
        )

        is_past = target_date < dt_date.today()
        slots = [
            {
                "time_slot": slot,
                "is_booked": slot in booked_slots,
                "is_available": (not is_past) and (holiday is None) and (slot not in booked_slots),
            }
            for slot in STANDARD_TIME_SLOTS
        ]

        return Response(
            {
                "tournament_id": tournament.id,
                "date": str(target_date),
                "is_past": is_past,
                "holiday": HolidaySerializer(holiday).data if holiday else None,
                "slots": slots,
            },
            status=status.HTTP_200_OK,
        )
