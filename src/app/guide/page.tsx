import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Bell,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Crown,
  Download,
  KeyRound,
  Link2,
  MailCheck,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Swords,
  Trophy,
  UserPlus,
  Users,
} from "lucide-react";
import { buildMetadata, getSiteUrl } from "@/lib/seo";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { JsonLd } from "@/components/seo/json-ld";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = buildMetadata({
  title: "User Guide — How to Play Free Fire Scrims & Tournaments",
  description:
    "Easy step-by-step guide to every feature on SCRIMFORGE: creating an account, building a 4-player Free Fire squad, inviting via search or link, registering for scrims, unlocking room IDs, and viewing point tables.",
  path: "/guide",
  keywords: [
    "how to join free fire scrim",
    "free fire tournament guide",
    "free fire custom room guide",
    "free fire squad registration guide",
  ],
});

const GUIDE_SECTIONS = [
  {
    id: "account",
    badge: "Step 1 · Players",
    title: "Account Setup & Email Verification",
    summary:
      "Create your player profile once with your real Free Fire IGN and UID so captains can find and invite you.",
    steps: [
      {
        title: "Register with your Free Fire UID",
        detail:
          "Go to Register and enter your Full Name, Username, Email, Phone, Free Fire IGN, and 6–14 digit Free Fire UID. Each email, username, and UID is unique to prevent duplicate accounts.",
      },
      {
        title: "Verify your email",
        detail:
          "Check your inbox for the verification link after signing up. If you missed it, click 'Resend Email' in the yellow banner inside your Dashboard or under Dashboard → Settings.",
      },
      {
        title: "Update profile or reset password",
        detail:
          "You can update your IGN, phone, bio, or avatar anytime in Dashboard → My Profile. If you forget your password, use Forgot Password on the login page.",
      },
    ],
    cta: { label: "Create Account", href: "/register" },
    icon: UserPlus,
  },
  {
    id: "team",
    badge: "Step 2 · Captains & Players",
    title: "Creating a Squad & Inviting Players",
    summary:
      "A Free Fire scrim squad needs 4 main players (including the captain) and can optionally add up to 2 substitutes.",
    steps: [
      {
        title: "Create your team",
        detail:
          "Open Dashboard → My Team & Roster and enter your Team Name, 2–6 character Tag, optional Logo, and description. Whoever creates the team automatically becomes the Team Captain.",
      },
      {
        title: "Option A — Invite by Search",
        detail:
          "In the Invite Players card, use the Search tab to search by username, IGN, full name, or Free Fire UID. Choose Main Squad or Substitute and click Send Invite.",
      },
      {
        title: "Option B — Invite by Shareable Link",
        detail:
          "Switch to the Invite Link tab, pick the Role, Max Uses (1–6), and Expiry, then click 'Generate & Copy Invite Link'. Share it on Discord or WhatsApp—players can sign in or register and join automatically.",
      },
      {
        title: "Accepting or leaving",
        detail:
          "Invited players see pending invites in Dashboard → Invitations and can Accept or Reject. Players can only belong to one active team at a time.",
      },
    ],
    cta: { label: "Manage My Team", href: "/dashboard/team" },
    icon: Users,
  },
  {
    id: "scrims",
    badge: "Step 3 · Captains Only",
    title: "Registering for Free Fire Scrims",
    summary:
      "Only the Team Captain submits ONE registration for the entire squad—individual teammates do not need to register separately.",
    steps: [
      {
        title: "Reach 4/4 Main Players",
        detail:
          "Your team badge turns green ('Scrim Eligible 4/4') once all 4 main slots are filled. Registration is blocked until all 4 main players are on the roster.",
      },
      {
        title: "One-click captain registration",
        detail:
          "Open any scrim with status 'Open' on the Scrims page, review the map, rules, and scoring mode, and click 'Register Team'. Your current roster is saved as an immutable snapshot.",
      },
      {
        title: "Deadlines & automatic cancellation",
        detail:
          "No one can register after the registration deadline or once the match start time arrives. If fewer than the Minimum Teams register in time, the scrim is automatically cancelled and registered teams are notified.",
      },
      {
        title: "Approval & cancellation",
        detail:
          "Depending on the scrim, your registration is either auto-approved or reviewed by an admin. Captains can cancel before the scrim starts from the scrim detail page.",
      },
    ],
    cta: { label: "Explore Scrims", href: "/scrims" },
    icon: Swords,
  },
  {
    id: "rooms",
    badge: "Step 4 · Match Day",
    title: "Match Schedule & Private Room Credentials",
    summary:
      "Room IDs and passwords are never shown publicly—only approved squads can unlock them.",
    steps: [
      {
        title: "Open Match Schedule & Rooms",
        detail:
          "Once your team registration is Approved, go to Dashboard → Match Schedule & Rooms to see all upcoming rounds, maps, and start times.",
      },
      {
        title: "Reveal & copy Room ID / Password",
        detail:
          "When the admin releases the room (or the scheduled release time arrives), click 'Reveal Room ID' and use the copy buttons to paste the Room ID and Password directly into Free Fire.",
      },
    ],
    cta: { label: "View My Schedule", href: "/dashboard/schedule" },
    icon: KeyRound,
  },
  {
    id: "scoring",
    badge: "Step 5 · Results & Stats",
    title: "Point Tables, Scoring Modes & Rankings",
    summary:
      "Draft results stay hidden from players until an admin officially publishes them.",
    steps: [
      {
        title: "Standard vs Custom Scoring",
        detail:
          "Standard Free Fire Scoring awards 12 pts for 1st down to 1 pt for 10th, plus 1 pt per kill. Custom Scoring lets organizers set custom placement points, kill multipliers, Booyah/MVP/Survival bonuses, and tie-breakers.",
      },
      {
        title: "View & filter Point Tables",
        detail:
          "Visit Point Tables to switch between Overall Standings and individual Match tables, or search for your team. Before publishing, the table displays 'Results Awaited'.",
      },
      {
        title: "Export to PDF or CSV",
        detail:
          "Use the CSV or PDF buttons at the top-right of any published Point Table to download clean tournament standings for your squad or social media.",
      },
      {
        title: "Track Team Rankings & Performance",
        detail:
          "Check Rankings for global cumulative stats across all published tournaments, and Dashboard → Performance History for your squad's match-by-match charts.",
      },
    ],
    cta: { label: "Open Point Tables", href: "/point-tables" },
    icon: Trophy,
  },
  {
    id: "notifications",
    badge: "Step 6 · Alerts",
    title: "In-App Notifications & Announcements",
    summary:
      "Stay updated on invites, registration approvals, room drops, and published results.",
    steps: [
      {
        title: "Notification Bell",
        detail:
          "Click the bell icon in the top bar (or Dashboard → Notifications) to see unread alerts for team invites, scrim approvals/rejections, room releases, result corrections, and admin announcements.",
      },
    ],
    cta: { label: "Check Notifications", href: "/dashboard/notifications" },
    icon: Bell,
  },
];

