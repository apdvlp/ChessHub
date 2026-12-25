# ChessHub – Tournament Booking Platform

**Tech Stack:** `React`, `Django`, `DRF (Django REST Framework)`, `MUI (Material UI)`

A full-stack, industry-grade chess tournament management and slot-booking platform built with a **Django + DRF** backend and a responsive **React + Material UI (MUI)** frontend.

---

## Key Highlights

- **Tournament Management & RBAC Admin Dashboard:** Developed a tournament management system featuring an **admin dashboard** with **role-based access control (RBAC)** (`admin`, `organizer`, `player`) and **CBV (Class-Based Views)** architecture.
- **Secure RESTful APIs & Session Auth:** Designed secure **RESTful APIs** using **DRF Serializers** and implemented session/cookie-based **Django Auth** with CSRF protection (`HttpOnly` session cookies + `X-CSRFToken`).
- **Interactive Material UI Frontend:** Built a responsive, interactive UI using **React** and **Material UI** to optimize the tournament booking lifecycle — from event discovery and ELO/format filtering to multi-step slot reservation, ticket management, and admin check-in.

---

## Architecture Overview

| Layer | Technology | Details |
| :--- | :--- | :--- |
| **Frontend** | React 19, Vite, Material UI (MUI v7), Zustand, Axios | Responsive `AppBar` + `Drawer` layout, multi-step `Stepper` booking flow, RBAC Admin Dashboard |
| **Backend** | Django 6, Django REST Framework (DRF), WhiteNoise | Class-Based Views (`APIView`, `GenericAPIView`, `ModelViewSet`), custom `User` model, DRF Serializers |
| **Auth & Security** | Session/Cookie-based Django Auth, CSRF, RBAC | `SessionAuthentication`, `IsAdminRole`, `IsOrganizerOrAdmin`, `IsOwnerOrAdmin` permissions |
| **Database** | SQLite (dev) / PostgreSQL via `DATABASE_URL` (prod) | `User`, `Tournament`, `TournamentBooking`, `Holiday` models |

---

## Role-Based Access Control (RBAC)

| Role | Capabilities |
| :--- | :--- |
| **Player** | Browse tournaments, book tournament slots, view & cancel own bookings, manage profile & ELO |
| **Organizer** | Create/edit/delete own tournaments, view scoped analytics, check-in or cancel bookings for own events |
| **Admin** | Full platform analytics, manage all tournaments & bookings, assign user roles (`player` / `organizer` / `admin`) |

---

## API Endpoints (CBV Architecture)

- **Auth & Users (`/api/auth/`)**
  - `GET /api/auth/csrf/` — Issue CSRF cookie
  - `POST /api/auth/register/` — Register player & start Django session
  - `POST /api/auth/login/` — Session/cookie-based login
  - `POST /api/auth/logout/` — End Django session
  - `GET/PATCH /api/auth/me/` — Current user profile
  - `GET/PATCH/DELETE /api/auth/admin/users/` — Admin RBAC user management
- **Tournaments & Bookings (`/api/`)**
  - `GET /api/health/` — Service health check
  - `GET/POST /api/tournaments/` — List/filter or create tournaments
  - `GET/PATCH/DELETE /api/tournaments/<id>/` — Tournament detail & management
  - `GET/POST /api/bookings/` — Player bookings list & creation
  - `POST /api/bookings/<id>/cancel/` — Cancel booking & mark refunded
  - `GET /api/admin/dashboard/` — Admin/Organizer KPI analytics
  - `GET/PATCH /api/admin/bookings/` — Admin/Organizer booking & check-in management

---

## Local Development Setup

### 1. Backend (Django + DRF)

```bash
cd backend
..\.venv\Scripts\python.exe manage.py migrate
..\.venv\Scripts\python.exe manage.py seed_chesshub
..\.venv\Scripts\python.exe manage.py runserver 8000
```

### 2. Frontend (React + Material UI)

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

### Demo Accounts (Seeded via `seed_chesshub`)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@chesshub.com` | `Admin@123` |
| **Organizer** | `organizer@chesshub.com` | `Organizer@123` |
| **Player** | `ankit@chesshub.com` | `Player@123` |

---

## Running Tests & Quality Checks

```bash
# Backend unit & integration tests (Auth, RBAC, Booking lifecycle)
cd backend
..\.venv\Scripts\python.exe manage.py test -v 2

# Frontend lint & production build
cd frontend
npm run lint
npm run build
```
