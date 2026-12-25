import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  Grid,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  Skeleton,
  Stack,
  Switch,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import AppLayout from "../components/AppLayout";
import apiClient from "../api/client";
import useAuthStore from "../store/authStore";

const EMPTY_TOURNAMENT = {
  title: "",
  description: "",
  format: "Rapid",
  time_control: "15+10",
  venue: "ChessHub Grand Arena",
  is_online: false,
  start_date: "",
  end_date: "",
  registration_deadline: "",
  entry_fee: 500,
  prize_pool: 10000,
  max_players: 64,
  min_elo: 0,
  max_elo: 3000,
  status: "upcoming",
};

export default function AdminDashboard() {
  const { user } = useAuthStore();
  const isAdmin = user?.role === "admin";

  const [tab, setTab] = useState(0);
  const [dashboard, setDashboard] = useState(null);
  const [tournaments, setTournaments] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_TOURNAMENT);
  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const requests = [
        apiClient.get("/admin/dashboard/"),
        apiClient.get("/tournaments/"),
        apiClient.get("/admin/bookings/"),
      ];
      if (isAdmin) {
        requests.push(apiClient.get("/auth/admin/users/"));
      }
      const [dashRes, tRes, bRes, uRes] = await Promise.all(requests);
      setDashboard(dashRes.data);
      setTournaments(tRes.data.results || tRes.data);
      setBookings(bRes.data.results || bRes.data);
      if (uRes) setUsers(uRes.data.results || uRes.data);
    } catch {
      setError("Failed to load admin dashboard data.");
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openCreateDialog = () => {
    setEditingId(null);
    setForm(EMPTY_TOURNAMENT);
    setDialogOpen(true);
  };

  const openEditDialog = (t) => {
    setEditingId(t.id);
    setForm({
      title: t.title,
      description: t.description,
      format: t.format,
      time_control: t.time_control,
      venue: t.venue,
      is_online: t.is_online,
      start_date: t.start_date,
      end_date: t.end_date,
      registration_deadline: t.registration_deadline,
      entry_fee: t.entry_fee,
      prize_pool: t.prize_pool,
      max_players: t.max_players,
      min_elo: t.min_elo,
      max_elo: t.max_elo,
      status: t.status,
    });
    setDialogOpen(true);
  };

  const handleSaveTournament = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      if (editingId) {
        await apiClient.patch(`/tournaments/${editingId}/`, form);
      } else {
        await apiClient.post("/tournaments/", form);
      }
      setDialogOpen(false);
      await loadAll();
    } catch (err) {
      const msg = err?.response?.data
        ? JSON.stringify(err.response.data)
        : "Failed to save tournament.";
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTournament = async (id) => {
    try {
      await apiClient.delete(`/tournaments/${id}/`);
      await loadAll();
    } catch {
      setError("Failed to delete tournament.");
    }
  };

  const handleBookingStatus = async (bookingId, newStatus) => {
    try {
      await apiClient.patch(`/admin/bookings/${bookingId}/`, { status: newStatus });
      await loadAll();
    } catch {
      setError("Failed to update booking status.");
    }
  };

  const handleUserRoleChange = async (userId, newRole) => {
    try {
      await apiClient.patch(`/auth/admin/users/${userId}/`, { role: newRole });
      await loadAll();
    } catch {
      setError("Failed to update user role.");
    }
  };

  const kpis = dashboard?.kpis;

  return (
    <AppLayout title="Admin & RBAC Dashboard">
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {loading || !kpis ? (
        <Skeleton variant="rounded" height={240} />
      ) : (
        <>
          <Grid container spacing={2.5} mb={3}>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Card>
                <CardContent>
                  <Typography variant="body2" color="text.secondary">
                    Total Tournaments
                  </Typography>
                  <Typography variant="h4" mt={0.5}>
                    {kpis.total_tournaments}
                  </Typography>
                  <Typography variant="caption" color="secondary.main">
                    {kpis.upcoming_tournaments} upcoming
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Card>
                <CardContent>
                  <Typography variant="body2" color="text.secondary">
                    Active Bookings
                  </Typography>
                  <Typography variant="h4" mt={0.5}>
                    {kpis.active_bookings}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {kpis.checked_in_bookings} checked in
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Card>
                <CardContent>
                  <Typography variant="body2" color="text.secondary">
                    Total Revenue
                  </Typography>
                  <Typography variant="h4" mt={0.5}>
                    ₹{Number(kpis.total_revenue).toLocaleString()}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Occupancy: {kpis.occupancy_rate}%
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Card>
                <CardContent>
                  <Typography variant="body2" color="text.secondary">
                    Registered Players
                  </Typography>
                  <Typography variant="h4" mt={0.5}>
                    {kpis.total_players}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Access: {user?.role?.toUpperCase()}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          <Card>
            <Box sx={{ borderBottom: 1, borderColor: "divider", px: 2 }}>
              <Tabs value={tab} onChange={(_, v) => setTab(v)}>
                <Tab label="Tournaments" />
                <Tab label="Bookings & Check-In" />
                {isAdmin && <Tab label="Users & RBAC" />}
              </Tabs>
            </Box>

            {tab === 0 && (
              <Box p={2}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
                  <Typography variant="h6">Manage Tournaments</Typography>
                  <Button
                    variant="contained"
                    startIcon={<AddIcon />}
                    onClick={openCreateDialog}
                  >
                    New Tournament
                  </Button>
                </Stack>
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Title</TableCell>
                        <TableCell>Format</TableCell>
                        <TableCell>Start Date</TableCell>
                        <TableCell>Fee</TableCell>
                        <TableCell>Seats</TableCell>
                        <TableCell>Status</TableCell>
                        <TableCell align="right">Actions</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {tournaments.map((t) => (
                        <TableRow key={t.id} hover>
                          <TableCell fontWeight={600}>{t.title}</TableCell>
                          <TableCell>{t.format}</TableCell>
                          <TableCell>{t.start_date}</TableCell>
                          <TableCell>₹{Number(t.entry_fee).toLocaleString()}</TableCell>
                          <TableCell>
                            {t.active_bookings_count}/{t.max_players}
                          </TableCell>
                          <TableCell>
                            <Chip size="small" label={t.status.toUpperCase()} />
                          </TableCell>
                          <TableCell align="right">
                            <IconButton size="small" onClick={() => openEditDialog(t)}>
                              <EditIcon fontSize="small" />
                            </IconButton>
                            <IconButton
                              size="small"
                              color="error"
                              onClick={() => handleDeleteTournament(t.id)}
                            >
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Box>
            )}

            {tab === 1 && (
              <Box p={2}>
                <Typography variant="h6" mb={2}>
                  Player Bookings &amp; Check-In
                </Typography>
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Ref</TableCell>
                        <TableCell>Player</TableCell>
                        <TableCell>Tournament</TableCell>
                        <TableCell>Category</TableCell>
                        <TableCell>Status</TableCell>
                        <TableCell align="right">Actions</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {bookings.map((b) => (
                        <TableRow key={b.id} hover>
                          <TableCell>{b.booking_reference}</TableCell>
                          <TableCell>
                            {b.player_name} ({b.player_elo})
                          </TableCell>
                          <TableCell>{b.tournament_title}</TableCell>
                          <TableCell>{b.category}</TableCell>
                          <TableCell>
                            <Chip size="small" label={b.status.toUpperCase()} />
                          </TableCell>
                          <TableCell align="right">
                            {b.status === "confirmed" && (
                              <Button
                                size="small"
                                color="secondary"
                                startIcon={<CheckCircleIcon />}
                                onClick={() => handleBookingStatus(b.id, "checked_in")}
                              >
                                Check In
                              </Button>
                            )}
                            {b.status !== "cancelled" && (
                              <Button
                                size="small"
                                color="error"
                                onClick={() => handleBookingStatus(b.id, "cancelled")}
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
              </Box>
            )}

            {tab === 2 && isAdmin && (
              <Box p={2}>
                <Typography variant="h6" mb={2}>
                  Role-Based Access Control (Users)
                </Typography>
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Name</TableCell>
                        <TableCell>Email</TableCell>
                        <TableCell>ELO</TableCell>
                        <TableCell>Bookings</TableCell>
                        <TableCell>Role</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {users.map((u) => (
                        <TableRow key={u.id} hover>
                          <TableCell>{u.full_name}</TableCell>
                          <TableCell>{u.email}</TableCell>
                          <TableCell>{u.elo_rating}</TableCell>
                          <TableCell>{u.bookings_count}</TableCell>
                          <TableCell>
                            <Select
                              size="small"
                              value={u.role}
                              disabled={u.id === user?.id}
                              onChange={(e) => handleUserRoleChange(u.id, e.target.value)}
                            >
                              <MenuItem value="player">Player</MenuItem>
                              <MenuItem value="organizer">Organizer</MenuItem>
                              <MenuItem value="admin">Admin</MenuItem>
                            </Select>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Box>
            )}
          </Card>
        </>
      )}

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <Box component="form" onSubmit={handleSaveTournament}>
          <DialogTitle>{editingId ? "Edit Tournament" : "Create Tournament"}</DialogTitle>
          <DialogContent>
            <Stack spacing={2} mt={1}>
              <TextField
                label="Tournament Title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
                fullWidth
              />
              <TextField
                label="Description"
                multiline
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                fullWidth
              />
              <Stack direction="row" spacing={2}>
                <FormControl fullWidth>
                  <InputLabel>Format</InputLabel>
                  <Select
                    label="Format"
                    value={form.format}
                    onChange={(e) => setForm({ ...form, format: e.target.value })}
                  >
                    <MenuItem value="Classical">Classical</MenuItem>
                    <MenuItem value="Rapid">Rapid</MenuItem>
                    <MenuItem value="Blitz">Blitz</MenuItem>
                    <MenuItem value="Bullet">Bullet</MenuItem>
                  </Select>
                </FormControl>
                <TextField
                  label="Time Control"
                  value={form.time_control}
                  onChange={(e) => setForm({ ...form, time_control: e.target.value })}
                  required
                  fullWidth
                />
              </Stack>
              <TextField
                label="Venue"
                value={form.venue}
                onChange={(e) => setForm({ ...form, venue: e.target.value })}
                required
                fullWidth
              />
              <FormControlLabel
                control={
                  <Switch
                    checked={form.is_online}
                    onChange={(e) => setForm({ ...form, is_online: e.target.checked })}
                  />
                }
                label="Online Tournament"
              />
              <Stack direction="row" spacing={2}>
                <TextField
                  label="Start Date"
                  type="date"
                  InputLabelProps={{ shrink: true }}
                  value={form.start_date}
                  onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                  required
                  fullWidth
                />
                <TextField
                  label="End Date"
                  type="date"
                  InputLabelProps={{ shrink: true }}
                  value={form.end_date}
                  onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                  required
                  fullWidth
                />
              </Stack>
              <TextField
                label="Registration Deadline"
                type="date"
                InputLabelProps={{ shrink: true }}
                value={form.registration_deadline}
                onChange={(e) => setForm({ ...form, registration_deadline: e.target.value })}
                required
                fullWidth
              />
              <Stack direction="row" spacing={2}>
                <TextField
                  label="Entry Fee (₹)"
                  type="number"
                  value={form.entry_fee}
                  onChange={(e) => setForm({ ...form, entry_fee: e.target.value })}
                  required
                  fullWidth
                />
                <TextField
                  label="Prize Pool (₹)"
                  type="number"
                  value={form.prize_pool}
                  onChange={(e) => setForm({ ...form, prize_pool: e.target.value })}
                  required
                  fullWidth
                />
                <TextField
                  label="Max Players"
                  type="number"
                  value={form.max_players}
                  onChange={(e) => setForm({ ...form, max_players: e.target.value })}
                  required
                  fullWidth
                />
              </Stack>
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={saving}>
              {saving ? "Saving..." : "Save Tournament"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </AppLayout>
  );
}
