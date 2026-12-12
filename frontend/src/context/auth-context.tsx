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

  useEffect(() => tokenStorage.onExpire(() => setUser(null)), []);

  useEffect(() => {
    const token = tokenStorage.get();

    if (token === null) {
      return;
    }

    let isStale = false;
    // A login or logout while we were waiting makes this result outdated.
    const isOutdated = () => isStale || tokenStorage.get() !== token;

    getCurrentUser()
      .then((restoredUser) => {
        if (!isOutdated()) {
          setUser(restoredUser);
        }
      })
      // A rejected token is discarded by the API interceptor. Other failures,
      // such as being offline, keep it so a later reload can try again.
      .catch(() => {})
      .finally(() => {
        if (!isStale) {
          setIsLoading(false);
        }
      });

    return () => {
      isStale = true;
    };
  }, []);

  async function login(credentials: AuthCredentials) {
    const result = await loginUser(credentials);

    tokenStorage.set(result.token);
    setUser(result.user);
    setIsLoading(false);
  }

  async function register(credentials: AuthCredentials) {
    await registerUser(credentials);
  }

  function logout() {
    tokenStorage.clear();
    setUser(null);
    setIsLoading(false);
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
