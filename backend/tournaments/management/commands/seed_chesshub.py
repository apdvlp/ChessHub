from datetime import date, timedelta
from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from tournaments.models import Holiday, Tournament, TournamentBooking

User = get_user_model()


class Command(BaseCommand):
    help = "Seeds ChessHub with demo users (Admin, Organizer, Player), tournaments, bookings, and holidays."

    def handle(self, *args, **options):
        admin_user, _ = User.objects.get_or_create(
            email="admin@chesshub.com",
            defaults={
                "username": "chesshub_admin",
                "full_name": "Arjun Mehta (Admin)",
                "role": User.Role.ADMIN,
                "elo_rating": 2150,
                "fide_id": "2500192",
                "is_staff": True,
                "is_superuser": True,
            },
        )
        if not admin_user.has_usable_password():
            admin_user.set_password("Admin@123")
            admin_user.save()
        else:
            admin_user.set_password("Admin@123")
            admin_user.role = User.Role.ADMIN
            admin_user.is_staff = True
            admin_user.save()

        organizer_user, _ = User.objects.get_or_create(
            email="organizer@chesshub.com",
            defaults={
                "username": "chesshub_organizer",
                "full_name": "Priya Nair (Arbiter)",
                "role": User.Role.ORGANIZER,
                "elo_rating": 1980,
                "fide_id": "2504811",
            },
        )
        organizer_user.set_password("Organizer@123")
        organizer_user.role = User.Role.ORGANIZER
        organizer_user.save()

        player_user, _ = User.objects.get_or_create(
            email="ankit@chesshub.com",
            defaults={
                "username": "ankit_player",
                "full_name": "Ankit Sharma",
                "role": User.Role.PLAYER,
                "elo_rating": 1640,
                "fide_id": "2509344",
            },
        )
        player_user.set_password("Player@123")
        player_user.role = User.Role.PLAYER
        player_user.save()

        today = date.today()
        sample_tournaments = [
            {
                "title": "ChessHub Winter Grand Prix 2027",
                "description": "9-round Swiss FIDE-rated Classical championship with live DGT boards and Grandmaster commentary.",
                "format": Tournament.Format.CLASSICAL,
                "time_control": "90+30",
                "venue": "ChessHub Grand Arena, Bengaluru",
                "is_online": False,
                "start_date": today + timedelta(days=10),
                "end_date": today + timedelta(days=13),
                "registration_deadline": today + timedelta(days=8),
                "entry_fee": 1500.00,
                "prize_pool": 100000.00,
                "max_players": 120,
                "min_elo": 1200,
                "max_elo": 2800,
                "status": Tournament.Status.UPCOMING,
                "organizer": admin_user,
            },
            {
                "title": "National Rapid Open Cup",
                "description": "Fast-paced 7-round Rapid tournament ideal for club and competitive tournament players.",
                "format": Tournament.Format.RAPID,
                "time_control": "15+10",
                "venue": "Indiranagar Chess Club, Bengaluru",
                "is_online": False,
                "start_date": today + timedelta(days=5),
                "end_date": today + timedelta(days=5),
                "registration_deadline": today + timedelta(days=4),
                "entry_fee": 600.00,
                "prize_pool": 25000.00,
                "max_players": 64,
                "min_elo": 0,
                "max_elo": 2600,
                "status": Tournament.Status.UPCOMING,
                "organizer": organizer_user,
            },
            {
                "title": "Friday Night Blitz Arena",
                "description": "High-energy 11-round Blitz knockout with instant pairing and digital leaderboard.",
                "format": Tournament.Format.BLITZ,
                "time_control": "3+2",
                "venue": "Online (ChessHub Live Server)",
                "is_online": True,
                "start_date": today + timedelta(days=3),
                "end_date": today + timedelta(days=3),
                "registration_deadline": today + timedelta(days=2),
                "entry_fee": 250.00,
                "prize_pool": 8000.00,
                "max_players": 128,
                "min_elo": 0,
                "max_elo": 3000,
                "status": Tournament.Status.UPCOMING,
                "organizer": organizer_user,
            },
            {
                "title": "U-1800 Challengers Rapid",
                "description": "Dedicated rating-capped tournament giving rising players a fair shot at podium trophies.",
                "format": Tournament.Format.RAPID,
                "time_control": "20+5",
                "venue": "Koramangala Sports Complex",
                "is_online": False,
                "start_date": today + timedelta(days=18),
                "end_date": today + timedelta(days=19),
                "registration_deadline": today + timedelta(days=16),
                "entry_fee": 450.00,
                "prize_pool": 15000.00,
                "max_players": 48,
                "min_elo": 0,
                "max_elo": 1800,
                "status": Tournament.Status.UPCOMING,
                "organizer": admin_user,
            },
            {
                "title": "Midnight Bullet Sprint",
                "description": "Ultra-fast 1+0 bullet arena for tactical reflexes and time-scramble specialists.",
                "format": Tournament.Format.BULLET,
                "time_control": "1+0",
                "venue": "Online (ChessHub Live Server)",
                "is_online": True,
                "start_date": today + timedelta(days=7),
                "end_date": today + timedelta(days=7),
                "registration_deadline": today + timedelta(days=6),
                "entry_fee": 150.00,
                "prize_pool": 5000.00,
                "max_players": 200,
                "min_elo": 0,
                "max_elo": 3000,
                "status": Tournament.Status.UPCOMING,
                "organizer": organizer_user,
            },
            {
                "title": "Autumn FIDE Classical Masters",
                "description": "Completed invitational classical norm event.",
                "format": Tournament.Format.CLASSICAL,
                "time_control": "90+30",
                "venue": "ChessHub Grand Arena, Bengaluru",
                "is_online": False,
                "start_date": today - timedelta(days=15),
                "end_date": today - timedelta(days=10),
                "registration_deadline": today - timedelta(days=18),
                "entry_fee": 2000.00,
                "prize_pool": 150000.00,
                "max_players": 32,
                "min_elo": 1800,
                "max_elo": 2850,
                "status": Tournament.Status.COMPLETED,
                "organizer": admin_user,
            },
        ]

        created_tournaments = []
        for t_data in sample_tournaments:
            t_obj, _ = Tournament.objects.get_or_create(
                title=t_data["title"],
                defaults=t_data,
            )
            created_tournaments.append(t_obj)

        # Create sample booking for player_user on the Rapid Open Cup
        rapid_cup = created_tournaments[1]
        if not TournamentBooking.objects.filter(user=player_user, tournament=rapid_cup).exists():
            TournamentBooking.objects.create(
                user=player_user,
                tournament=rapid_cup,
                category=TournamentBooking.Category.OPEN,
                time_slot="Full Tournament (All Rounds)",
                status=TournamentBooking.Status.CONFIRMED,
                payment_status=TournamentBooking.PaymentStatus.PAID,
                amount_paid=rapid_cup.entry_fee,
                notes="Seeded demo booking",
            )

        holidays = [
            ("2026-01-26", "Republic Day"),
            ("2026-08-15", "Independence Day"),
            ("2026-10-02", "Gandhi Jayanti"),
            ("2026-11-08", "Diwali"),
            ("2026-12-25", "Christmas"),
        ]
        for h_date, h_name in holidays:
            Holiday.objects.get_or_create(date=h_date, defaults={"name": h_name, "is_official": True})

        self.stdout.write(self.style.SUCCESS("ChessHub database seeded successfully."))
