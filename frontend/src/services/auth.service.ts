
import api from "../lib/api";

export interface AuthUser {
  id: string;
  email: string;
  role: "USER" | "ADMIN";
  createdAt: string;
}

export interface CurrentUser {
  id: string;
  role: "USER" | "ADMIN";
}

export interface AuthCredentials {
  email: string;
  password: string;
}

interface RegisterResponse {
  user: AuthUser;
}

export interface LoginResponse {
  token: string;
  user: AuthUser;
}

interface CurrentUserResponse {
  user: CurrentUser;
}

export async function registerUser(
  credentials: AuthCredentials,
): Promise<AuthUser> {
  const response = await api.post<RegisterResponse>(
    "/auth/register",
    credentials,
  );

  return response.data.user;
}

export async function loginUser(
  credentials: AuthCredentials,
): Promise<LoginResponse> {
  const response = await api.post<LoginResponse>(
    "/auth/login",
    credentials,
  );

  return response.data;
}

export async function getCurrentUser(
  token: string,
): Promise<CurrentUser> {
  const response = await api.get<CurrentUserResponse>("/auth/me", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return response.data.user;
}
