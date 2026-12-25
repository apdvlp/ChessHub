import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Select,
  Skeleton,
  Stack,
  Step,
  StepLabel,
  Stepper,
  TextField,
  Typography,
} from "@mui/material";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import AppLayout from "../components/AppLayout";
import SlotCalendarSelector from "../components/SlotCalendarSelector";
import apiClient from "../api/client";

const STEPS = ["Select Date, Slot & Category", "Review & Confirm", "Booking Confirmed"];

export default function TournamentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [tournament, setTournament] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [activeStep, setActiveStep] = useState(0);

  const [category, setCategory] = useState("Open");
  const [bookedDate, setBookedDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [timeSlot, setTimeSlot] = useState("");
  const [notes, setNotes] = useState("");
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  useEffect(() => {
    async function load() {
      try {
        const { data } = await apiClient.get(`/tournaments/${id}/`);
        setTournament(data);
      } catch {
        setError("Tournament not found.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  const handleConfirmBooking = async () => {
    setSubmitting(true);
    setError("");
    try {
      const { data } = await apiClient.post("/bookings/", {
        tournament: tournament.id,
        category,
        booked_date: bookedDate,
        time_slot: timeSlot,
        notes,
      });
      setConfirmedBooking(data);
      setActiveStep(2);
    } catch (err) {
      const d = err?.response?.data;
      const msg =
        d?.booked_date?.[0] ||
        d?.non_field_errors?.[0] ||
        d?.detail ||
        "Could not complete booking.";
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <AppLayout title="Tournament Booking">
        <Skeleton variant="rounded" height={360} />
      </AppLayout>
    );
  }

  if (!tournament) {
    return (
      <AppLayout title="Tournament Booking">
        <Alert severity="error">{error || "Tournament not found."}</Alert>
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Tournament Booking Lifecycle">
      <Button
        startIcon={<ArrowBackIcon />}
        onClick={() => navigate("/tournaments")}
        sx={{ mb: 2 }}
      >
        Back to Tournaments
      </Button>

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 4 }}>
          <Card>
            <CardContent>
              <Stack direction="row" spacing={1} mb={1.5}>
                <Chip label={tournament.format} color="primary" size="small" />
                <Chip label={tournament.time_control} variant="outlined" size="small" />
              </Stack>
              <Typography variant="h5" gutterBottom>
                {tournament.title}
              </Typography>
              <Typography variant="body2" color="text.secondary" mb={2}>
                {tournament.description}
              </Typography>
              <Divider sx={{ my: 2 }} />
              <Stack spacing={1}>
                <Typography variant="body2">
                  <strong>Venue:</strong> {tournament.venue}
                </Typography>
                <Typography variant="body2">
                  <strong>Dates:</strong> {tournament.start_date} to {tournament.end_date}
                </Typography>
                <Typography variant="body2">
                  <strong>ELO Range:</strong> {tournament.min_elo} – {tournament.max_elo}
                </Typography>
                <Typography variant="body2">
                  <strong>Entry Fee:</strong> ₹{Number(tournament.entry_fee).toLocaleString()}
                </Typography>
                <Typography variant="body2">
                  <strong>Available Spots:</strong> {tournament.available_spots} /{" "}
                  {tournament.max_players}
                </Typography>
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 8 }}>
          <Card>
            <CardContent>
              <Stepper activeStep={activeStep} sx={{ mb: 4 }}>
                {STEPS.map((label) => (
                  <Step key={label}>
                    <StepLabel>{label}</StepLabel>
                  </Step>
                ))}
              </Stepper>

              {error && (
                <Alert severity="error" sx={{ mb: 2 }}>
                  {error}
                </Alert>
              )}

              {activeStep === 0 && (
                <Stack spacing={2.5}>
                  <SlotCalendarSelector
                    tournamentId={tournament.id}
                    initialDate={bookedDate}
                    selectedDate={bookedDate}
                    onSelectDate={setBookedDate}
                    selectedSlot={timeSlot}
                    onSelectSlot={setTimeSlot}
                  />

                  <FormControl fullWidth>
                    <InputLabel>Tournament Category</InputLabel>
                    <Select
                      label="Tournament Category"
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
                    label="Arbiter / Special Notes (Optional)"
                    multiline
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    fullWidth
                  />

                  <Button
                    variant="contained"
                    size="large"
                    disabled={!timeSlot}
                    onClick={() => setActiveStep(1)}
                  >
                    {timeSlot ? "Continue to Review" : "Select a Date & Time Slot Above"}
                  </Button>
                </Stack>
              )}

              {activeStep === 1 && (
                <Stack spacing={2}>
                  <Typography variant="h6">Review Booking Summary</Typography>
                  <Box sx={{ p: 2, bgcolor: "background.default", borderRadius: 2 }}>
                    <Typography variant="body2">
                      <strong>Tournament:</strong> {tournament.title}
                    </Typography>
                    <Typography variant="body2">
                      <strong>Category:</strong> {category}
                    </Typography>
                    <Typography variant="body2">
                      <strong>Date:</strong> {bookedDate}
                    </Typography>
                    <Typography variant="body2">
                      <strong>Time Slot:</strong> {timeSlot}
                    </Typography>
                    <Typography variant="body2" mt={1}>
                      <strong>Total Entry Fee:</strong> ₹
                      {Number(tournament.entry_fee).toLocaleString()}
                    </Typography>
                  </Box>

                  <Stack direction="row" spacing={2}>
                    <Button variant="outlined" onClick={() => setActiveStep(0)}>
                      Back
                    </Button>
                    <Button
                      variant="contained"
                      color="secondary"
                      disabled={submitting}
                      onClick={handleConfirmBooking}
                    >
                      {submitting ? "Confirming..." : "Confirm & Book Slot"}
                    </Button>
                  </Stack>
                </Stack>
              )}

              {activeStep === 2 && confirmedBooking && (
                <Stack spacing={2} alignItems="center" textAlign="center" py={2}>
                  <CheckCircleOutlineIcon color="secondary" sx={{ fontSize: 56 }} />
                  <Typography variant="h5">Slot Confirmed!</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Booking Reference:{" "}
                    <strong>{confirmedBooking.booking_reference}</strong>
                  </Typography>
                  <Chip
                    label={`${confirmedBooking.booked_date} • ${confirmedBooking.time_slot}`}
                    color="secondary"
                  />
                  <Stack direction="row" spacing={2} mt={1}>
                    <Button variant="contained" onClick={() => navigate("/bookings")}>
                      View My Bookings
                    </Button>
                    <Button variant="outlined" onClick={() => navigate("/calendar")}>
                      Open Slot Calendar
                    </Button>
                  </Stack>
                </Stack>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </AppLayout>
  );
}
