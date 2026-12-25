import uuid
from django.conf import settings
from django.db import models


class Tournament(models.Model):
    """Represents a scheduled chess tournament open for slot/seat bookings."""

    class Format(models.TextChoices):
        CLASSICAL = "Classical", "Classical"
        RAPID = "Rapid", "Rapid"
        BLITZ = "Blitz", "Blitz"
        BULLET = "Bullet", "Bullet"

    class Status(models.TextChoices):
        UPCOMING = "upcoming", "Upcoming"
        ONGOING = "ongoing", "Ongoing"
        COMPLETED = "completed", "Completed"
        CANCELLED = "cancelled", "Cancelled"

    title = models.CharField(max_length=200)
    description = models.TextField(blank=True, default="")
    format = models.CharField(max_length=20, choices=Format.choices, default=Format.RAPID)
    time_control = models.CharField(max_length=40, default="15+10")
    venue = models.CharField(max_length=200, default="ChessHub Grand Arena")
    is_online = models.BooleanField(default=False)
    start_date = models.DateField()
    end_date = models.DateField()
    registration_deadline = models.DateField()
    entry_fee = models.DecimalField(max_digits=10, decimal_places=2, default=500.00)
    prize_pool = models.DecimalField(max_digits=12, decimal_places=2, default=10000.00)
    max_players = models.PositiveIntegerField(default=64)
    min_elo = models.PositiveIntegerField(default=0)
    max_elo = models.PositiveIntegerField(default=3000)
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.UPCOMING,
        db_index=True,
    )
    organizer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="organized_tournaments",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["start_date", "-created_at"]

    def __str__(self):
        return f"{self.title} ({self.format} | {self.start_date})"

    @property
    def active_bookings_count(self) -> int:
        return self.bookings.exclude(status=TournamentBooking.Status.CANCELLED).count()

    @property
    def available_spots(self) -> int:
        return max(self.max_players - self.active_bookings_count, 0)


class TournamentBooking(models.Model):
    """Represents a player's booking/registration in a chess tournament."""

    class Category(models.TextChoices):
        OPEN = "Open", "Open"
        U1800 = "U-1800", "Under 1800"
        U1400 = "U-1400", "Under 1400"
        WOMEN = "Women", "Women"

    class Status(models.TextChoices):
        CONFIRMED = "confirmed", "Confirmed"
        PENDING_PAYMENT = "pending_payment", "Pending Payment"
        CHECKED_IN = "checked_in", "Checked In"
        CANCELLED = "cancelled", "Cancelled"

    class PaymentStatus(models.TextChoices):
        PAID = "paid", "Paid"
        PENDING = "pending", "Pending"
        REFUNDED = "refunded", "Refunded"

    booking_reference = models.CharField(max_length=16, unique=True, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="bookings",
    )
    tournament = models.ForeignKey(
        Tournament,
        on_delete=models.CASCADE,
        related_name="bookings",
    )
    category = models.CharField(max_length=20, choices=Category.choices, default=Category.OPEN)
    booked_date = models.DateField(null=True, blank=True, db_index=True)
    time_slot = models.CharField(max_length=100, default="10:00 AM - 11:00 AM")
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.CONFIRMED,
        db_index=True,
    )
    payment_status = models.CharField(
        max_length=20,
        choices=PaymentStatus.choices,
        default=PaymentStatus.PAID,
    )
    amount_paid = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    notes = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def save(self, *args, **kwargs):
        if not self.booking_reference:
            self.booking_reference = f"CH-{uuid.uuid4().hex[:8].upper()}"
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.booking_reference} - {self.user.email} -> {self.tournament.title}"


class Holiday(models.Model):
    """Official holidays / blackout dates for tournament scheduling awareness."""

    date = models.DateField(unique=True, db_index=True)
    name = models.CharField(max_length=120)
    is_official = models.BooleanField(default=True)

    class Meta:
        ordering = ["date"]

    def __str__(self):
        return f"{self.date} - {self.name}"
