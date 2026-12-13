# Event Ticket Booking System

A full-stack event ticket booking application, built as a Test-Driven
Development (TDD) assessment. Users register, browse and search upcoming
events, book tickets and cancel their bookings. Admins create, update and
cancel events and add seats.

- **Backend:** a RESTful API in Node.js, TypeScript and Express, with JWT
  authentication, PostgreSQL (Neon) and Prisma.
- **Frontend:** a single-page application in React, TypeScript and Tailwind CSS.
- **Process:** every behaviour was written test first, and the Git history shows
  the RED, GREEN and REFACTOR steps.

## Table of contents

1. [Features](#features)
2. [Tech stack](#tech-stack)
3. [Architecture and project structure](#architecture-and-project-structure)
4. [Business rules](#business-rules)
5. [Local setup guide](#local-setup-guide)
6. [Environment variables](#environment-variables)
7. [Available scripts](#available-scripts)
8. [Troubleshooting](#troubleshooting)
9. [API reference](#api-reference)
10. [Testing](#testing)
11. [Deployment](#deployment)
12. [Frontend notes](#frontend-notes)
13. [Known limitations](#known-limitations)
14. [Git workflow and commit conventions](#git-workflow-and-commit-conventions)
15. [My AI Usage](#my-ai-usage)

---

## Features

**For every signed-in user**

- Register and log in. Sessions use a JWT.
- Browse upcoming events on the home page.
- Search and filter by name, venue, category, date range and price range.
- Book tickets. The dialog lets the user pick how many, and shows the unit price
  and the total.
- The Book button is disabled, with the reason shown, when an event is sold out,
  has started or was cancelled.
- View their bookings on **My Bookings** and cancel one that is still
  cancellable.

**For admins**

- Create and edit events.
- Add seats to an event.
- Cancel an event. It leaves the event list, and people who had booked it see
  "Event cancelled by organizer" on My Bookings, so nobody is left confused.

**Quality of life**

- Light and dark themes, a layout that works from 375px phones to desktops,
  toast confirmations, skeleton loaders, empty states, soft animations that
  respect "reduced motion", and keyboard-friendly dialogs.

## Tech stack

| Layer | Technology |
|---|---|
| Backend | Node.js 22, TypeScript, Express 5 |
| Database | PostgreSQL on [Neon](https://neon.tech), accessed through Prisma 7 and the Neon driver adapter |
| Validation and auth | zod, `jsonwebtoken` (JWT), `bcrypt` |
| Backend tests | Jest, ts-jest, Supertest |
| Frontend | React, TypeScript, Vite, Tailwind CSS v4, React Router, Axios |
| Frontend tests | Vitest, React Testing Library |
| Delivery | Docker (one image each for the backend and the frontend), Docker Compose |

## Architecture and project structure

The backend is layered, and each layer has one job:

```
route  ->  controller  ->  service  ->  repository  ->  database
 URL        HTTP only      business      Prisma
 + guards   (req / res)    rules         queries
```

- **Routes** attach authentication (`authenticate`), authorisation
  (`requireAdmin`) and request validation (zod) to each URL.
- **Controllers** handle HTTP only.
- **Services** hold the business rules.
- **Repositories** hold database access, including the transactions that keep
  seat counts correct.

Every error leaves the API in one shape, so the frontend can rely on it (see
[Error format](#error-format)).

```
.
├── backend/
│   ├── prisma/                 Schema and migrations
│   ├── prisma7.config.ts       Prisma configuration (schema, migrations, DIRECT_URL)
│   ├── src/
│   │   ├── config/             Typed, validated environment (env.ts)
│   │   ├── controllers/        HTTP handlers
│   │   ├── services/           Business rules
│   │   ├── repositories/       Database access
│   │   ├── routes/             Route tables with guards
│   │   ├── middleware/         authenticate, require-admin, validate, error handler
│   │   ├── schemas/            zod request schemas
│   │   ├── errors/             AppError
│   │   ├── scripts/            Admin seed script
│   │   ├── test-utils/         Test database reset and test env loader
│   │   └── generated/prisma/   Generated Prisma client (git-ignored)
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── components/         admin/, bookings/, events/, ui/
│   │   ├── context/            Auth, theme and toast state
│   │   ├── hooks/              Loading and error state, filters, motion
│   │   ├── layouts/ pages/ routes/
│   │   ├── lib/                Axios client, token storage, formatting, errors
│   │   └── services/           Typed API calls (auth, events, bookings)
│   ├── nginx.conf              Serves the SPA and forwards /api in Docker
│   └── Dockerfile
├── infra/                      Tests for the Docker images and Compose file
├── prompts/                    AI chat history
├── docker-compose.yml
└── README.md
```

In the frontend, **services** call the shared Axios client, **hooks** hold
loading and error state, and **components** only render.

## Business rules

1. **Unique event code.** Creating or updating an event with a code that
   already exists is rejected with a clear error.
2. **Ticket count.** It must be a whole number of at least 1 and no more than
   the seats available. Invalid requests are rejected and the seats do not
   change.
3. **No past events.** An event whose date and time have passed cannot be
   booked.
4. **Booking record.** Each booking stores the user, the event, the number of
   tickets, the total price (the price at the time of booking multiplied by the
   tickets), the booking time and a status (`CONFIRMED` or `CANCELLED`).
5. **Cancellation.** Only the user who made the booking can cancel it, and only
   before the event starts. Cancelling marks it `CANCELLED` and returns its
   tickets to the seats. A booking cannot be cancelled twice, so seats are
   never returned twice.
6. **Roles.** Registration always creates a `USER`. Admins exist only through
   the seed script.
7. **Deleting an event cancels it.** `DELETE /api/events/:id` never removes the
   row. It sets the event's status to `CANCELLED` and records `cancelledAt`.
   The event then disappears from the list and search, and it can no longer be
   booked.
8. **Times and prices.** Dates are stored in UTC and shown in the viewer's local
   time. Prices are in rupees and stored as decimals.

## Local setup guide

This guide takes you from a fresh clone to a running application. There are two
ways to run it: [manually](#option-a-run-it-manually) (best for development) or
[with Docker](#option-b-run-it-with-docker-compose).

### Prerequisites

| Tool | Version | Notes |
|---|---|---|
| Node.js | 22 LTS | The Docker images use Node 22. npm comes with it. |
| Git | any recent | |
| A Neon account | free tier | The backend uses Prisma's Neon driver, so the database must be a Neon Postgres database. Sign up at [neon.tech](https://neon.tech). |
| Docker Desktop | optional | Only for Option B. |

### Step 1: Clone the repository

```bash
git clone https://github.com/ThakurPradhumnSinghTomar/event-ticket-booking-system.git
cd event-ticket-booking-system
```

### Step 2: Create the databases on Neon

You need two databases: one for the running app and one for the backend tests.
Neon makes this easy with branches.

1. In the Neon console, create a project. Its default branch, `main`, will be
   your **development** database.
2. Create a second branch called `test` from `main`. This is your **test**
   database.
3. For each branch, open **Connect** and copy two connection strings:
   - the **pooled** one, whose host contains `-pooler`. This becomes
     `DATABASE_URL`.
   - the **direct** one, without `-pooler`. This becomes `DIRECT_URL`. Prisma
     uses it to run migrations.

> **The test suite empties every table** in the database it points to. Never
> point `.env.test` at a database that holds data you want to keep.

### Option A: Run it manually

#### Step 3: Set up and start the backend

```bash
cd backend
npm install
cp .env.example .env
```

Open `backend/.env` and fill it in. `.env` is git-ignored and must never be
committed.

```dotenv
DATABASE_URL="<pooled connection string for the dev branch>"
DIRECT_URL="<direct connection string for the dev branch>"
JWT_SECRET="<a random string of at least 32 characters>"
JWT_EXPIRES_IN="1d"
PORT=3000

# Only used by the admin seed script (next steps).
ADMIN_EMAIL="admin@example.com"
ADMIN_PASSWORD="choose-a-strong-password"
```

To generate a strong `JWT_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Then prepare the database and start the server:

```bash
# 1. Generate the Prisma client. It is git-ignored, so do this after every
#    install and after every schema change.
npx prisma generate --config prisma7.config.ts

# 2. Apply the migrations to your dev database.
npx prisma migrate deploy --config prisma7.config.ts

# 3. Create the admin user from ADMIN_EMAIL and ADMIN_PASSWORD.
npm run seed:admin

# 4. Start the API with auto-reload on http://localhost:3000
npm run dev
```

The `--config prisma7.config.ts` flag is needed because the project's Prisma
settings live in that file.

Check that the API is up (in a second terminal):

```bash
curl http://localhost:3000/api/health
# {"status":"ok"}
```

About the admin seed: the password must be at least 8 characters. The script
upserts by email, so running it again resets that admin's password. If an
ordinary user already has that email, it promotes them to admin.

#### Step 4: Set up and start the frontend

In a new terminal:

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

Vite prints the address, normally **http://localhost:5173**.

`.env.local` sets `VITE_API_URL=/api`. In development the browser calls `/api`
on the Vite server, which forwards it to the backend on port 3000 (see
`frontend/vite.config.ts`), so the browser makes no cross-origin request. Keep
the backend running on port 3000, or change the proxy target in
`vite.config.ts`.

#### Step 5: Try it out

1. Open the app and choose **Register** to create a normal user, then log in.
2. Log out, then log in with the admin email and password from your `.env`.
   An **Admin** link appears in the navbar.
3. As the admin, choose **Create event** and add one or two events with a
   future date.
4. Log in as the normal user, find an event, choose **Book**, pick a number of
   tickets and confirm.
5. Open **My Bookings** to see the booking, and cancel it to see the seats
   return.

The home page lists only upcoming events. A new database has none until an
admin creates them.

### Option B: Run it with Docker Compose

Docker runs the backend and the frontend together. The frontend's nginx serves
the app on one port and forwards `/api` to the backend, so there is no CORS to
deal with. The database is still your Neon database. There is no Postgres
container.

```bash
# 1. Create backend/.env as in Step 3, including ADMIN_EMAIL and ADMIN_PASSWORD.
cp backend/.env.example backend/.env

# 2. Apply the migrations and create the admin (one-off tools).
docker compose run --rm migrate
docker compose run --rm seed-admin

# 3. Build and start everything.
docker compose up --build
```

Then open **http://localhost:8080**. To use another port, set `FRONTEND_PORT`,
for example `FRONTEND_PORT=9000 docker compose up --build`. The backend is not
published on the host; use the frontend address.

### Running the tests

The frontend tests need nothing else:

```bash
cd frontend
npm run test:run
```

The backend tests use a real database, so first create `backend/.env.test` with
the connection strings of your **`test` Neon branch**:

```dotenv
DATABASE_URL="<pooled connection string for the test branch>"
DIRECT_URL="<direct connection string for the test branch>"
JWT_SECRET="<a random string of at least 32 characters>"
JWT_EXPIRES_IN="1d"
PORT=3000
```

Apply the migrations to the test branch once, then run the tests:

```bash
cd backend
npx dotenv -e .env.test -- npx prisma migrate deploy --config prisma7.config.ts
npm test
```

See [Testing](#testing) for more.

## Environment variables

### Backend (`backend/.env`)

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | Pooled Neon connection string, used by the running app. Must be a valid URL. |
| `DIRECT_URL` | Yes | Direct (non-pooled) Neon connection string, used by Prisma migrations. |
| `JWT_SECRET` | Yes | Secret used to sign tokens. At least 32 characters. |
| `JWT_EXPIRES_IN` | No | Token lifetime. Defaults to `1d`. |
| `PORT` | No | API port. Defaults to `3000`. |
| `ADMIN_EMAIL` | For seeding | Email of the admin to create with `npm run seed:admin`. |
| `ADMIN_PASSWORD` | For seeding | Password for that admin, at least 8 characters. |

The server validates these at start-up and stops with a clear message if one
is missing or invalid.

### Backend tests (`backend/.env.test`)

The same variables as above, pointing at the test branch. Jest loads this file
instead of `.env`. The admin variables are not needed.

### Frontend (`frontend/.env.local`)

| Variable | Description |
|---|---|
| `VITE_API_URL` | Base URL of the API. Use `/api` so requests go through the dev proxy. |

### Docker Compose

| Variable | Default | Description |
|---|---|---|
| `FRONTEND_PORT` | `8080` | Host port for the web app. |

## Available scripts

### Backend (`cd backend`)

| Command | What it does |
|---|---|
| `npm run dev` | Starts the API with auto-reload. |
| `npm run build` | Compiles TypeScript to `dist/`. |
| `npm start` | Runs the compiled server from `dist/`. |
| `npm test` | Runs the Jest suite. |
| `npm run test:coverage` | Runs the suite and prints a coverage table. |
| `npm run lint` | Lints the code with ESLint. |
| `npm run format` | Formats the code with Prettier. |
| `npm run format:check` | Checks formatting without changing files. |
| `npm run seed:admin` | Creates or updates the admin user from the environment. |

### Frontend (`cd frontend`)

| Command | What it does |
|---|---|
| `npm run dev` | Starts the Vite dev server. |
| `npm run build` | Type-checks and builds for production into `dist/`. |
| `npm run preview` | Serves the production build locally. |
| `npm test` | Runs Vitest in watch mode. |
| `npm run test:run` | Runs the Vitest suite once. |
| `npm run lint` | Lints the code with ESLint. |

## Troubleshooting

| Problem | Likely cause and fix |
|---|---|
| `Invalid environment configuration` when the server starts | A required variable is missing or wrong. The lines above the error name it. `JWT_SECRET` needs at least 32 characters and both database URLs must be valid URLs. |
| `Cannot find module '../generated/prisma/client'` | The Prisma client has not been generated. Run `npx prisma generate --config prisma7.config.ts` in `backend/`. |
| `ADMIN_EMAIL and ADMIN_PASSWORD must be set` | Add both to `backend/.env`. The password needs at least 8 characters. |
| Network errors or `404` on `/api/...` in the browser | The backend is not running on port 3000, or `.env.local` is missing. Check `curl http://localhost:3000/api/health`. |
| The home page says to sign in | The events API requires a login. Register or log in first. |
| The home page shows no events | No upcoming events exist. Log in as the admin and create some. Past events are never listed. |
| The Admin link is missing | You are not logged in as an admin. Run `npm run seed:admin` and log in with those credentials. |
| Database connection errors | Check that the connection strings are the ones for the right Neon branch and that they include `sslmode=require`. Neon databases also pause when idle, so the first request after a pause can be slow. |
| Migration errors such as "already exists" or drift on a database you set up earlier | The migration history was squashed into a single `init` migration. A database that already has the older migrations applied must be reset or recreated, for example by creating a fresh Neon branch. A new database needs nothing special. |
| Backend tests wipe data | They empty the whole database in `.env.test`. Point it only at the `test` branch. |
| Port 3000 or 5173 is already in use | Stop the other process, or change `PORT` (and the proxy target in `vite.config.ts`). |

## API reference

All routes are under `/api`. Everything except register, login and the health
check needs `Authorization: Bearer <token>`.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Health check. Returns `{"status":"ok"}`. |
| `POST` | `/api/auth/register` | Public | Creates a `USER`. Needs `email` and a `password` of at least 8 characters. |
| `POST` | `/api/auth/login` | Public | Returns a JWT and the user. |
| `GET` | `/api/auth/me` | Auth | Returns the signed-in user. |
| `POST` | `/api/events` | Admin | Creates an event. |
| `GET` | `/api/events` | Auth | Lists upcoming, active events, soonest first. Cancelled events are not listed. |
| `GET` | `/api/events/search` | Auth | Searches upcoming, active events. See the filters below. |
| `PUT` | `/api/events/:id` | Admin | Updates an event. A duplicate code is rejected. |
| `DELETE` | `/api/events/:id` | Admin | Cancels the event: sets its status to `CANCELLED`. The row is kept. |
| `POST` | `/api/events/:id/book` | Auth | Books tickets: `{ "tickets": 2 }`. |
| `POST` | `/api/events/:id/add-seats` | Admin | Adds seats: `{ "seats": 50 }`. |
| `GET` | `/api/bookings/me` | Auth | The caller's bookings, newest first, each with its event. |
| `POST` | `/api/bookings/:id/cancel` | Owner | Cancels the caller's own booking. |

### Event fields

```json
{
  "code": "EVT-JAZZ",
  "name": "Jazz Night",
  "venue": "Blue Hall",
  "category": "CONCERT",
  "startsAt": "2026-12-31T19:30:00.000Z",
  "price": 750,
  "seatsAvailable": 120
}
```

- `category` is one of `CONCERT`, `CONFERENCE`, `SPORTS`, `THEATRE`.
- `startsAt` is an ISO 8601 date and time in UTC.
- `price` is a number of 0 or more. `seatsAvailable` is a whole number of 0 or
  more.
- An event also has a unique `id` and a `status` of `ACTIVE` or `CANCELLED`.
- Prices come back from the API as **strings** (decimals).

### Search filters

`GET /api/events/search` takes these optional query parameters. They can be
combined.

| Parameter | Meaning |
|---|---|
| `name` | Partial, case-insensitive match. |
| `venue` | Partial, case-insensitive match. |
| `category` | One of the four categories. |
| `startDate`, `endDate` | ISO 8601 date times, inclusive. `startDate` must not be after `endDate`. |
| `minPrice`, `maxPrice` | Numbers of 0 or more. `minPrice` must not exceed `maxPrice`. |

Invalid parameters return `400`.

### Booking tickets

`POST /api/events/:id/book`

```json
{ "tickets": 2 }
```

Success returns `201`:

```json
{
  "booking": {
    "id": "…",
    "userId": "…",
    "eventId": "…",
    "tickets": 2,
    "totalPrice": "998",
    "status": "CONFIRMED",
    "bookedAt": "…"
  }
}
```

| Status | Code | Meaning |
|---|---|---|
| 400 | `VALIDATION_ERROR` | `tickets` is missing, not a whole number, or below 1. |
| 400 | `EVENT_NOT_BOOKABLE` | The event cannot be booked, for example because it has started or was cancelled. |
| 400 | `INSUFFICIENT_SEATS` | More tickets were asked for than seats remain. |
| 400 | `BOOKING_UNAVAILABLE` | The seats could not be reserved, for example because another booking took them first. |
| 404 | `EVENT_NOT_FOUND` | No such event. |

Seats are reserved with a conditional update inside a database transaction. It
only succeeds while the event is active, has not started and still has enough
seats, so a booking can never take more seats than remain.

### Cancelling a booking

`POST /api/bookings/:id/cancel` returns `200` with `{ "booking": … }`.

| Status | Code | Meaning |
|---|---|---|
| 404 | `BOOKING_NOT_FOUND` | No such booking. |
| 403 | `FORBIDDEN` | The booking belongs to someone else. |
| 400 | `BOOKING_ALREADY_CANCELLED` | It was already cancelled. |
| 400 | `EVENT_ALREADY_STARTED` | The event has started. |

### Error format

Every error, on every endpoint, has the same shape:

```json
{
  "error": {
    "code": "STRING",
    "message": "Human readable",
    "details": []
  }
}
```

Other codes you may see: `UNAUTHORIZED` (missing, malformed or expired token),
`FORBIDDEN` (not an admin), `NOT_FOUND` (unknown route),
`DUPLICATE_EVENT_CODE`, `INVALID_EVENT_ID` and `INTERNAL_SERVER_ERROR`.

## Testing

### Approach

The project follows strict TDD. Each behaviour has a commit that adds a failing
test (RED), a commit with the minimum code to pass it (GREEN), and, where it
helps, a separate refactor commit. Test names read as documentation, for
example `rejects booking when the event has already started`.

### Backend

- **Tools:** Jest, ts-jest and Supertest. The tests call the real Express app
  and a real PostgreSQL database (the Neon `test` branch).
- **Isolation:** every table is truncated between tests (`resetDatabase` in
  `src/test-utils/db.ts`), so tests never depend on each other.
- **Covers:** registration and login, token and role guards, event CRUD, the
  unique-code rule, listing and search, booking, the price snapshot,
  cancellation rules, the admin seed, and the standard error shape.

```bash
cd backend
npm test                  # run the suite
npm run test:coverage     # run it and print the coverage table
```

Set up `.env.test` first, as described in
[Running the tests](#running-the-tests). The coverage report is also written to
`backend/coverage/` (git-ignored). Open `coverage/lcov-report/index.html` for
the browsable version.

### Frontend

- **Tools:** Vitest, React Testing Library and jsdom. The API services are
  mocked, so these tests need no database and no network.
- **Covers:** the API client and 401 handling, auth state and protected routes,
  the login and register forms, the events list and filters, the booking dialog,
  My Bookings, the admin forms and dialogs, toasts, loading and empty states,
  dialog accessibility and the motion helpers.

```bash
cd frontend
npm run test:run
npm run build
npm run lint
```

**Latest result:** 43 test files and 384 tests, all passing. The production
build and ESLint both finish without errors.

### Infrastructure

The files in `infra/` are tests that check the Docker images and the Compose
file.

## Deployment

The repository deploys to [Vercel](https://vercel.com) as one project with two
services, described in `vercel.json`:

| Service | Folder | Public path |
|---|---|---|
| `backend` | `backend/` (Express) | `/api/*` |
| `frontend` | `frontend/` (Vite) | everything else |

Both services share one domain, so the browser calls `/api` on the same origin
as the app and no cross-origin setup is needed. The backend's build command
generates the Prisma client first, because that client is git-ignored.

1. **Create a production database.** Use a new Neon branch (for example
   `production`), separate from the dev and test branches.
2. **Import the repository in Vercel** and keep the Services preset.
3. **Set the environment variables** on the project:

   | Variable | Value |
   |---|---|
   | `DATABASE_URL` | Pooled connection string of the production branch |
   | `DIRECT_URL` | Direct connection string of the production branch |
   | `JWT_SECRET` | A new random string of at least 32 characters |
   | `JWT_EXPIRES_IN` | For example `1d` |
   | `VITE_API_URL` | `/api` |

   Do not put `ADMIN_EMAIL` or `ADMIN_PASSWORD` on Vercel.
4. **Run the migrations and create the admin from your own machine**, against
   the production database. Put the production values, plus `ADMIN_EMAIL` and
   `ADMIN_PASSWORD`, in a git-ignored `backend/.env.production`, then:

   ```bash
   cd backend
   npx dotenv -e .env.production -- npx prisma migrate deploy --config prisma7.config.ts
   npx dotenv -e .env.production -- npm run seed:admin
   ```
5. **Check it:** open `https://<your-domain>/api/health`. It should return
   `{"status":"ok"}`.

## Frontend notes

### Explore Events

- The home page lists upcoming events and requires a login, as the API does.
- Name, venue, category, date range and price range filters use
  `GET /api/events/search`, debounced by 300 ms.
- Dates cover whole days in the viewer's time zone. Prices are shown in rupees.

### Bookings

- **Book:** each event card has a Book button. It is disabled, with the reason
  shown, when the event is sold out, has started or was cancelled. The dialog
  lets the user pick 1 to the seats available, shows the unit price and total,
  and locks while the request runs so one click books once.
- **Stale seats:** after a booking, or after a failure that means seats changed
  (`INSUFFICIENT_SEATS`, `BOOKING_UNAVAILABLE`, `EVENT_NOT_BOOKABLE`,
  `EVENT_NOT_FOUND`), the event list refreshes in place and the dialog follows
  the new counts. A failed refresh keeps what is on screen.
- **My Bookings:** `/my-bookings` shows each booking's event, date, venue,
  tickets, total and status, with loading, empty and error states. Cancel
  appears only on confirmed bookings for events that have not started, and asks
  for confirmation first. After any cancel attempt the list refreshes, since the
  booking may already have been cancelled.
- **Cancelled events:** the backend does not change a booking when its event is
  cancelled, so the UI shows "Event cancelled by organizer" from the event's
  status instead of changing the booking's status.
- **Sessions:** a 401 while booking or cancelling ends the session through the
  shared Axios client; the dialog disappears with the signed-in view.
- **Accessibility:** dialogs share `components/ui/modal.tsx`: labelled, focus
  moves in and returns to the opener, Escape closes (not while a request runs)
  and Tab stays inside.
- Totals are computed in whole paise (`multiplyPrice`) to avoid floating-point
  error; the backend's `totalPrice` is what the confirmation shows.

### Admin

- **Where:** admins see the tools on the Explore page and on `/admin` ("Event
  Management"), which reuses the same event list. The navbar shows the Admin
  link to admins only. Regular users get no admin controls and the route shows
  Access Denied. This is for navigation only; the backend enforces access.
- **Create and edit:** one form dialog (`components/admin/event-form-dialog.tsx`)
  with code, name, venue, category, date and time, price in rupees and seats.
  It validates before sending, shows a duplicate code (`DUPLICATE_EVENT_CODE`)
  on the code field, and locks while saving. Editing sends every field, as the
  API expects. The date is entered in local time and sent as UTC.
- **Add seats:** a dialog that accepts only whole numbers of 1 or more and shows
  the seat count after adding.
- **Cancel event:** asks for confirmation first. The API does not report how
  many bookings an event has, so the dialog describes the effect without a
  count: existing bookings are not changed, and ticket holders see "Event
  cancelled by organizer" on My Bookings.
- Cancelled events show a "Cancelled" badge and no admin actions.
- After each change the list refreshes in place.

### UX polish

- **Toasts:** `ToastProvider` (`src/context/toast-context.tsx`) is mounted in
  `main.tsx`. Call `useToast().notify(message, tone)` for short confirmations.
  Success toasts use `role="status"`, errors use `role="alert"`, and each one
  goes away after five seconds or when dismissed. Outside a provider,
  `notify` does nothing. Toasts confirm: booking cancelled, event created,
  updated or cancelled, and seats added.
- **Loading and empty states:** `CardSkeletonGrid` shows placeholder cards
  (announced as a single status) while events and bookings load. `EmptyState`
  shows an icon, a message and an optional action.
- **Responsive:** the layout was checked at 375px and 1280px in both themes;
  the date filters take a full row on phones.
- **Accessibility:** a "Skip to main content" link appears on first Tab, and
  the ticket count and seat count messages are linked to their fields
  (`aria-invalid`, `aria-describedby`).

### Authentication

- The JWT is the only auth data kept in `localStorage` (`src/lib/token-storage.ts`).
- The shared Axios client (`src/lib/api.ts`) adds the `Authorization` header and
  ends the session when the backend rejects the token.
- `ProtectedRoute` guards `/my-bookings` and `/admin`. This is for navigation
  only; the backend enforces access.
- `getApiErrorMessage` (`src/lib/api-error.ts`) turns errors into user messages.

## Known limitations

- **Cancelling an event does not change its bookings.** They stay `CONFIRMED`,
  and the UI shows "Event cancelled by organizer" from the event's status.
- **Cancelled events are not blocked in the API.** Updating one, adding seats to
  it, or cancelling it again is not rejected by the backend. The UI hides those
  actions for cancelled events.
- **CORS is limited to local development.** The API accepts cross-origin
  requests only from `localhost` and `127.0.0.1` on ports 3000 and 5173. In
  production the app is meant to be served from one origin: through the Vite
  proxy in development, through nginx in Docker and through the shared Vercel
  domain. Hosting the frontend on a different domain would mean adding that
  origin in `backend/src/app.ts`.
- **No rate limiting or security headers** (such as Helmet) on the API yet.
- **Sample events are not seeded.** An admin creates them in the app.

## Git workflow and commit conventions

- Commit messages follow `type(scope): imperative summary`, with the types
  `test`, `feat`, `fix`, `refactor`, `chore`, `docs` and `style`. For example:
  `test(bookings): reject booking on a cancelled event`.
- Each RED, GREEN and REFACTOR step is its own commit, so `git log --oneline`
  tells the story of the build.
- Every commit where an AI tool helped ends with a `Co-authored-by` trailer
  naming the tool, as the assessment requires. For example:

  ```
  feat(auth): implement register endpoint

  Used an AI assistant for the initial service skeleton, then added the
  validation by hand.

  Co-authored-by: Claude <noreply@anthropic.com>
  ```

  ChatGPT-assisted commits use `Co-authored-by: ChatGPT <noreply@openai.com>`.
- Secrets (`.env`, `.env.test`) are git-ignored. Only `.env.example` files are
  committed.

## My AI Usage

I used AI tools heavily while building this project, but never blindly. I stayed
in full control of the work and I own the code: I decide what to build, I read
what the tools produce, and I make the final call on every change.

### Tools I used

| Tool | What I used it for |
|---|---|
| **ChatGPT** | Prompt writing, planning and brainstorming; the initial project setup; most of the first tests and the first service and controller layers; some basic code; guidance and debugging. |
| **Claude** | Quick, end-to-end implementation of features; generating much of the API code from strict requirements; later, tests and code for services, controllers and other layers. |
| **Gemini** | Very quick debugging and clearing up doubts. |

### How I used them

**ChatGPT** was my main tool at the start of the project.

- I used it a lot to write and sharpen prompts, to plan the work, and to
  brainstorm approaches and structure.
- It helped me with the whole initial setup of the project.
- I used it to write most of the first tests and the first versions of the
  service and controller layers.
- I also used it for some basic code implementations, and for guidance and
  debugging when I got stuck.

**Claude** took over as the project grew.

- Later on I moved to Claude for generating tests and code for the services,
  controllers and similar layers.
- I used it for quick, end-to-end implementations of features.
- I used it to generate a lot of the API code, but only after I had given it
  strict and clear requirements. The quality of what came back depended on how
  precisely I had described what I wanted.

**Gemini** was my quick-help tool. I turned to it for fast debugging and to
clear up small doubts, not to build features.

In practice my loop was: define the requirement clearly, let the tool draft the
code or the tests, read and check the result, and only then commit and push.
Commits where an AI helped carry a `Co-authored-by` trailer (see
[Git workflow](#git-workflow-and-commit-conventions)), and the chat history of
my AI sessions is kept, unedited, in the [`prompts/`](prompts/) folder.

### My reflection on how AI affected my workflow

Writing code with tools like these is fast and very helpful, but only when you
give them strict requirements instead of leaving them to guess, and only when
you check the code every time before pushing. Otherwise they can push you into a
rabbit hole of debugging, because a small misunderstanding by the tool can
change the whole direction of development in the longer run.

So I use AI as a tool to speed up writing code and to suggest different
approaches to an implementation. The final decision always has to be ours.
