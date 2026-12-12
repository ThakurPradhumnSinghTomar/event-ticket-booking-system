
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Ticket } from "lucide-react";
import { useAuth } from "../context/use-auth";
import { getApiErrorMessage } from "../lib/api-error";

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);

    try {
      await register({
        email: String(formData.get("email")),
        password: String(formData.get("password")),
      });

      navigate("/login");
    } catch (err) {
      setError(
        getApiErrorMessage(err, "Registration failed. Please try again."),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5 py-12 text-foreground">
      <div className="w-full max-w-md">
        <Link to="/" className="mb-10 flex items-center justify-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-accent-foreground">
            <Ticket size={21} />
          </span>
          <span className="text-lg font-semibold tracking-[0.18em]">
            AFTERGLOW
          </span>
        </Link>

        <section className="rounded-2xl border border-border bg-surface p-7 shadow-xl sm:p-9">
          <div className="mb-8">
            <h1 className="text-3xl font-semibold tracking-tight">
              Create Your Account
            </h1>
            <p className="mt-2 text-sm text-foreground-secondary">
              Join Afterglow and discover your next experience.
            </p>
          </div>

          <form className="space-y-5" onSubmit={handleSubmit}>
            <div>
              <label htmlFor="email" className="mb-2 block text-sm font-medium">
                Email Address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                required
                className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm outline-none transition focus:border-accent"
              />
            </div>

            <div>
              <label htmlFor="password" className="mb-2 block text-sm font-medium">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                placeholder="Create a password"
                required
                minLength={8}
                className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm outline-none transition focus:border-accent"
              />
              <p className="mt-2 text-xs text-foreground-muted">
                Use at least 8 characters.
              </p>
            </div>

            {error && (
              <p role="alert" className="text-sm text-danger">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-lg bg-accent px-4 py-3 text-sm font-semibold text-accent-foreground transition hover:bg-accent-hover disabled:opacity-60"
            >
              {isSubmitting ? "Creating Account..." : "Create Account"}
            </button>
          </form>

          <p className="mt-7 text-center text-sm text-foreground-secondary">
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-semibold text-accent hover:text-accent-hover"
            >
              Sign In
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}
