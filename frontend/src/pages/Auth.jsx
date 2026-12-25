import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Divider,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import useAuthStore from "../store/authStore";

function extractErrorMessage(err) {
  const data = err?.response?.data;
  if (!data) return "Authentication failed. Please try again.";
  if (typeof data === "string") return data;
  if (data.detail) return data.detail;
  if (data.non_field_errors?.[0]) return data.non_field_errors[0];
  const firstKey = Object.keys(data)[0];
  if (firstKey && Array.isArray(data[firstKey])) {
    return `${firstKey}: ${data[firstKey][0]}`;
  }
  return "Please check your input and try again.";
}

export default function Auth() {
  const [tab, setTab] = useState(0);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [eloRating, setEloRating] = useState(1200);
  const [error, setError] = useState("");

  const { login, register, loading } = useAuthStore();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      let loggedUser;
      if (tab === 0) {
        loggedUser = await login(email, password);
      } else {
        loggedUser = await register({
          email,
          password,
          full_name: fullName,
          elo_rating: Number(eloRating) || 1200,
        });
      }
      navigate(loggedUser.role === "admin" ? "/admin" : "/tournaments");
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const quickLogin = async (demoEmail, demoPass) => {
    setError("");
    try {
      const loggedUser = await login(demoEmail, demoPass);
      navigate(loggedUser.role === "admin" ? "/admin" : "/tournaments");
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        bgcolor: "background.default",
        py: 4,
      }}
    >
      <Container maxWidth="sm">
        <Card sx={{ p: { xs: 1, sm: 2 } }}>
          <CardContent>
            <Stack direction="row" alignItems="center" spacing={1.5} mb={1}>
              <EmojiEventsIcon color="secondary" fontSize="large" />
              <Box>
                <Typography variant="h5">ChessHub</Typography>
                <Typography variant="body2" color="text.secondary">
                  Tournament Booking Platform • Django Auth &amp; Material UI
                </Typography>
              </Box>
            </Stack>

            <Tabs
              value={tab}
              onChange={(_, v) => {
                setTab(v);
                setError("");
              }}
              sx={{ my: 2 }}
              variant="fullWidth"
            >
              <Tab label="Sign In" />
              <Tab label="Create Account" />
            </Tabs>

            {error && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {error}
              </Alert>
            )}

            <Box component="form" onSubmit={handleSubmit}>
              <Stack spacing={2}>
                {tab === 1 && (
                  <>
                    <TextField
                      label="Full Name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                      fullWidth
                    />
                    <TextField
                      label="Current ELO Rating"
                      type="number"
                      value={eloRating}
                      onChange={(e) => setEloRating(e.target.value)}
                      inputProps={{ min: 100, max: 3000 }}
                      fullWidth
                    />
                  </>
                )}

                <TextField
                  label="Email Address"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  fullWidth
                />

                <TextField
                  label="Password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  fullWidth
                  helperText={tab === 1 ? "Minimum 8 characters" : ""}
                />

                <Button
                  type="submit"
                  variant="contained"
                  size="large"
                  disabled={loading}
                  fullWidth
                >
                  {loading
                    ? "Authenticating..."
                    : tab === 0
                    ? "Sign In with Session Cookie"
                    : "Register & Sign In"}
                </Button>
              </Stack>
            </Box>

            <Divider sx={{ my: 3 }}>
              <Chip label="Quick Demo Access (RBAC)" size="small" />
            </Divider>

            <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
              <Button
                variant="outlined"
                color="error"
                size="small"
                fullWidth
                onClick={() => quickLogin("admin@chesshub.com", "Admin@123")}
              >
                Admin Demo
              </Button>
              <Button
                variant="outlined"
                color="warning"
                size="small"
                fullWidth
                onClick={() => quickLogin("organizer@chesshub.com", "Organizer@123")}
              >
                Organizer Demo
              </Button>
              <Button
                variant="outlined"
                color="secondary"
                size="small"
                fullWidth
                onClick={() => quickLogin("ankit@chesshub.com", "Player@123")}
              >
                Player Demo
              </Button>
            </Stack>
          </CardContent>
        </Card>
      </Container>
    </Box>
  );
}
