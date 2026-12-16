import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

const MODULES = [
  {
    name: "Tree Registry & GIS Map",
    desc: "Spatial PostgreSQL/PostGIS registry storing official KSRSAC/BBMP census snapshots separately from simulated demo seeds.",
    href: "/explore",
  },
  {
    name: "Citizen Observation & Case Tracking",
    desc: "Geolocated reporting with instant CG-XXXXXX reference codes and transparent status transitions.",
    href: "/report",
  },
  {
    name: "Field Inspection & Risk Assessment",
    desc: "Structured arboricultural inspections generating explainable risk scores aligned with Bengaluru Urban Forest Manual criteria.",
    href: "/app/inspections",
  },
  {
    name: "Maintenance & Verification",
    desc: "Traceable work orders requiring completion notes and supervisor verification before closing cases.",
    href: "/app/work-orders",
  },
];

export default function PlatformPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#f6f5f0] text-[#141c18]">
      <Navbar />
      <main className="flex-1 mx-auto max-w-6xl px-4 pt-28 pb-16 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#2e6f40]">
          Platform Architecture
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
          One traceable workflow from observation to verified care.
        </h1>
        <p className="mt-4 max-w-2xl text-base text-[#52615a]">
          Discover → Observe → Report → Inspect → Assess → Prioritise → Intervene → Verify → Monitor.
        </p>

        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {MODULES.map((m) => (
            <Link
              key={m.name}
              href={m.href}
              className="rounded-2xl border border-[#e2e0d8] bg-white p-7 shadow-xs transition-colors hover:border-[#2e6f40]"
            >
              <h2 className="text-xl font-semibold">{m.name}</h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#52615a]">{m.desc}</p>
            </Link>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
