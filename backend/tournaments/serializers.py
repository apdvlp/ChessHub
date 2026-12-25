from django.db import transaction
from rest_framework import serializers
from .models import Holiday, Tournament, TournamentBooking


class HolidaySerializer(serializers.ModelSerializer):
    class Meta:
        model = Holiday
        fields = ["id", "date", "name", "is_official"]


class TournamentSerializer(serializers.ModelSerializer):
    organizer_name = serializers.CharField(source="organizer.full_name", read_only=True)
    active_bookings_count = serializers.IntegerField(read_only=True)
    available_spots = serializers.IntegerField(read_only=True)
    user_booking_id = serializers.SerializerMethodField()

    class Meta:
        model = Tournament
        fields = [
            "id",
            "title",
            "description",
            "format",
            "time_control",
            "venue",
            "is_online",
            "start_date",
            "end_date",
            "registration_deadline",
            "entry_fee",
            "prize_pool",
            "max_players",
            "min_elo",
            "max_elo",
            "status",
            "organizer",
            "organizer_name",
            "active_bookings_count",
            "available_spots",
            "user_booking_id",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "organizer", "created_at", "updated_at"]

    def get_user_booking_id(self, obj):
        request = self.context.get("request")
        if not request or not request.user or not request.user.is_authenticated:
            return None
        booking = obj.bookings.filter(user=request.user).exclude(
            status=TournamentBooking.Status.CANCELLED
        ).first()
        return booking.id if booking else None

    def validate(self, attrs):
        start_date = attrs.get("start_date", getattr(self.instance, "start_date", None))
        end_date = attrs.get("end_date", getattr(self.instance, "end_date", None))
        reg_deadline = attrs.get(
            "registration_deadline",
            getattr(self.instance, "registration_deadline", None),
        )
        min_elo = attrs.get("min_elo", getattr(self.instance, "min_elo", 0))
        max_elo = attrs.get("max_elo", getattr(self.instance, "max_elo", 3000))
        max_players = attrs.get("max_players", getattr(self.instance, "max_players", 64))

        if start_date and end_date and end_date < start_date:
            raise serializers.ValidationError({"end_date": "End date cannot precede start date."})
        if reg_deadline and start_date and reg_deadline > start_date:
            raise serializers.ValidationError(
                {"registration_deadline": "Registration deadline must be on or before start date."}
            )
        if min_elo > max_elo:
            raise serializers.ValidationError({"max_elo": "Max ELO must be >= Min ELO."})
        if max_players < 2:
            raise serializers.ValidationError({"max_players": "At least 2 players are required."})
        return attrs


class TournamentBookingSerializer(serializers.ModelSerializer):
    tournament_title = serializers.CharField(source="tournament.title", read_only=True)
    tournament_format = serializers.CharField(source="tournament.format", read_only=True)
    tournament_start_date = serializers.DateField(source="tournament.start_date", read_only=True)
    tournament_venue = serializers.CharField(source="tournament.venue", read_only=True)
    player_name = serializers.CharField(source="user.full_name", read_only=True)
    player_email = serializers.EmailField(source="user.email", read_only=True)
    player_elo = serializers.IntegerField(source="user.elo_rating", read_only=True)

    class Meta:
        model = TournamentBooking
        fields = [
            "id",
            "booking_reference",
            "user",
            "player_name",
            "player_email",
            "player_elo",
            "tournament",
            "tournament_title",
            "tournament_format",
            "tournament_start_date",
            "tournament_venue",
            "category",
            "booked_date",
            "time_slot",
            "status",
            "payment_status",
            "amount_paid",
            "notes",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "booking_reference",
            "user",
            "status",
            "payment_status",
            "amount_paid",
            "created_at",
            "updated_at",
        ]

    def validate(self, attrs):
        from datetime import date as dt_date
        request = self.context["request"]
        user = request.user
        tournament = attrs["tournament"]
        booked_date = attrs.get("booked_date")
        time_slot = attrs.get("time_slot", "10:00 AM - 11:00 AM")

        if tournament.status not in (Tournament.Status.UPCOMING, Tournament.Status.ONGOING):
            raise serializers.ValidationError("This tournament is not open for bookings.")

        if tournament.available_spots <= 0:
            raise serializers.ValidationError("This tournament is already at full capacity.")

        if booked_date:
            if booked_date < dt_date.today():
                raise serializers.ValidationError({"booked_date": "Cannot book a slot in the past."})
            holiday = Holiday.objects.filter(date=booked_date, is_official=True).first()
            if holiday:
                raise serializers.ValidationError(
                    {"booked_date": f"Selected date is an official holiday ({holiday.name})."}
                )
            slot_taken = TournamentBooking.objects.filter(
                tournament=tournament,
                booked_date=booked_date,
                time_slot=time_slot,
            ).exclude(status=TournamentBooking.Status.CANCELLED).exists()
            if slot_taken:
                raise serializers.ValidationError(
                    f"The slot {time_slot} on {booked_date} is already booked."
                )

        already_booked = TournamentBooking.objects.filter(
            user=user,
            tournament=tournament,
        ).exclude(status=TournamentBooking.Status.CANCELLED).exists()
        if already_booked:
            raise serializers.ValidationError(
                "You already have an active booking for this tournament."
            )

        if user.elo_rating < tournament.min_elo or user.elo_rating > tournament.max_elo:
            raise serializers.ValidationError(
                f"Your ELO ({user.elo_rating}) is outside the allowed range "
                f"({tournament.min_elo}–{tournament.max_elo})."
            )

        return attrs

    @transaction.atomic
    def create(self, validated_data):
        tournament = Tournament.objects.select_for_update().get(pk=validated_data["tournament"].pk)
        if tournament.available_spots <= 0:
            raise serializers.ValidationError("This tournament just reached full capacity.")

        return TournamentBooking.objects.create(
            user=self.context["request"].user,
            tournament=tournament,
            category=validated_data.get("category", TournamentBooking.Category.OPEN),
            booked_date=validated_data.get("booked_date"),
            time_slot=validated_data.get("time_slot", "10:00 AM - 11:00 AM"),
            status=TournamentBooking.Status.CONFIRMED,
            payment_status=TournamentBooking.PaymentStatus.PAID,
            amount_paid=tournament.entry_fee,
            notes=validated_data.get("notes", ""),
        )


class AdminBookingUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = TournamentBooking
        fields = ["status", "payment_status", "notes"]
