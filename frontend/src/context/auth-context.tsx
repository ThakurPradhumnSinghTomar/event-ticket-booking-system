import { useEffect, useState, type ReactNode } from "react";

import { AuthContext, type AuthenticatedUser } from "./auth-context-value";
import {
  getCurrentUser,
  loginUser,
  registerUser,
  type AuthCredentials,
} from "../services/auth.service";

const TOKEN_KEY = "token";

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [isLoading, setIsLoading] = useState(
    () => localStorage.getItem(TOKEN_KEY) !== null,
  );

  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);

    if (!token) {
      return;
    }

    getCurrentUser(token)
      .then(setUser)
      .catch(() => localStorage.removeItem(TOKEN_KEY))
      .finally(() => setIsLoading(false));
  }, []);

  async function login(credentials: AuthCredentials) {
    const result = await loginUser(credentials);

    localStorage.setItem(TOKEN_KEY, result.token);
    setUser(result.user);
  }

  async function register(credentials: AuthCredentials) {
    await registerUser(credentials);
  }

  function logout() {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: user !== null,
        isLoading,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
