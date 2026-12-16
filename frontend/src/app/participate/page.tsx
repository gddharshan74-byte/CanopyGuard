import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export default function ParticipatePage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#f6f5f0] text-[#141c18]">
      <Navbar />
      <main className="flex-1 mx-auto max-w-5xl px-4 pt-28 pb-16 sm:px-6">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Participate in Bengaluru’s Canopy Care
        </h1>
        <p className="mt-3 max-w-2xl text-base text-[#52615a]">
          Residents, neighbourhood associations, and campus volunteers can report tree hazards,
          document root-zone paving, and track verified follow-up actions.
        </p>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-[#e2e0d8] bg-white p-7">
            <h2 className="text-xl font-semibold">Report an Observation</h2>
            <p className="mt-2 text-sm text-[#52615a]">
              Submit coordinates, issue category, and field notes to receive an instant tracking code.
            </p>
            <Link
              href="/report"
              className="mt-5 inline-flex rounded-lg bg-[#2e6f40] px-4 py-2 text-sm font-semibold text-white"
            >
              Report an issue
            </Link>
          </div>
          <div className="rounded-2xl border border-[#e2e0d8] bg-white p-7">
            <h2 className="text-xl font-semibold">Track Existing Cases</h2>
            <p className="mt-2 text-sm text-[#52615a]">
              Check whether an observation has been triaged, inspected by an arborist, or resolved.
            </p>
            <Link
              href="/track"
              className="mt-5 inline-flex rounded-lg border border-[#d5d2c8] px-4 py-2 text-sm font-semibold"
            >
              Track a report
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
