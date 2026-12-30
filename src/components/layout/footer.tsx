import Link from "next/link";
import { Crosshair } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-white/[0.08] bg-[#06070b]">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#00ff88]/40 bg-[#00ff88]/10 text-[#00ff88]">
              <Crosshair className="h-4 w-4" />
            </div>
            <span className="font-display text-xl font-bold tracking-wider text-white">
              SCRIM<span className="text-[#00ff88]">FORGE</span>
            </span>
          </Link>
          <p className="mt-3 max-w-md text-sm text-[#98a2b3]">
            Competitive Free Fire scrim and esports tournament management
            platform. Verified squads, captain-managed registrations, automated
            scoring engines, and transparent published point tables.
          </p>
        </div>

        <div>
          <h4 className="font-display text-sm font-bold uppercase tracking-wider text-white">
            Competitions
          </h4>
          <ul className="mt-3 space-y-2 text-sm text-[#98a2b3]">
            <li>
              <Link href="/scrims" className="hover:text-[#00ff88]">
                Active Scrims
              </Link>
            </li>
            <li>
              <Link href="/point-tables" className="hover:text-[#00ff88]">
                Published Point Tables
              </Link>
            </li>
            <li>
              <Link href="/rankings" className="hover:text-[#00ff88]">
                Team Rankings
              </Link>
            </li>
            <li>
              <Link href="/teams" className="hover:text-[#00ff88]">
                Registered Teams
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="font-display text-sm font-bold uppercase tracking-wider text-white">
            Platform
          </h4>
          <ul className="mt-3 space-y-2 text-sm text-[#98a2b3]">
            <li>
              <Link href="/guide" className="hover:text-[#00ff88]">
                User Guide
              </Link>
            </li>
            <li>
              <Link href="/about" className="hover:text-[#00ff88]">
                About Us
              </Link>
            </li>
            <li>
              <Link href="/contact" className="hover:text-[#00ff88]">
                Support & Contact
              </Link>
            </li>
            <li>
              <Link href="/register" className="hover:text-[#00ff88]">
                Create Account
              </Link>
            </li>
            <li>
              <Link href="/login" className="hover:text-[#00ff88]">
                Sign In
              </Link>
            </li>
            <li>
              <a
                href="/downloads/scrimforge-app.apk"
                download="scrimforge-app.apk"
                className="font-semibold text-[#00ff88] hover:underline"
              >
                Download Android App (APK)
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/[0.06] py-5 text-center text-xs text-[#667085]">
        © {new Date().getFullYear()} SCRIMFORGE Esports Platform. Built for
        competitive Free Fire squads.
      </div>
    </footer>
  );
}

