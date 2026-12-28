import { api } from "./api";

export type AuthUser = { id: string; name: string; email: string };

export const signup = (name: string, email: string, password: string) =>
  api<{ user: AuthUser }>("/auth/signup", "POST", { name, email, password });

export const login = (email: string, password: string) =>
  api<{ user: AuthUser }>("/auth/login", "POST", { email, password });

export const logout = () => api<{ ok: boolean }>("/auth/logout", "POST");

export const fetchMe = async (): Promise<AuthUser | null> =>
  (await api<{ user: AuthUser | null }>("/auth/me")).user;
