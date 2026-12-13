import { useState } from "react";
import { Ticket } from "lucide-react";
import { Link } from "react-router-dom";

import EmptyState from "../components/ui/empty-state";
import CardSkeletonGrid from "../components/ui/card-skeleton-grid";
import BookingCard from "../components/bookings/booking-card";
import CancelBookingDialog from "../components/bookings/cancel-booking-dialog";
import { useMyBookings } from "../hooks/use-my-bookings";
import { staggerDelay } from "../lib/motion";
import type { BookingWithEvent } from "../services/booking.service";

function BookingsContent() {
  const { bookings, isLoading, error, retry, refresh } = useMyBookings();
  const [cancelTarget, setCancelTarget] = useState<BookingWithEvent | null>(
    null,
  );

  if (isLoading) {
    return <CardSkeletonGrid label="Loading your bookings..." />;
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
      <EmptyState icon={Ticket} message="You have no bookings yet.">
        <Link
          to="/"
          className="press mt-5 inline-block rounded-lg bg-accent px-5 py-3 text-sm font-semibold text-accent-foreground hover:bg-accent-hover"
        >
          Explore events
        </Link>
      </EmptyState>
    );
  }

  return (
    <>
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {bookings.map((booking, index) => (
          <li
            key={booking.id}
            className="anim-fade-up"
            style={{ animationDelay: `${staggerDelay(index)}ms` }}
          >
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
