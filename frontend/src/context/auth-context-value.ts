
import { createContext } from "react";
import type {
  AuthCredentials,
  AuthUser,
  CurrentUser,
} from "../services/auth.service";

export type AuthenticatedUser = CurrentUser &
  Partial<Pick<AuthUser, "email" | "createdAt">>;

export interface AuthContextValue {
  user: AuthenticatedUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (credentials: AuthCredentials) => Promise<void>;
  register: (credentials: AuthCredentials) => Promise<void>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | undefined>(
  undefined,
);
