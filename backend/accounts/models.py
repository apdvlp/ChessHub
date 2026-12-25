from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    """Custom user model with chess profile metadata and RBAC roles."""

    class Role(models.TextChoices):
        PLAYER = "player", "Player"
        ORGANIZER = "organizer", "Organizer"
        ADMIN = "admin", "Admin"

    email = models.EmailField(unique=True)
    full_name = models.CharField(max_length=150)
    role = models.CharField(
        max_length=20,
        choices=Role.choices,
        default=Role.PLAYER,
        db_index=True,
    )
    elo_rating = models.PositiveIntegerField(default=1200)
    fide_id = models.CharField(max_length=32, blank=True, default="")
    phone = models.CharField(max_length=20, blank=True, default="")

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["username", "full_name"]

    class Meta:
        ordering = ["-date_joined"]

    def __str__(self):
        return f"{self.full_name} ({self.email}) [{self.role}]"

    @property
    def is_admin_role(self) -> bool:
        return self.role == self.Role.ADMIN or self.is_superuser

    @property
    def is_organizer_or_admin(self) -> bool:
        return self.role in (self.Role.ADMIN, self.Role.ORGANIZER) or self.is_superuser