export default function GuidePage() {
  const siteUrl = getSiteUrl();
  const howToLd = {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: "How to Join and Compete in Free Fire Scrims on SCRIMFORGE",
    description:
      "Step-by-step guide to creating a player account, forming a 4-player Free Fire squad, registering for scrims, unlocking custom rooms, and tracking point tables.",
    url: `${siteUrl}/guide`,
    step: GUIDE_SECTIONS.map((s, idx) => ({
      "@type": "HowToStep",
      position: idx + 1,
      name: s.title,
      text: s.summary,
    })),
  };

  return (
    <div className="min-h-screen bg-[#07080d] flex flex-col">
      <JsonLd data={howToLd} />
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-12 sm:px-6 space-y-10">
        {/* Hero */}
        <div className="text-center space-y-4">
          <Badge variant="neon" className="px-3.5 py-1">
            <BookOpen className="h-3.5 w-3.5" />
            Complete Platform Guide
          </Badge>
          <h1 className="font-display text-4xl font-bold text-white sm:text-5xl">
            How Every Feature Works
          </h1>
          <p className="mx-auto max-w-2xl text-sm text-[#98a2b3] sm:text-base">
            New to SCRIMFORGE? Follow this simple, step-by-step guide to set up your
            Free Fire squad, join scrims and tournaments, unlock room credentials,
            and track official point tables.
          </p>

          {/* Quick Jump Pills */}
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            {GUIDE_SECTIONS.map((sec) => (
              <a
                key={sec.id}
                href={`#${sec.id}`}
                className="rounded-full border border-white/10 bg-[#10141e] px-3.5 py-1.5 text-xs font-medium text-[#cbd5e1] transition-colors hover:border-[#00ff88]/50 hover:text-[#00ff88]"
              >
                {sec.title}
              </a>
            ))}
            <a
              href="#admin-guide"
              className="rounded-full border border-[#00b4ff]/30 bg-[#00b4ff]/10 px-3.5 py-1.5 text-xs font-medium text-[#38bdf8] hover:bg-[#00b4ff]/20"
            >
              For Admins &amp; Organizers
            </a>
          </div>
        </div>

        {/* Role Overview */}
        <div className="grid gap-4 md:grid-cols-3">
          {[
            {
              role: "Player",
              icon: CheckCircle2,
              color: "text-[#00ff88]",
              desc: "Create an account, accept squad invites, view scrims, unlock approved room IDs, and track point tables.",
            },
            {
              role: "Team Captain",
              icon: Crown,
              color: "text-amber-300",
              desc: "Everything a player can do, plus create/edit a team, invite players by search or link, and register the whole 4-man squad.",
            },
            {
              role: "Administrator",
              icon: ShieldCheck,
              color: "text-[#38bdf8]",
              desc: "Create scrims (Auto or Manual start), approve registrations, release rooms, configure scoring, and publish versioned results.",
            },
          ].map((r) => (
            <Card key={r.role}>
              <CardContent className="p-5">
                <r.icon className={`mb-2.5 h-6 w-6 ${r.color}`} />
                <h2 className="font-display text-xl font-bold text-white">{r.role}</h2>
                <p className="mt-1.5 text-sm text-[#98a2b3]">{r.desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Feature Sections */}
        <div className="space-y-6">
          {GUIDE_SECTIONS.map((sec) => {
            const Icon = sec.icon;
            return (
              <Card key={sec.id} id={sec.id} className="scroll-mt-24">
                <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <Badge variant="blue" className="mb-2">
                      {sec.badge}
                    </Badge>
                    <CardTitle className="flex items-center gap-2.5 text-2xl">
                      <Icon className="h-6 w-6 text-[#00ff88]" />
                      {sec.title}
                    </CardTitle>
                    <p className="mt-1 text-sm text-[#98a2b3]">{sec.summary}</p>
                  </div>
                  <Button asChild size="sm" variant="outline" className="shrink-0">
                    <Link href={sec.cta.href}>
                      {sec.cta.label} <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {sec.steps.map((step, i) => (
                      <div
                        key={step.title}
                        className="rounded-xl border border-white/[0.06] bg-[#0a0d14] p-4"
                      >
                        <div className="flex items-center gap-2">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#00ff88]/15 font-mono text-xs font-bold text-[#00ff88]">
                            {i + 1}
                          </span>
                          <h3 className="font-semibold text-white">{step.title}</h3>
                        </div>
                        <p className="mt-2 text-sm leading-relaxed text-[#98a2b3]">
                          {step.detail}
                        </p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Admin & Organizer Quick Guide */}
        <Card id="admin-guide" className="scroll-mt-24 border-[#00b4ff]/25">
          <CardHeader>
            <Badge variant="blue" className="mb-2 w-fit">
              Tournament Organizers
            </Badge>
            <CardTitle className="flex items-center gap-2 text-2xl">
              <SlidersHorizontal className="h-6 w-6 text-[#38bdf8]" />
              Admin Control Center Overview
            </CardTitle>
            <p className="text-sm text-[#98a2b3]">
              Everything tournament staff need to run smooth, transparent Free Fire scrims.
            </p>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: Swords,
                title: "Scrim Creation & Start Mode",
                desc: "Set Min/Max teams, registration deadline, start time, and choose Auto Start (begins automatically when enough teams register) or Manual Start.",
              },
              {
                icon: ClipboardCheck,
                title: "Registration Approvals",
                desc: "Review captain-submitted 4-player roster snapshots and Approve or Reject with an optional reason. Teams get notified instantly.",
              },
              {
                icon: KeyRound,
                title: "Room Release Control",
                desc: "Enter Room ID, Password, and instructions per match, then release immediately or schedule an automatic release time.",
              },
              {
                icon: BarChart3,
                title: "Draft & Publish Results",
                desc: "Enter placements and kills, preview calculated points, save as Draft (hidden from public), and Publish when ready.",
              },
              {
                icon: MailCheck,
                title: "Versioned Corrections",
                desc: "Need to fix a published score? Enter a required correction reason—previous versions and audit logs are preserved automatically.",
              },
              {
                icon: Download,
                title: "Analytics & Announcements",
                desc: "Monitor KPIs, manage players/teams, broadcast announcements to all players, and review full audit logs.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-white/[0.06] bg-[#0a0d14] p-4"
              >
                <item.icon className="mb-2 h-5 w-5 text-[#38bdf8]" />
                <h3 className="font-semibold text-white">{item.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#98a2b3]">
                  {item.desc}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Feature Cheat-Sheet Icons */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#00ff88]/20 bg-gradient-to-r from-[#00ff88]/10 via-[#10141e] to-[#00b4ff]/10 p-6">
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-bold text-white">
              Ready to drop in?
            </h2>
            <p className="text-sm text-[#98a2b3]">
              Create your account or browse open Free Fire scrims right now.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild>
              <Link href="/register">
                <UserPlus className="h-4 w-4" /> Register Now
              </Link>
            </Button>
            <Button asChild variant="secondary">
              <Link href="/scrims">
                <Search className="h-4 w-4" /> Browse Scrims
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/contact">
                <CalendarClock className="h-4 w-4" /> Need Help?
              </Link>
            </Button>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
