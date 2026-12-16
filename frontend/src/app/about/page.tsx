import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#f6f5f0] text-[#141c18]">
      <Navbar />
      <main className="flex-1 mx-auto max-w-4xl px-4 pt-28 pb-16 sm:px-6">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">About CanopyGuard</h1>
        <p className="mt-4 text-base leading-relaxed text-[#52615a]">
          CanopyGuard is an urban tree intelligence and environmental action platform designed for
          Bengaluru, initiated for CODE4CLIMATE 2026 with a modular architecture suited for
          responsible municipal piloting.
        </p>

        <div className="mt-10 rounded-2xl border border-[#e2e0d8] bg-white p-7 space-y-4 text-sm text-[#52615a]">
          <h2 className="text-lg font-semibold text-[#141c18]">Governance & Authority Boundaries</h2>
          <p>
            CanopyGuard complements existing Bengaluru urban forestry and grievance initiatives. It
            is not an official BBMP, GBA, KSRSAC, or Sahaaya portal, and any future government
            integration will only be activated via documented adapters with formal authorisation.
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
