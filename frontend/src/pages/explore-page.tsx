import { Link } from "react-router-dom";

import EventExplorer from "../components/events/event-explorer";
import { useAuth } from "../context/use-auth";

function ExploreContent() {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return (
      <p role="status" className="py-16 text-center text-foreground-secondary">
        Checking your session...
      </p>
    );
  }

  // The events API requires a login.
  if (!isAuthenticated) {
    return (
      <div className="py-16 text-center">
        <p className="text-foreground-secondary">
          Sign in to see upcoming events.
        </p>
        <Link
          to="/login"
          className="mt-5 inline-block rounded-lg bg-accent px-5 py-3 text-sm font-semibold text-accent-foreground hover:bg-accent-hover"
        >
          Sign in to explore
        </Link>
      </div>
    );
  }

  return <EventExplorer isAdmin={user?.role === "ADMIN"} />;
}

export default function ExplorePage() {
  return (
    <section>
      <h1 className="mb-6 text-3xl font-semibold">Explore Events</h1>
      <ExploreContent />
    </section>
  );
}
