# Event Ticket Booking System

A full-stack event ticket booking application built
as a Test-Driven Development (TDD) assessment.

## Tech Stack

- Node.js
- TypeScript
- Express
- PostgreSQL
- Prisma
- React
- Tailwind CSS

## Project Structure

- backend/ - REST API
- frontend/ - React application
- prompts/ - AI conversation history

## Getting Started

### Frontend

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

Run the backend on port 3000 alongside it. The Vite dev server forwards `/api`
requests there.

Checks: `npm run test:run`, `npm run build`, `npm run lint`.

### Explore Events (frontend)

- The home page lists upcoming events and requires a login, as the API does.
- Name, venue, category, date range and price range filters use
  `GET /api/events/search`, debounced by 300 ms.
- Dates cover whole days in the viewer's time zone. Prices are shown in rupees.

### Authentication (frontend)

- The JWT is the only auth data kept in `localStorage` (`src/lib/token-storage.ts`).
- The shared Axios client (`src/lib/api.ts`) adds the `Authorization` header and
  ends the session when the backend rejects the token.
- `ProtectedRoute` guards `/my-bookings` and `/admin`. This is for navigation
  only; the backend enforces access.
- `getApiErrorMessage` (`src/lib/api-error.ts`) turns errors into user messages.