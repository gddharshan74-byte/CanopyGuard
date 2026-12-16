"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export default function TrackLookupPage() {
  const router = useRouter();
  const [ref, setRef] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (ref.trim()) {
      router.push(`/track/${encodeURIComponent(ref.trim().toUpperCase())}`);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#f6f5f0] text-[#141c18]">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-xl px-4 pt-28 pb-16">
        <h1 className="text-3xl font-semibold tracking-tight">Track a Citizen Report</h1>
        <p className="mt-2 text-sm text-[#52615a]">
          Enter your CanopyGuard case reference (e.g., <span className="font-mono">CG-A1B2C3</span>)
          to view triage, field inspection, and maintenance verification status.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 flex gap-3">
          <input
            type="text"
            required
            value={ref}
            onChange={(e) => setRef(e.target.value)}
            placeholder="CG-XXXXXX"
            className="flex-1 rounded-lg border border-[#d5d2c8] bg-white px-4 py-3 font-mono text-sm uppercase"
          />
          <button
            type="submit"
            className="rounded-lg bg-[#2e6f40] px-5 py-3 text-sm font-semibold text-white hover:bg-[#245932]"
          >
            Track Status
          </button>
        </form>
      </main>
      <Footer />
    </div>
  );
}
