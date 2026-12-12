import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Ticket } from "lucide-react";
import { useAuth } from "../context/use-auth";
import { getApiErrorMessage } from "../lib/api-error";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;

    try {
      await login({ email, password });
      navigate("/");
    } catch (error) {
      setError(
        getApiErrorMessage(error, "Unable to sign in. Please try again."),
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
              Welcome Back
            </h1>
            <p className="mt-2 text-sm text-foreground-secondary">
              Sign in to continue discovering experiences.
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
              <label
                htmlFor="password"
                className="mb-2 block text-sm font-medium"
              >
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                required
                className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm outline-none transition focus:border-accent"
              />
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
              {isSubmitting ? "Signing In..." : "Sign In"}
            </button>
          </form>

          <p className="mt-7 text-center text-sm text-foreground-secondary">
            New to Afterglow?{" "}
            <Link
              to="/register"
              className="font-semibold text-accent hover:text-accent-hover"
            >
              Create an Account
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}
