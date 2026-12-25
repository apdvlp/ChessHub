import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  Chip,
  Grid,
  InputAdornment,
  LinearProgress,
  Skeleton,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import LocationOnIcon from "@mui/icons-material/LocationOn";
import PublicIcon from "@mui/icons-material/Public";
import CalendarTodayIcon from "@mui/icons-material/CalendarToday";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import AppLayout from "../components/AppLayout";
import apiClient from "../api/client";

const FORMATS = ["All", "Classical", "Rapid", "Blitz", "Bullet"];

const STATUS_COLOR = {
  upcoming: "success",
  ongoing: "warning",
  completed: "default",
  cancelled: "error",
};

export default function Tournaments() {
  const [tournaments, setTournaments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [format, setFormat] = useState("All");
  const [search, setSearch] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const params = {};
        if (format !== "All") params.format = format;
        if (search.trim()) params.search = search.trim();
        const { data } = await apiClient.get("/tournaments/", { params });
        if (active) setTournaments(data.results || data);
      } catch {
        if (active) setError("Unable to load tournaments. Please try again.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [format, search]);

  return (
    <AppLayout title="Tournaments">
      <Stack
        direction={{ xs: "column", md: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "stretch", md: "center" }}
        spacing={2}
        mb={3}
      >
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          {FORMATS.map((fmt) => (
            <Chip
              key={fmt}
              label={fmt}
              clickable
              color={format === fmt ? "primary" : "default"}
              variant={format === fmt ? "filled" : "outlined"}
              onClick={() => setFormat(fmt)}
            />
          ))}
        </Stack>

        <TextField
          size="small"
          placeholder="Search tournaments or venues..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          sx={{ minWidth: { md: 280 } }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            ),
          }}
        />
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {loading ? (
        <Grid container spacing={3}>
          {[1, 2, 3].map((n) => (
            <Grid size={{ xs: 12, md: 6, lg: 4 }} key={n}>
              <Skeleton variant="rounded" height={270} />
            </Grid>
          ))}
        </Grid>
      ) : tournaments.length === 0 ? (
        <Card sx={{ p: 4, textAlign: "center" }}>
          <Typography variant="h6">No tournaments match your filter</Typography>
          <Typography variant="body2" color="text.secondary" mt={0.5}>
            Try clearing the search or switching the time-control format.
          </Typography>
        </Card>
      ) : (
        <Grid container spacing={3}>
          {tournaments.map((t) => {
            const fillPct = Math.min(
              100,
              Math.round((t.active_bookings_count / Math.max(t.max_players, 1)) * 100)
            );
            const isOpen = t.status === "upcoming" || t.status === "ongoing";

            return (
              <Grid size={{ xs: 12, md: 6, lg: 4 }} key={t.id}>
                <Card
                  sx={{
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    transition: "transform 0.15s ease",
                    "&:hover": { transform: "translateY(-2px)" },
                  }}
                >
                  <CardContent sx={{ flexGrow: 1 }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.5}>
                      <Chip label={`${t.format} • ${t.time_control}`} size="small" color="primary" />
                      <Chip
                        label={t.status.toUpperCase()}
                        size="small"
                        color={STATUS_COLOR[t.status] || "default"}
                        variant="outlined"
                      />
                    </Stack>

                    <Typography variant="h6" gutterBottom>
                      {t.title}
                    </Typography>
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{
                        mb: 2,
                        display: "-webkit-box",
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical",
                        overflow: "hidden",
                      }}
                    >
                      {t.description}
                    </Typography>

                    <Stack spacing={1} mb={2}>
                      <Stack direction="row" spacing={1} alignItems="center">
                        {t.is_online ? (
                          <PublicIcon fontSize="small" color="action" />
                        ) : (
                          <LocationOnIcon fontSize="small" color="action" />
                        )}
                        <Typography variant="body2" color="text.secondary" noWrap>
                          {t.venue}
                        </Typography>
                      </Stack>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <CalendarTodayIcon fontSize="small" color="action" />
                        <Typography variant="body2" color="text.secondary">
                          {t.start_date} to {t.end_date}
                        </Typography>
                      </Stack>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <EmojiEventsIcon fontSize="small" color="warning" />
                        <Typography variant="body2" fontWeight={600}>
                          Prize Pool: ₹{Number(t.prize_pool).toLocaleString()} • Entry: ₹
                          {Number(t.entry_fee).toLocaleString()}
                        </Typography>
                      </Stack>
                    </Stack>

                    <Box>
                      <Stack direction="row" justifyContent="space-between" mb={0.5}>
                        <Typography variant="caption" color="text.secondary">
                          Seats Filled ({t.active_bookings_count}/{t.max_players})
                        </Typography>
                        <Typography variant="caption" fontWeight={600}>
                          {t.available_spots} left
                        </Typography>
                      </Stack>
                      <LinearProgress
                        variant="determinate"
                        value={fillPct}
                        color={fillPct >= 90 ? "warning" : "secondary"}
                        sx={{ height: 6, borderRadius: 3 }}
                      />
                    </Box>
                  </CardContent>

                  <CardActions sx={{ px: 2, pb: 2 }}>
                    {t.user_booking_id ? (
                      <Button
                        variant="outlined"
                        color="secondary"
                        fullWidth
                        onClick={() => navigate("/bookings")}
                      >
                        Already Booked • View Ticket
                      </Button>
                    ) : (
                      <Button
                        variant="contained"
                        fullWidth
                        disabled={!isOpen || t.available_spots === 0}
                        onClick={() => navigate(`/tournaments/${t.id}`)}
                      >
                        {!isOpen
                          ? "Registration Closed"
                          : t.available_spots === 0
                          ? "Tournament Full"
                          : "Book Tournament Slot"}
                      </Button>
                    )}
                  </CardActions>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      )}
    </AppLayout>
  );
}
