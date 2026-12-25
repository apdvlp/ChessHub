import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Button,
  Card,
  CardContent,
  Chip,
  Grid,
  Skeleton,
  Stack,
  Typography,
} from "@mui/material";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import ConfirmationNumberIcon from "@mui/icons-material/ConfirmationNumber";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import AppLayout from "../components/AppLayout";
import apiClient from "../api/client";
import useAuthStore from "../store/authStore";

export default function Dashboard() {
  const { user } = useAuthStore();
  const [bookings, setBookings] = useState([]);
  const [tournaments, setTournaments] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    async function load() {
      try {
        const [bRes, tRes] = await Promise.all([
          apiClient.get("/bookings/"),
          apiClient.get("/tournaments/", { params: { status: "upcoming" } }),
        ]);
        setBookings(bRes.data.results || bRes.data);
        setTournaments(tRes.data.results || tRes.data);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const activeBookings = bookings.filter((b) => b.status !== "cancelled");

  return (
    <AppLayout title="Player Dashboard">
      <Card sx={{ mb: 3, bgcolor: "primary.main", color: "primary.contrastText" }}>
        <CardContent>
          <Stack
            direction={{ xs: "column", sm: "row" }}
            justifyContent="space-between"
            alignItems={{ xs: "flex-start", sm: "center" }}
            spacing={2}
          >
            <BoxWelcome user={user} />
            <Button
              variant="contained"
              color="secondary"
              onClick={() => navigate("/tournaments")}
            >
              Book Next Tournament
            </Button>
          </Stack>
        </CardContent>
      </Card>

      {loading ? (
        <Skeleton variant="rounded" height={200} />
      ) : (
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, sm: 4 }}>
            <Card>
              <CardContent>
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Typography variant="body2" color="text.secondary">
                    Active Bookings
                  </Typography>
                  <ConfirmationNumberIcon color="secondary" />
                </Stack>
                <Typography variant="h4" mt={1}>
                  {activeBookings.length}
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, sm: 4 }}>
            <Card>
              <CardContent>
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Typography variant="body2" color="text.secondary">
                    Upcoming Events
                  </Typography>
                  <EmojiEventsIcon color="warning" />
                </Stack>
                <Typography variant="h4" mt={1}>
                  {tournaments.length}
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, sm: 4 }}>
            <Card>
              <CardContent>
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Typography variant="body2" color="text.secondary">
                    Current ELO Rating
                  </Typography>
                  <TrendingUpIcon color="primary" />
                </Stack>
                <Typography variant="h4" mt={1}>
                  {user?.elo_rating}
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid size={{ xs: 12 }}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Recent Tournament Registrations
                </Typography>
                {bookings.length === 0 ? (
                  <Typography variant="body2" color="text.secondary">
                    You have no registrations yet.
                  </Typography>
                ) : (
                  <Stack spacing={1.5}>
                    {bookings.slice(0, 5).map((b) => (
                      <Stack
                        key={b.id}
                        direction="row"
                        justifyContent="space-between"
                        alignItems="center"
                        sx={{ p: 1.5, borderRadius: 2, bgcolor: "background.default" }}
                      >
                        <div>
                          <Typography variant="body2" fontWeight={600}>
                            {b.tournament_title}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {b.booking_reference} • {b.tournament_start_date} • {b.category}
                          </Typography>
                        </div>
                        <Chip
                          size="small"
                          label={b.status.toUpperCase()}
                          color={b.status === "cancelled" ? "error" : "secondary"}
                        />
                      </Stack>
                    ))}
                  </Stack>
                )}
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}
    </AppLayout>
  );
}

function BoxWelcome({ user }) {
  return (
    <div>
      <Typography variant="h5">Welcome back, {user?.full_name}</Typography>
      <Typography variant="body2" sx={{ opacity: 0.85, mt: 0.5 }}>
        Role: {user?.role?.toUpperCase()} • ELO {user?.elo_rating}
        {user?.fide_id ? ` • FIDE ID: ${user.fide_id}` : ""}
      </Typography>
    </div>
  );
}
