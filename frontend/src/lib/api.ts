
import axios, { isAxiosError } from "axios";

import { tokenStorage } from "./token-storage";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = tokenStorage.get();

  if (token) {
    config.headers.set("Authorization", `Bearer ${token}`);
  }

  return config;
});

api.interceptors.response.use(undefined, (error: unknown) => {
  if (isAxiosError(error) && error.response?.status === 401) {
    const token = tokenStorage.get();

    // A failed login, or a late reply for an older token, says nothing
    // about the current session.
    if (
      token &&
      error.config?.url !== "/auth/login" &&
      error.config?.headers.Authorization === `Bearer ${token}`
    ) {
      tokenStorage.expire();
    }
  }

  return Promise.reject(error);
});

export default api;
