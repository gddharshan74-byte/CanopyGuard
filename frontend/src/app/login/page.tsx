"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("coordinator@canopyguard.local");
  const [password, setPassword] = useState("CanopyDemo!2026");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function doLogin(loginEmail: string, loginPass: string) {
    setLoading(true);
    setError(null);
    try {
      const form = new URLSearchParams();
      form.append("username", loginEmail);
      form.append("password", loginPass);
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: form.toString(),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || "Login failed");
      }
      const data = await res.json();
      localStorage.setItem("cg_token", data.access_token);
      localStorage.setItem("cg_user_name", data.full_name);
      localStorage.setItem("cg_user_role", data.role);
      window.dispatchEvent(new Event("cg-auth-change"));
      router.push("/app/overview");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (mode === "login") {
      await doLogin(email, password);
    } else {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`${API_BASE}/auth/register`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, full_name: fullName, password }),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.detail || "Registration failed");
        }
        await doLogin(email, password);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Registration failed");
        setLoading(false);
      }
    }
  }

  return (
    <div className="min-h-screen bg-[#f6f5f0] text-[#141c18]">
      <Navbar />
      <main className="mx-auto max-w-md px-4 pt-28 pb-16">
        <div className="rounded-2xl border border-[#e2e0d8] bg-white p-7 shadow-xs">
          <h1 className="text-2xl font-semibold tracking-tight">
            {mode === "login" ? "Sign in to CanopyGuard" : "Create Citizen Account"}
          </h1>
          <p className="mt-1 text-sm text-[#52615a]">
            Access operational case triage, field inspections, and GreenPulse.
          </p>

          <div className="mt-5 grid grid-cols-2 rounded-lg bg-[#f6f5f0] p-1 text-sm font-medium">
            <button
              type="button"
              onClick={() => setMode("login")}
              className={`rounded-md py-1.5 ${mode === "login" ? "bg-white shadow-xs" : "text-[#52615a]"}`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setMode("register")}
              className={`rounded-md py-1.5 ${mode === "register" ? "bg-white shadow-xs" : "text-[#52615a]"}`}
            >
              Register Citizen
            </button>
          </div>

          {error && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === "register" && (
              <div>
                <label className="block text-sm font-medium">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#d5d2c8] px-3 py-2 text-sm"
                />
              </div>
            )}
            <div>
              <label className="block text-sm font-medium">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#d5d2c8] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#d5d2c8] px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-[#2e6f40] py-2.5 text-sm font-semibold text-white hover:bg-[#245932] disabled:opacity-50"
            >
              {loading ? "Authenticating..." : mode === "login" ? "Sign In" : "Create Account"}
            </button>
          </form>

          {mode === "login" && (
            <div className="mt-6 border-t border-[#e2e0d8] pt-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#52615a]">
                Quick Demo Accounts (Seeded)
              </p>
              <div className="mt-2.5 grid grid-cols-3 gap-2">
                {[
                  { label: "Coordinator", mail: "coordinator@canopyguard.local" },
                  { label: "Inspector", mail: "inspector@canopyguard.local" },
                  { label: "Admin", mail: "admin@canopyguard.local" },
                ].map((d) => (
                  <button
                    key={d.label}
                    type="button"
                    onClick={() => doLogin(d.mail, "CanopyDemo!2026")}
                    className="rounded-lg border border-[#d5d2c8] px-2 py-2 text-xs font-medium hover:bg-[#f0efe8]"
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
