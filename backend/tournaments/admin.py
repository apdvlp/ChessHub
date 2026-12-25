from django.contrib import admin
from .models import Holiday, Tournament, TournamentBooking


@admin.register(Tournament)
class TournamentAdmin(admin.ModelAdmin):
    list_display = ("title", "format", "start_date", "entry_fee", "max_players", "status", "organizer")
    list_filter = ("format", "status", "is_online")
    search_fields = ("title", "venue")


@admin.register(TournamentBooking)
class TournamentBookingAdmin(admin.ModelAdmin):
    list_display = ("booking_reference", "user", "tournament", "category", "status", "payment_status", "amount_paid")
    list_filter = ("status", "payment_status", "category")
    search_fields = ("booking_reference", "user__email", "tournament__title")


@admin.register(Holiday)
class HolidayAdmin(admin.ModelAdmin):
    list_display = ("date", "name", "is_official")
    list_filter = ("is_official",)
