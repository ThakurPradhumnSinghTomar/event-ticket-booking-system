import { NavLink, Outlet } from "react-router-dom";
import { Moon, Sun, Ticket } from "lucide-react";
import { useTheme } from "../context/use-theme";
import { useAuth } from "../context/use-auth";

export default function AppLayout() {
  const { theme, toggleTheme } = useTheme();
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  // Navigation only; the backend enforces who may manage events.
  const isAdmin = user?.role === "ADMIN";

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `press rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? "bg-surface-hover text-foreground"
        : "text-foreground-secondary hover:bg-surface-hover hover:text-foreground"
    }`;

  const authClass =
    "press rounded-lg px-3 py-2 text-sm font-medium text-foreground-secondary transition-colors hover:bg-surface-hover hover:text-foreground";

  return (
    <div className="min-h-screen bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[70] focus:rounded-lg focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-accent-foreground"
      >
        Skip to main content
      </a>
      <header className="sticky top-0 z-50 border-b border-border-subtle bg-background/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
          <NavLink to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-accent-foreground">
              <Ticket size={19} strokeWidth={2.2} />
            </span>

            <span className="text-base font-semibold tracking-[0.18em]">
              AFTERGLOW
            </span>
          </NavLink>

          <nav
            aria-label="Main navigation"
            className="hidden items-center gap-1 sm:flex"
          >
            <NavLink to="/" end className={navLinkClass}>
              Explore
            </NavLink>

            <NavLink to="/my-bookings" className={navLinkClass}>
              My Bookings
            </NavLink>

            {isAdmin && (
              <NavLink to="/admin" className={navLinkClass}>
                Admin
              </NavLink>
            )}
          </nav>

          <div className="flex items-center gap-3">
            {!isLoading &&
              (isAuthenticated ? (
                <button type="button" onClick={logout} className={authClass}>
                  Log out
                </button>
              ) : (
                <NavLink to="/login" className={authClass}>
                  Sign in
                </NavLink>
              ))}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-border text-foreground-secondary transition-colors hover:bg-surface-hover hover:text-foreground"
            >
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </div>

        <nav
          aria-label="Mobile navigation"
          className="flex gap-2 border-t border-border-subtle px-5 py-2 sm:hidden"
        >
          <NavLink to="/" end className={navLinkClass}>
            Explore
          </NavLink>

          <NavLink to="/my-bookings" className={navLinkClass}>
            My Bookings
          </NavLink>

          {isAdmin && (
            <NavLink to="/admin" className={navLinkClass}>
              Admin
            </NavLink>
          )}
        </nav>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto min-h-[calc(100vh-4rem)] max-w-7xl px-5 py-8 focus:outline-none sm:px-8"
      >
        <Outlet />
      </main>
    </div>
  );
}
