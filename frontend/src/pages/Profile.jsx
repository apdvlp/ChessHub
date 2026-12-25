import { useState } from "react";
import {
  Alert,
  Button,
  Card,
  CardContent,
  Chip,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import AppLayout from "../components/AppLayout";
import useAuthStore from "../store/authStore";

export default function Profile() {
  const { user, updateProfile } = useAuthStore();
  const [fullName, setFullName] = useState(user?.full_name || "");
  const [eloRating, setEloRating] = useState(user?.elo_rating || 1200);
  const [fideId, setFideId] = useState(user?.fide_id || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");
    try {
      await updateProfile({
        full_name: fullName,
        elo_rating: Number(eloRating),
        fide_id: fideId,
        phone,
      });
      setMessage("Profile updated successfully.");
    } catch {
      setError("Failed to update profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppLayout title="Player Profile">
      <Card sx={{ maxWidth: 600 }}>
        <CardContent>
          <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
            <Typography variant="h6">Account Details</Typography>
            <Chip label={`ROLE: ${user?.role?.toUpperCase()}`} color="primary" size="small" />
          </Stack>

          {message && (
            <Alert severity="success" sx={{ mb: 2 }}>
              {message}
            </Alert>
          )}
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <form onSubmit={handleSave}>
            <Stack spacing={2}>
              <TextField label="Email" value={user?.email || ""} disabled fullWidth />
              <TextField
                label="Full Name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                fullWidth
              />
              <TextField
                label="ELO Rating"
                type="number"
                value={eloRating}
                onChange={(e) => setEloRating(e.target.value)}
                fullWidth
              />
              <TextField
                label="FIDE ID"
                value={fideId}
                onChange={(e) => setFideId(e.target.value)}
                fullWidth
              />
              <TextField
                label="Phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                fullWidth
              />
              <Button type="submit" variant="contained" disabled={saving}>
                {saving ? "Saving..." : "Save Changes"}
              </Button>
            </Stack>
          </form>
        </CardContent>
      </Card>
    </AppLayout>
  );
}
