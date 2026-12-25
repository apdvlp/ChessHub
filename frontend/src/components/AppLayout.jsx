import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  AppBar,
  Avatar,
  Box,
  Chip,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Tooltip,
  Typography,
} from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import DashboardIcon from "@mui/icons-material/Dashboard";
import ConfirmationNumberIcon from "@mui/icons-material/ConfirmationNumber";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import PersonIcon from "@mui/icons-material/Person";
import LogoutIcon from "@mui/icons-material/Logout";
import useAuthStore from "../store/authStore";

const DRAWER_WIDTH = 256;

const ROLE_COLORS = {
  admin: "error",
  organizer: "warning",
  player: "secondary",
};

export default function AppLayout({ title, children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuthStore();

  const isStaffRole = user && (user.role === "admin" || user.role === "organizer");

  const navItems = [
    { label: "Tournaments", path: "/tournaments", icon: <EmojiEventsIcon /> },
    { label: "Slot Calendar", path: "/calendar", icon: <CalendarMonthIcon /> },
    { label: "Dashboard", path: "/dashboard", icon: <DashboardIcon /> },
    { label: "My Bookings", path: "/bookings", icon: <ConfirmationNumberIcon /> },
    ...(isStaffRole
      ? [{ label: "Admin Dashboard", path: "/admin", icon: <AdminPanelSettingsIcon /> }]
      : []),
    { label: "Profile", path: "/profile", icon: <PersonIcon /> },
  ];

  const handleLogout = async () => {
    await logout();
    navigate("/auth");
  };

  const drawerContent = (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <Box sx={{ p: 2.5, display: "flex", alignItems: "center", gap: 1.5 }}>
        <Avatar sx={{ bgcolor: "primary.main", width: 40, height: 40, fontWeight: 800 }}>
          ♞
        </Avatar>
        <Box>
          <Typography variant="h6" sx={{ lineHeight: 1.1 }}>
            ChessHub
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Tournament Platform
          </Typography>
        </Box>
      </Box>
      <Divider />
      <List sx={{ px: 1.5, py: 2, flexGrow: 1 }}>
        {navItems.map((item) => {
          const active = location.pathname.startsWith(item.path);
          return (
            <ListItemButton
              key={item.path}
              selected={active}
              onClick={() => {
                navigate(item.path);
                setMobileOpen(false);
              }}
              sx={{
                borderRadius: 2,
                mb: 0.5,
                "&.Mui-selected": {
                  bgcolor: "primary.main",
                  color: "primary.contrastText",
                  "& .MuiListItemIcon-root": { color: "primary.contrastText" },
                  "&:hover": { bgcolor: "primary.light" },
                },
              }}
            >
              <ListItemIcon sx={{ minWidth: 40 }}>{item.icon}</ListItemIcon>
              <ListItemText primary={item.label} />
            </ListItemButton>
          );
        })}
      </List>
      <Divider />
      {user && (
        <Box sx={{ p: 2 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 1.5 }}>
            <Avatar sx={{ bgcolor: "secondary.main", width: 36, height: 36 }}>
              {user.full_name?.charAt(0)?.toUpperCase() || "U"}
            </Avatar>
            <Box sx={{ minWidth: 0, flexGrow: 1 }}>
              <Typography variant="body2" fontWeight={600} noWrap>
                {user.full_name}
              </Typography>
              <Typography variant="caption" color="text.secondary" noWrap display="block">
                ELO {user.elo_rating}
              </Typography>
            </Box>
            <Chip
              size="small"
              label={user.role.toUpperCase()}
              color={ROLE_COLORS[user.role] || "default"}
            />
          </Box>
          <ListItemButton onClick={handleLogout} sx={{ borderRadius: 2, color: "error.main" }}>
            <ListItemIcon sx={{ minWidth: 36, color: "error.main" }}>
              <LogoutIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText primary="Sign Out" />
          </ListItemButton>
        </Box>
      )}
    </Box>
  );

  return (
    <Box sx={{ display: "flex", minHeight: "100vh", bgcolor: "background.default" }}>
      <AppBar
        position="fixed"
        color="inherit"
        elevation={0}
        sx={{
          width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
          ml: { md: `${DRAWER_WIDTH}px` },
          borderBottom: "1px solid #E2E8F0",
          bgcolor: "background.paper",
        }}
      >
        <Toolbar>
          <IconButton
            color="inherit"
            edge="start"
            onClick={() => setMobileOpen(!mobileOpen)}
            sx={{ mr: 2, display: { md: "none" } }}
          >
            <MenuIcon />
          </IconButton>
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            {title}
          </Typography>
          {user && (
            <Tooltip title={`Signed in as ${user.email}`}>
              <Chip
                label={`${user.role.toUpperCase()} • ${user.elo_rating} ELO`}
                variant="outlined"
                color={ROLE_COLORS[user.role] || "default"}
                size="small"
              />
            </Tooltip>
          )}
        </Toolbar>
      </AppBar>

      <Box component="nav" sx={{ width: { md: DRAWER_WIDTH }, flexShrink: { md: 0 } }}>
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: "block", md: "none" },
            "& .MuiDrawer-paper": { boxSizing: "border-box", width: DRAWER_WIDTH },
          }}
        >
          {drawerContent}
        </Drawer>
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: "none", md: "block" },
            "& .MuiDrawer-paper": {
              boxSizing: "border-box",
              width: DRAWER_WIDTH,
              borderRight: "1px solid #E2E8F0",
            },
          }}
          open
        >
          {drawerContent}
        </Drawer>
      </Box>

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: { xs: 2, sm: 3 },
          width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
          mt: 8,
        }}
      >
        {children}
      </Box>
    </Box>
  );
}
