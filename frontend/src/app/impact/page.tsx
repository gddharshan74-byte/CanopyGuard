import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export default function ImpactPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#f6f5f0] text-[#141c18]">
      <Navbar />
      <main className="flex-1 mx-auto max-w-5xl px-4 pt-28 pb-16 sm:px-6">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Pilot Status & Verified Outcomes
        </h1>
        <p className="mt-3 max-w-2xl text-base text-[#52615a]">
          CanopyGuard publishes only verified pilot metrics retrieved from the live operational
          database. No fabricated survival percentages or vanity carbon claims are displayed.
        </p>

        <div className="mt-10 rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-950">
          <strong>Current Environment Status:</strong> Running on simulated demonstration seed data
          pending upload of the official Bengaluru Tree Census dataset release.
        </div>

        <div className="mt-8 flex gap-4">
          <Link
            href="/app/analytics"
            className="rounded-lg bg-[#2e6f40] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#245932]"
          >
            View Live Operational Analytics
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
