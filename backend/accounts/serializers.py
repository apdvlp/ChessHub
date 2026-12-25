import re
from django.contrib.auth import authenticate, get_user_model
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers

User = get_user_model()


class UserSerializer(serializers.ModelSerializer):
    """Serializer for reading and updating the authenticated user's profile."""

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "full_name",
            "role",
            "elo_rating",
            "fide_id",
            "phone",
            "is_active",
            "date_joined",
        ]
        read_only_fields = ["id", "email", "role", "is_active", "date_joined"]


class AdminUserSerializer(serializers.ModelSerializer):
    """Serializer used by Admins to manage user roles and account status."""

    bookings_count = serializers.IntegerField(source="bookings.count", read_only=True)

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "full_name",
            "role",
            "elo_rating",
            "fide_id",
            "phone",
            "is_active",
            "date_joined",
            "bookings_count",
        ]
        read_only_fields = ["id", "email", "date_joined", "bookings_count"]


class RegisterSerializer(serializers.ModelSerializer):
    """Registers a new player account with validated credentials."""

    password = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = User
        fields = ["id", "email", "full_name", "password", "elo_rating", "fide_id", "phone"]
        read_only_fields = ["id"]

    def validate_email(self, value):
        normalized = value.strip().lower()
        if User.objects.filter(email__iexact=normalized).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return normalized

    def validate_password(self, value):
        validate_password(value)
        return value

    def create(self, validated_data):
        email = validated_data["email"]
        base_username = re.sub(r"[^a-zA-Z0-9_]", "_", email.split("@")[0])[:24] or "player"
        username = base_username
        counter = 1
        while User.objects.filter(username=username).exists():
            username = f"{base_username}_{counter}"
            counter += 1

        return User.objects.create_user(
            username=username,
            email=email,
            password=validated_data["password"],
            full_name=validated_data["full_name"].strip(),
            role=User.Role.PLAYER,
            elo_rating=validated_data.get("elo_rating", 1200),
            fide_id=validated_data.get("fide_id", ""),
            phone=validated_data.get("phone", ""),
        )


class LoginSerializer(serializers.Serializer):
    """Validates email/password credentials for session-based login."""

    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        email = attrs.get("email", "").strip().lower()
        password = attrs.get("password", "")
        user = authenticate(request=self.context.get("request"), username=email, password=password)
        if not user:
            raise serializers.ValidationError("Invalid email or password.")
        if not user.is_active:
            raise serializers.ValidationError("This account has been deactivated.")
        attrs["user"] = user
        return attrs
