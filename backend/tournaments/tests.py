from datetime import date, timedelta
from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase
from tournaments.models import Tournament, TournamentBooking

User = get_user_model()


class ChessHubPlatformTests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            username="admin_test",
            email="admin@test.com",
            password="Password123!",
            full_name="Test Admin",
            role=User.Role.ADMIN,
            elo_rating=2100,
        )
        self.organizer = User.objects.create_user(
            username="org_test",
            email="org@test.com",
            password="Password123!",
            full_name="Test Organizer",
            role=User.Role.ORGANIZER,
            elo_rating=1900,
        )
        self.player = User.objects.create_user(
            username="player_test",
            email="player@test.com",
            password="Password123!",
            full_name="Test Player",
            role=User.Role.PLAYER,
            elo_rating=1500,
        )
        today = date.today()
        self.tournament = Tournament.objects.create(
            title="Test Rapid Open",
            description="Test rapid event",
            format=Tournament.Format.RAPID,
            time_control="15+10",
            venue="Test Arena",
            start_date=today + timedelta(days=5),
            end_date=today + timedelta(days=5),
            registration_deadline=today + timedelta(days=4),
            entry_fee=500,
            prize_pool=10000,
            max_players=2,
            min_elo=1000,
            max_elo=2500,
            organizer=self.organizer,
        )

    def test_session_cookie_auth_flow(self):
        # Register sets session cookie
        res = self.client.post(
            reverse("auth-register"),
            {
                "email": "newplayer@test.com",
                "full_name": "New Player",
                "password": "StrongPassword123!",
                "elo_rating": 1400,
            },
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertIn("sessionid", res.cookies)

        # Me endpoint works with session cookie
        me_res = self.client.get(reverse("auth-me"))
        self.assertEqual(me_res.status_code, status.HTTP_200_OK)
        self.assertEqual(me_res.data["role"], "player")

        # Logout clears session
        logout_res = self.client.post(reverse("auth-logout"))
        self.assertEqual(logout_res.status_code, status.HTTP_200_OK)
        me_after = self.client.get(reverse("auth-me"))
        self.assertEqual(me_after.status_code, status.HTTP_403_FORBIDDEN)

    def test_rbac_permissions(self):
        # Player cannot access admin dashboard or create tournaments
        self.client.force_authenticate(user=self.player)
        dash_res = self.client.get(reverse("admin-dashboard"))
        self.assertEqual(dash_res.status_code, status.HTTP_403_FORBIDDEN)

        create_res = self.client.post(
            reverse("tournaments-list"),
            {
                "title": "Unauthorized Event",
                "start_date": str(date.today() + timedelta(days=10)),
                "end_date": str(date.today() + timedelta(days=10)),
                "registration_deadline": str(date.today() + timedelta(days=9)),
            },
            format="json",
        )
        self.assertEqual(create_res.status_code, status.HTTP_403_FORBIDDEN)

        # Organizer can access admin dashboard (scoped) and cannot access admin-only user list
        self.client.force_authenticate(user=self.organizer)
        org_dash = self.client.get(reverse("admin-dashboard"))
        self.assertEqual(org_dash.status_code, status.HTTP_200_OK)

        users_res = self.client.get(reverse("admin-users-list"))
        self.assertEqual(users_res.status_code, status.HTTP_403_FORBIDDEN)

        # Admin can access user list
        self.client.force_authenticate(user=self.admin)
        admin_users_res = self.client.get(reverse("admin-users-list"))
        self.assertEqual(admin_users_res.status_code, status.HTTP_200_OK)

    def test_tournament_booking_lifecycle(self):
        self.client.force_authenticate(user=self.player)

        # Book slot
        book_res = self.client.post(
            reverse("booking-list-create"),
            {"tournament": self.tournament.id, "category": "Open"},
            format="json",
        )
        self.assertEqual(book_res.status_code, status.HTTP_201_CREATED)
        booking_id = book_res.data["id"]

        # Prevent duplicate booking
        dup_res = self.client.post(
            reverse("booking-list-create"),
            {"tournament": self.tournament.id, "category": "Open"},
            format="json",
        )
        self.assertEqual(dup_res.status_code, status.HTTP_400_BAD_REQUEST)

        # Cancel booking
        cancel_res = self.client.post(reverse("booking-cancel", args=[booking_id]))
        self.assertEqual(cancel_res.status_code, status.HTTP_200_OK)
        self.assertEqual(cancel_res.data["status"], TournamentBooking.Status.CANCELLED)
        self.assertEqual(cancel_res.data["payment_status"], TournamentBooking.PaymentStatus.REFUNDED)

    def test_calendar_slot_availability(self):
        target_date = date.today() + timedelta(days=2)
        slots_res = self.client.get(
            reverse("tournament-slots", args=[self.tournament.id]),
            {"date": str(target_date)},
        )
        self.assertEqual(slots_res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(slots_res.data["slots"]), 9)
        self.assertTrue(slots_res.data["slots"][0]["is_available"])
