import { Link } from "react-router-dom";

export default function AccessDeniedPage() {
  return (
    <section className="py-16 text-center">
      <h1 className="text-3xl font-semibold">Access Denied</h1>
      <p className="mt-3 text-foreground-secondary">
        You don't have permission to view this page.
      </p>
      <Link
        to="/"
        className="mt-6 inline-block font-semibold text-accent hover:text-accent-hover"
      >
        Back to Explore
      </Link>
    </section>
  );
}
