import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Alert,
  Button,
  Card,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import AppLayout from "../components/AppLayout";
import apiClient from "../api/client";

const STATUS_COLOR = {
  confirmed: "secondary",
  checked_in: "success",
  pending_payment: "warning",
  cancelled: "error",
};

export default function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const navigate = useNavigate();

  const fetchBookings = async () => {
    setLoading(true);
    try {
      const { data } = await apiClient.get("/bookings/");
      setBookings(data.results || data);
    } catch {
      setError("Failed to load bookings.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const handleCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await apiClient.post(`/bookings/${cancelTarget.id}/cancel/`);
      setCancelTarget(null);
      await fetchBookings();
    } catch {
      setError("Unable to cancel booking.");
    } finally {
      setCancelling(false);
    }
  };

  return (
    <AppLayout title="My Bookings">
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {loading ? (
        <Skeleton variant="rounded" height={260} />
      ) : bookings.length === 0 ? (
        <Card sx={{ p: 4, textAlign: "center" }}>
          <Typography variant="h6">No tournament bookings yet</Typography>
          <Typography variant="body2" color="text.secondary" mt={0.5} mb={2}>
            Explore upcoming Classical, Rapid, and Blitz tournaments to reserve your seat.
          </Typography>
          <Button variant="contained" onClick={() => navigate("/tournaments")}>
            Browse Tournaments
          </Button>
        </Card>
      ) : (
        <TableContainer component={Card}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Reference</TableCell>
                <TableCell>Tournament</TableCell>
                <TableCell>Date &amp; Venue</TableCell>
                <TableCell>Category / Slot</TableCell>
                <TableCell>Fee</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {bookings.map((b) => (
                <TableRow key={b.id} hover>
                  <TableCell>
                    <Typography variant="body2" fontWeight={700}>
                      {b.booking_reference}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" fontWeight={600}>
                      {b.tournament_title}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {b.tournament_format}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">{b.tournament_start_date}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {b.tournament_venue}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">{b.category}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {b.booked_date ? `${b.booked_date} • ` : ""}
                      {b.time_slot}
                    </Typography>
                  </TableCell>
                  <TableCell>₹{Number(b.amount_paid).toLocaleString()}</TableCell>
                  <TableCell>
                    <Stack direction="row" spacing={0.5}>
                      <Chip
                        size="small"
                        label={b.status.replace("_", " ").toUpperCase()}
                        color={STATUS_COLOR[b.status] || "default"}
                      />
                    </Stack>
                  </TableCell>
                  <TableCell align="right">
                    {b.status !== "cancelled" && b.status !== "checked_in" && (
                      <Button
                        size="small"
                        color="error"
                        variant="outlined"
                        onClick={() => setCancelTarget(b)}
                      >
                        Cancel
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <Dialog open={Boolean(cancelTarget)} onClose={() => setCancelTarget(null)}>
        <DialogTitle>Cancel Tournament Booking?</DialogTitle>
        <DialogContent>
          <Typography variant="body2">
            Are you sure you want to cancel booking{" "}
            <strong>{cancelTarget?.booking_reference}</strong> for{" "}
            <strong>{cancelTarget?.tournament_title}</strong>? Your entry fee will be marked
            as refunded.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCancelTarget(null)}>Keep Booking</Button>
          <Button color="error" variant="contained" disabled={cancelling} onClick={handleCancel}>
            {cancelling ? "Cancelling..." : "Confirm Cancel"}
          </Button>
        </DialogActions>
      </Dialog>
    </AppLayout>
  );
}
