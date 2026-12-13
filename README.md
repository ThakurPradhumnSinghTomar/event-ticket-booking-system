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

### Bookings (frontend)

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

### Admin (frontend)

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

### UX polish (frontend)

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

### Authentication (frontend)

- The JWT is the only auth data kept in `localStorage` (`src/lib/token-storage.ts`).
- The shared Axios client (`src/lib/api.ts`) adds the `Authorization` header and
  ends the session when the backend rejects the token.
- `ProtectedRoute` guards `/my-bookings` and `/admin`. This is for navigation
  only; the backend enforces access.
- `getApiErrorMessage` (`src/lib/api-error.ts`) turns errors into user messages.