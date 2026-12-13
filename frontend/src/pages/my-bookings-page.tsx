import { useState } from "react";
import { Link } from "react-router-dom";

import BookingCard from "../components/bookings/booking-card";
import CancelBookingDialog from "../components/bookings/cancel-booking-dialog";
import { useMyBookings } from "../hooks/use-my-bookings";
import type { BookingWithEvent } from "../services/booking.service";

const messageClass = "py-16 text-center text-foreground-secondary";

function BookingsContent() {
  const { bookings, isLoading, error, retry, refresh } = useMyBookings();
  const [cancelTarget, setCancelTarget] = useState<BookingWithEvent | null>(
    null,
  );

  if (isLoading) {
    return (
      <p role="status" className={messageClass}>
        Loading your bookings...
      </p>
    );
  }

  if (error) {
    return (
      <div className="py-16 text-center">
        <p role="alert" className="text-danger">
          {error}
        </p>
        <button
          type="button"
          onClick={retry}
          className="mt-4 rounded-lg border border-border px-4 py-2 text-sm font-semibold hover:bg-surface-hover"
        >
          Try again
        </button>
      </div>
    );
  }

  if (bookings.length === 0) {
    return (
      <div className="py-16 text-center">
        <p className="text-foreground-secondary">You have no bookings yet.</p>
        <Link
          to="/"
          className="mt-5 inline-block rounded-lg bg-accent px-5 py-3 text-sm font-semibold text-accent-foreground hover:bg-accent-hover"
        >
          Explore events
        </Link>
      </div>
    );
  }

  return (
    <>
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {bookings.map((booking) => (
          <li key={booking.id}>
            <BookingCard booking={booking} onCancel={setCancelTarget} />
          </li>
        ))}
      </ul>
      {cancelTarget && (
        <CancelBookingDialog
          booking={cancelTarget}
          onClose={() => setCancelTarget(null)}
          onRefresh={refresh}
        />
      )}
    </>
  );
}

export default function MyBookingsPage() {
  return (
    <section>
      <h1 className="mb-6 text-3xl font-semibold">My Bookings</h1>
      <BookingsContent />
    </section>
  );
}
