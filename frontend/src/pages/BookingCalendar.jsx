import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Alert,
  Button,
  Card,
  CardContent,
  Chip,
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Select,
  Skeleton,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import AppLayout from "../components/AppLayout";
import SlotCalendarSelector from "../components/SlotCalendarSelector";
import apiClient from "../api/client";

export default function BookingCalendar() {
  const [tournaments, setTournaments] = useState([]);
  const [selectedTournamentId, setSelectedTournamentId] = useState("");
  const [selectedDate, setSelectedDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [selectedSlot, setSelectedSlot] = useState("");
  const [category, setCategory] = useState("Open");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [confirmed, setConfirmed] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    async function load() {
      try {
        const { data } = await apiClient.get("/tournaments/", { params: { status: "upcoming" } });
        const list = data.results || data;
        setTournaments(list);
        if (list.length > 0) {
          setSelectedTournamentId(list[0].id);
        }
      } catch {
        setError("Failed to load upcoming tournaments.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const activeTournament = tournaments.find((t) => t.id === selectedTournamentId);

  const handleBook = async () => {
    if (!selectedTournamentId || !selectedDate || !selectedSlot) {
      setError("Please select a tournament, date, and available time slot.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const { data } = await apiClient.post("/bookings/", {
        tournament: selectedTournamentId,
        category,
        booked_date: selectedDate,
        time_slot: selectedSlot,
        notes,
      });
      setConfirmed(data);
    } catch (err) {
      const d = err?.response?.data;
      const msg =
        d?.booked_date?.[0] ||
        d?.non_field_errors?.[0] ||
        d?.detail ||
        "Unable to complete slot booking.";
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppLayout title="Slot Booking Calendar">
      {loading ? (
        <Skeleton variant="rounded" height={400} />
      ) : (
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, lg: 7 }}>
            <SlotCalendarSelector
              tournamentId={selectedTournamentId}
              initialDate={selectedDate}
              selectedDate={selectedDate}
              onSelectDate={(d) => {
                setSelectedDate(d);
                setConfirmed(null);
              }}
              selectedSlot={selectedSlot}
              onSelectSlot={(s) => {
                setSelectedSlot(s);
                setConfirmed(null);
              }}
            />
          </Grid>

          <Grid size={{ xs: 12, lg: 5 }}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Reserve Your Slot
                </Typography>

                {error && (
                  <Alert severity="error" sx={{ mb: 2 }}>
                    {error}
                  </Alert>
                )}

                {confirmed ? (
                  <Stack spacing={2} alignItems="center" textAlign="center" py={2}>
                    <CheckCircleOutlineIcon color="secondary" sx={{ fontSize: 52 }} />
                    <Typography variant="h6">Slot Reserved!</Typography>
                    <Typography variant="body2" color="text.secondary">
                      Reference: <strong>{confirmed.booking_reference}</strong>
                    </Typography>
                    <Chip
                      label={`${confirmed.booked_date} • ${confirmed.time_slot}`}
                      color="secondary"
                    />
                    <Stack direction="row" spacing={1.5}>
                      <Button variant="contained" onClick={() => navigate("/bookings")}>
                        My Bookings
                      </Button>
                      <Button variant="outlined" onClick={() => setConfirmed(null)}>
                        Book Another
                      </Button>
                    </Stack>
                  </Stack>
                ) : (
                  <Stack spacing={2.5} mt={1}>
                    <FormControl fullWidth>
                      <InputLabel>Select Tournament</InputLabel>
                      <Select
                        label="Select Tournament"
                        value={selectedTournamentId}
                        onChange={(e) => {
                          setSelectedTournamentId(e.target.value);
                          setSelectedSlot("");
                        }}
                      >
                        {tournaments.map((t) => (
                          <MenuItem key={t.id} value={t.id}>
                            {t.title} ({t.format} • ₹{Number(t.entry_fee).toLocaleString()})
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>

                    <FormControl fullWidth>
                      <InputLabel>Category</InputLabel>
                      <Select
                        label="Category"
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                      >
                        <MenuItem value="Open">Open Section</MenuItem>
                        <MenuItem value="U-1800">Under 1800</MenuItem>
                        <MenuItem value="U-1400">Under 1400</MenuItem>
                        <MenuItem value="Women">Women Section</MenuItem>
                      </Select>
                    </FormControl>

                    <TextField
                      label="Notes (Optional)"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      fullWidth
                    />

                    <Stack
                      spacing={0.5}
                      sx={{ p: 2, bgcolor: "background.default", borderRadius: 2 }}
                    >
                      <Typography variant="body2">
                        <strong>Date:</strong> {selectedDate}
                      </Typography>
                      <Typography variant="body2">
                        <strong>Time Slot:</strong> {selectedSlot || "Select a slot on the left"}
                      </Typography>
                      {activeTournament && (
                        <Typography variant="body2">
                          <strong>Entry Fee:</strong> ₹
                          {Number(activeTournament.entry_fee).toLocaleString()}
                        </Typography>
                      )}
                    </Stack>

                    <Button
                      variant="contained"
                      color="secondary"
                      size="large"
                      disabled={!selectedSlot || submitting}
                      onClick={handleBook}
                      fullWidth
                    >
                      {submitting ? "Booking..." : "Confirm Slot Booking"}
                    </Button>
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
