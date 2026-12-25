from rest_framework.permissions import BasePermission


class IsAdminRole(BasePermission):
    """Allows access only to users with the Admin role or superuser status."""

    message = "Admin role required to perform this action."

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.is_admin_role
        )


class IsOrganizerOrAdmin(BasePermission):
    """Allows access to Organizers and Admins."""

    message = "Organizer or Admin role required."

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.is_organizer_or_admin
        )


class IsOwnerOrAdmin(BasePermission):
    """Object-level permission allowing owners or Admins."""

    def has_object_permission(self, request, view, obj):
        if not request.user or not request.user.is_authenticated:
            return False
        if request.user.is_admin_role:
            return True
        owner = getattr(obj, "user", None) or getattr(obj, "organizer", None)
        return owner == request.user
