import { useEffect, useState, type ReactNode } from "react";

import { AuthContext, type AuthenticatedUser } from "./auth-context-value";
import {
  getCurrentUser,
  loginUser,
  registerUser,
  type AuthCredentials,
} from "../services/auth.service";
import { tokenStorage } from "../lib/token-storage";

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [isLoading, setIsLoading] = useState(
    () => tokenStorage.get() !== null,
  );

  useEffect(() => {
    if (tokenStorage.get() === null) {
      return;
    }

    getCurrentUser()
      .then(setUser)
      .catch(() => tokenStorage.clear())
      .finally(() => setIsLoading(false));
  }, []);

  async function login(credentials: AuthCredentials) {
    const result = await loginUser(credentials);

    tokenStorage.set(result.token);
    setUser(result.user);
  }

  async function register(credentials: AuthCredentials) {
    await registerUser(credentials);
  }

  function logout() {
    tokenStorage.clear();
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
