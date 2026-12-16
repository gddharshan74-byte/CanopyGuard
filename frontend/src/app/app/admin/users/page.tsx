"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { apiFetch } from "@/lib/api";

interface UserItem {
  id: string;
  email: string;
  full_name: string;
  role: string;
  is_active: boolean;
  ward_scope?: string;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<UserItem[]>("/users")
      .then(setUsers)
      .catch((err) => setError(err instanceof Error ? err.message : "Admin access required"));
  }, []);

  return (
    <AppShell title="Users & Role Management" subtitle="Role-based access control directory">
      {error && (
        <div className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {error}. <Link href="/login" className="font-semibold underline">Sign in as Admin</Link>
        </div>
      )}
      <div className="overflow-x-auto rounded-2xl border border-[#e2e0d8] bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#e2e0d8] bg-[#f6f5f0] text-xs uppercase text-[#52615a]">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Ward Scope</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e2e0d8]">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-3 font-medium">{u.full_name}</td>
                <td className="px-4 py-3 font-mono text-xs">{u.email}</td>
                <td className="px-4 py-3 uppercase text-xs font-semibold text-[#2e6f40]">{u.role}</td>
                <td className="px-4 py-3 text-xs text-[#52615a]">{u.ward_scope || "All Bengaluru"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}
