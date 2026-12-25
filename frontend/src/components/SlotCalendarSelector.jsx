import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  Grid,
  IconButton,
  Paper,
  Skeleton,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import EventBusyIcon from "@mui/icons-material/EventBusy";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import apiClient from "../api/client";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function toIsoDate(year, monthIndex, day) {
  const m = String(monthIndex + 1).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${year}-${m}-${d}`;
}

export default function SlotCalendarSelector({
  tournamentId,
  initialDate,
  selectedDate,
  onSelectDate,
  selectedSlot,
  onSelectSlot,
}) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const startRef = initialDate || todayStr;
  const [viewYear, setViewYear] = useState(() => Number(startRef.slice(0, 4)));
  const [viewMonth, setViewMonth] = useState(() => Number(startRef.slice(5, 7)) - 1);

  const [holidays, setHolidays] = useState({});
  const [slotsData, setSlotsData] = useState(null);
  const [slotsLoading, setSlotsLoading] = useState(false);

  useEffect(() => {
    apiClient
      .get("/holidays/")
      .then(({ data }) => {
        const list = data.results || data;
        const map = {};
        list.forEach((h) => {
          map[h.date] = h.name;
        });
        setHolidays(map);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!tournamentId || !selectedDate) return;
    let active = true;
    setSlotsLoading(true);
    apiClient
      .get(`/tournaments/${tournamentId}/slots/`, { params: { date: selectedDate } })
      .then(({ data }) => {
        if (active) setSlotsData(data);
      })
      .catch(() => {
        if (active) setSlotsData(null);
      })
      .finally(() => {
        if (active) setSlotsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tournamentId, selectedDate]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    return cells;
  }, [viewYear, viewMonth]);

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleString("en-US", {
    month: "long",
    year: "numeric",
  });

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <Stack spacing={2.5}>
      <Paper variant="outlined" sx={{ p: 2, borderRadius: 2.5 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.5}>
          <Typography variant="subtitle1" fontWeight={700}>
            {monthLabel}
          </Typography>
          <Stack direction="row" spacing={0.5}>
            <IconButton size="small" onClick={prevMonth} aria-label="Previous month">
              <ChevronLeftIcon />
            </IconButton>
            <IconButton size="small" onClick={nextMonth} aria-label="Next month">
              <ChevronRightIcon />
            </IconButton>
          </Stack>
        </Stack>

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: "repeat(7, 1fr)",
            gap: 0.75,
            textAlign: "center",
          }}
        >
          {WEEKDAYS.map((w) => (
            <Typography key={w} variant="caption" fontWeight={700} color="text.secondary" py={0.5}>
              {w}
            </Typography>
          ))}

          {calendarCells.map((day, idx) => {
            if (!day) return <Box key={`empty-${idx}`} />;
            const iso = toIsoDate(viewYear, viewMonth, day);
            const isPast = iso < todayStr;
            const holidayName = holidays[iso];
            const isSelected = iso === selectedDate;
            const isToday = iso === todayStr;
            const disabled = isPast || Boolean(holidayName);

            const btn = (
              <Button
                key={iso}
                size="small"
                disabled={disabled}
                variant={isSelected ? "contained" : isToday ? "outlined" : "text"}
                color={holidayName ? "warning" : isSelected ? "secondary" : "primary"}
                onClick={() => {
                  onSelectDate(iso);
                  onSelectSlot("");
                }}
                sx={{
                  minWidth: 0,
                  py: 0.8,
                  borderRadius: 2,
                  fontWeight: isSelected || isToday ? 700 : 500,
                  ...(holidayName && {
                    bgcolor: "warning.light",
                    color: "warning.contrastText",
                    opacity: 0.65,
                  }),
                }}
              >
                {day}
              </Button>
            );

            return holidayName ? (
              <Tooltip key={iso} title={`Official Holiday: ${holidayName}`}>
                <span>{btn}</span>
              </Tooltip>
            ) : (
              btn
            );
          })}
        </Box>

        <Stack direction="row" spacing={2} mt={2} flexWrap="wrap" useFlexGap>
          <Chip size="small" label="Selected" color="secondary" />
          <Chip size="small" label="Today" variant="outlined" color="primary" />
          <Chip size="small" icon={<EventBusyIcon />} label="Official Holiday" color="warning" variant="outlined" />
        </Stack>
      </Paper>

      <Paper variant="outlined" sx={{ p: 2, borderRadius: 2.5 }}>
        <Stack direction="row" alignItems="center" spacing={1} mb={1.5}>
          <AccessTimeIcon fontSize="small" color="primary" />
          <Typography variant="subtitle1" fontWeight={700}>
            Available Hourly Slots ({selectedDate})
          </Typography>
        </Stack>

        {slotsLoading ? (
          <Skeleton variant="rounded" height={110} />
        ) : slotsData?.holiday ? (
          <Alert severity="warning">
            {selectedDate} is an official holiday ({slotsData.holiday.name}). Please choose another date.
          </Alert>
        ) : slotsData?.is_past ? (
          <Alert severity="info">Cannot book slots for a past date.</Alert>
        ) : (
          <Grid container spacing={1}>
            {(slotsData?.slots || []).map((s) => {
              const active = selectedSlot === s.time_slot;
              return (
                <Grid size={{ xs: 12, sm: 6, md: 4 }} key={s.time_slot}>
                  <Button
                    fullWidth
                    size="small"
                    disabled={!s.is_available}
                    variant={active ? "contained" : "outlined"}
                    color={active ? "secondary" : "primary"}
                    onClick={() => onSelectSlot(s.time_slot)}
                    sx={{ py: 1, justifyContent: "space-between", px: 1.5 }}
                  >
                    <span>{s.time_slot}</span>
                    {s.is_booked && (
                      <Chip size="small" label="Booked" color="error" sx={{ height: 18, fontSize: 10 }} />
                    )}
                  </Button>
                </Grid>
              );
            })}
          </Grid>
        )}
      </Paper>
    </Stack>
  );
}
