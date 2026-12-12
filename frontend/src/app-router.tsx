
import { Navigate, Route, Routes } from "react-router-dom";

import AppLayout from "./layouts/app-layout";
import ExplorePage from "./pages/explore-page";
import MyBookingsPage from "./pages/my-bookings-page";
import LoginPage from "./pages/login-page";
import RegisterPage from "./pages/register-page";
import AdminPage from "./pages/admin-page";
import ProtectedRoute from "./routes/protected-route";

function NotFoundPage() {
  return (
    <section className="py-16 text-center">
      <h1 className="text-3xl font-semibold">Page Not Found</h1>
      <p className="mt-3 text-foreground-secondary">
        The page you're looking for doesn't exist.
      </p>
    </section>
  );
}

export default function AppRouter() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<ExplorePage />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/my-bookings" element={<MyBookingsPage />} />
        </Route>

        <Route element={<ProtectedRoute requiredRole="ADMIN" />}>
          <Route path="/admin" element={<AdminPage />} />
        </Route>
      </Route>

      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route path="/not-found" element={<NotFoundPage />} />
      <Route path="*" element={<Navigate to="/not-found" replace />} />
    </Routes>
  );
}
