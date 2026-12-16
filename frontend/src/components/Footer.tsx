import Link from "next/link";
import { CanopyLogoMark } from "@/components/Navbar";

export function Footer() {
  return (
    <footer className="relative z-20 border-t border-[#10291a]/12 bg-[#10291a] text-[#e7ebe8]">
      <div className="mx-auto max-w-[1440px] px-[18px] py-14 min-[821px]:px-[34px]">
        <div className="grid gap-10 md:grid-cols-4">
          <div>
            <div className="flex items-center gap-[9px] text-[20px] font-semibold tracking-[-0.02em] text-white">
              <CanopyLogoMark className="h-6 w-6 text-[#f6f7f4]" />
              <span>CanopyGuard</span>
            </div>
            <p className="mt-3.5 text-xs leading-relaxed text-[#e7ebe8]/72 max-w-[30ch]">
              Bengaluru Urban Tree Intelligence & Environmental Action Platform. Grounded in
              attributable records and field-verified arboriculture.
            </p>
          </div>

          <div>
            <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#c6f35c]">
              Platform
            </p>
            <ul className="mt-3.5 space-y-2.5 text-xs text-[#e7ebe8]/80">
              <li>
                <Link href="/platform" className="hover:text-white transition-colors">
                  Platform Modules
                </Link>
              </li>
              <li>
                <Link href="/greenpulse" className="hover:text-white transition-colors">
                  GreenPulse Intelligence
                </Link>
              </li>
              <li>
                <Link href="/explore" className="hover:text-white transition-colors">
                  Explore GIS Map
                </Link>
              </li>
              <li>
                <Link href="/app/overview" className="hover:text-white transition-colors">
                  Officer Portal
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#c6f35c]">
              Public Action
            </p>
            <ul className="mt-3.5 space-y-2.5 text-xs text-[#e7ebe8]/80">
              <li>
                <Link href="/report" className="hover:text-white transition-colors">
                  Report a Tree Issue
                </Link>
              </li>
              <li>
                <Link href="/track" className="hover:text-white transition-colors">
                  Track Report Status
                </Link>
              </li>
              <li>
                <Link href="/participate" className="hover:text-white transition-colors">
                  Participate
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#c6f35c]">
              Transparency
            </p>
            <ul className="mt-3.5 space-y-2.5 text-xs text-[#e7ebe8]/80">
              <li>
                <Link href="/data-and-methodology" className="hover:text-white transition-colors">
                  Data & Methodology
                </Link>
              </li>
              <li>
                <Link href="/impact" className="hover:text-white transition-colors">
                  Verified Impact
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-white transition-colors">
                  About & Governance
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-white/12 pt-6 font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#e7ebe8]/55 flex flex-wrap justify-between gap-3">
          <span>CanopyGuard · Bengaluru, Karnataka</span>
          <span>Built with transparent provenance · Not an official BBMP portal</span>
        </div>
      </div>
    </footer>
  );
}
