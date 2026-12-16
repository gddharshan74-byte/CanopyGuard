import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export default function GreenPulsePublicPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#f6f5f0] text-[#141c18]">
      <Navbar />
      <main className="flex-1 mx-auto max-w-5xl px-4 pt-28 pb-16 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#2e6f40]">
          GreenPulse Methodology
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
          Locality Ecological Adequacy & Greening Intelligence
        </h1>
        <p className="mt-4 max-w-3xl text-base leading-relaxed text-[#52615a]">
          GreenPulse evaluates Bengaluru wards and corridors using transparent indicator scorecards—not
          opaque composite scores. Every indicator reports its source, date, spatial resolution, and
          explicit missing-data warnings.
        </p>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-[#e2e0d8] bg-white p-6">
            <h2 className="text-lg font-semibold">1. Protection Before Planting</h2>
            <p className="mt-2 text-sm text-[#52615a]">
              Mature trees deliver cooling and biodiversity far faster than newly planted saplings.
              GreenPulse prioritises root-zone de-paving and maintenance alongside new planting.
            </p>
          </div>
          <div className="rounded-2xl border border-[#e2e0d8] bg-white p-6">
            <h2 className="text-lg font-semibold">2. Configurable Planning Estimates</h2>
            <p className="mt-2 text-sm text-[#52615a]">
              When testing candidate corridors, assumptions (eligible hectares and target density) are
              exposed interactively so planners never confuse estimates with official quotas.
            </p>
          </div>
        </div>

        <div className="mt-10">
          <Link
            href="/app/greenpulse"
            className="inline-flex rounded-lg bg-[#2e6f40] px-5 py-3 text-sm font-semibold text-white hover:bg-[#245932]"
          >
            Open GreenPulse Workspace
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
