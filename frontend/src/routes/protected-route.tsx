import { Navigate, Outlet } from "react-router-dom";

import { useAuth } from "../context/use-auth";
import type { AuthenticatedUser } from "../context/auth-context-value";
import AccessDeniedPage from "../pages/access-denied-page";

interface ProtectedRouteProps {
  requiredRole?: AuthenticatedUser["role"];
}

/**
 * Guards its child routes for navigation purposes only.
 * The backend remains the authority on what a user may do.
 */
export default function ProtectedRoute({ requiredRole }: ProtectedRouteProps) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <p role="status" className="py-16 text-center text-foreground-secondary">
        Checking your session...
      </p>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (requiredRole && user.role !== requiredRole) {
    return <AccessDeniedPage />;
  }

  return <Outlet />;
}
