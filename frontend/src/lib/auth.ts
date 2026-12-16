"use client";

import { useSyncExternalStore } from "react";

export type UserRole =
  | "citizen"
  | "volunteer"
  | "inspector"
  | "coordinator"
  | "maintenance"
  | "researcher"
  | "admin";

export interface AuthSession {
  token: string | null;
  userName: string | null;
  userRole: UserRole | null;
}

const EMPTY_SESSION: AuthSession = {
  token: null,
  userName: null,
  userRole: null,
};

let cachedSnapshot: AuthSession = EMPTY_SESSION;

function readSession(): AuthSession {
  if (typeof window === "undefined") return EMPTY_SESSION;
  const token = localStorage.getItem("cg_token");
  const userName = localStorage.getItem("cg_user_name");
  const rawRole = localStorage.getItem("cg_user_role");
  const userRole = rawRole ? (rawRole.toLowerCase() as UserRole) : null;

  if (
    cachedSnapshot.token === token &&
    cachedSnapshot.userName === userName &&
    cachedSnapshot.userRole === userRole
  ) {
    return cachedSnapshot;
  }
  cachedSnapshot = { token, userName, userRole };
  return cachedSnapshot;
}

function subscribe(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener("storage", handler);
  window.addEventListener("cg-auth-change", handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener("cg-auth-change", handler);
  };
}

export function clearAuthSession(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem("cg_token");
  localStorage.removeItem("cg_user_name");
  localStorage.removeItem("cg_user_role");
  window.dispatchEvent(new Event("cg-auth-change"));
}

export function useAuthSession(): AuthSession {
  return useSyncExternalStore(subscribe, readSession, () => EMPTY_SESSION);
}
