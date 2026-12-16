import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export default function DataAndMethodologyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#f6f5f0] text-[#141c18]">
      <Navbar />
      <main className="flex-1 mx-auto max-w-5xl px-4 pt-28 pb-16 sm:px-6">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Data Provenance & Methodology
        </h1>
        <p className="mt-3 text-base text-[#52615a]">
          CanopyGuard enforces strict separation between official datasets, field observations,
          citizen submissions, and simulated demonstration data.
        </p>

        <div className="mt-10 space-y-6">
          <section className="rounded-2xl border border-[#e2e0d8] bg-white p-6">
            <h2 className="text-lg font-semibold">Provenance Labels</h2>
            <ul className="mt-3 space-y-2 text-sm text-[#52615a]">
              <li><strong>Official source:</strong> Attributable government census releases ingested with SHA-256 archive hashes.</li>
              <li><strong>Field observed:</strong> On-site arboricultural inspection measurements.</li>
              <li><strong>Citizen submitted:</strong> Geolocated public observations awaiting officer triage.</li>
              <li><strong>Simulated demo:</strong> Clearly isolated seed records used only for platform demonstration.</li>
            </ul>
          </section>

          <section className="rounded-2xl border border-[#e2e0d8] bg-white p-6">
            <h2 className="text-lg font-semibold">Risk Assessment Guardrail</h2>
            <p className="mt-2 text-sm text-[#52615a]">
              CanopyGuard never claims a tree is structurally unsafe based on satellite NDVI, thermal
              imagery, or automated photo classification. Risk tiers are computed exclusively from
              on-site inspection parameters (trunk condition, root-zone stability, lean angle, canopy
              dieback, pest signs, and target occupancy).
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
