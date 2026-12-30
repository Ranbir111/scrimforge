import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  Crosshair,
  Download,
  Flame,
  HelpCircle,
  MapPin,
  Megaphone,
  Shield,
  Swords,
  Trophy,
  UserPlus,
  Users,
} from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { JsonLd } from "@/components/seo/json-ld";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { TeamAvatar } from "@/components/ui/misc";
import { connectDB } from "@/lib/db";
import { buildMetadata, getSiteUrl } from "@/lib/seo";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Announcement } from "@/models/Announcement";
import { Match } from "@/models/Match";
import { Scrim } from "@/models/Scrim";
import { ScrimRegistration } from "@/models/ScrimRegistration";
import { Team } from "@/models/Team";
import { User } from "@/models/User";
import { syncAllPendingScrimLifecycles } from "@/services/scrim-lifecycle";

export const metadata: Metadata = buildMetadata({
  title: "SCRIMFORGE — Free Fire Scrim & Free Fire Tournaments Platform",
  description:
    "Join daily Free Fire scrims and competitive Free Fire tournaments. Create your 4-player squad, register in one click, unlock custom room IDs, and view official point tables.",
  path: "/",
});

const HOMEPAGE_FAQS = [
  {
    q: "How do I join a Free Fire scrim on SCRIMFORGE?",
    a: "Create a player account with your Free Fire IGN and UID, form or join a 4-player squad, and have your team captain register the entire roster for any open Free Fire scrim.",
  },
  {
    q: "How are Free Fire tournaments scored?",
    a: "Every Free Fire tournament uses either Standard Free Fire Battle Royale scoring (1st = 12 pts, 1 kill = 1 pt) or a Custom Scoring ruleset configured per tournament, with automatic tie-breakers.",
  },
  {
    q: "Where do we get the Free Fire custom room ID and password?",
    a: "Once your squad registration is approved, the private Room ID and password unlock securely inside your Match Schedule dashboard at the scheduled release time.",
  },
  {
    q: "Can we export Free Fire tournament point tables?",
    a: "Yes. Every published match and overall Free Fire tournament point table can be exported to PDF or CSV directly from the Point Tables page.",
  },
];

export const dynamic = "force-dynamic";

async function loadHomeData() {
  try {
    await connectDB();
    await syncAllPendingScrimLifecycles();
    const [
      playersCount,
      teamsCount,
      scrimsCount,
      publishedMatchesCount,
      upcomingScrims,
      topTeams,
      announcements,
    ] = await Promise.all([
      User.countDocuments({ role: { $in: ["player", "captain"] }, isActive: true }),
      Team.countDocuments({ status: "active" }),
      Scrim.countDocuments({ status: { $ne: "draft" } }),
      Match.countDocuments({ resultStatus: "published" }),
      Scrim.find({
        status: { $in: ["registration_open", "upcoming", "ongoing"] },
      })
        .sort({ featured: -1, date: 1 })
        .limit(6)
        .lean(),
      Team.find({ status: "active" })
        .sort({ "stats.totalPoints": -1, "stats.booyahs": -1, "stats.totalKills": -1 })
        .limit(6)
        .select("name tag teamCode logo stats mainPlayers")
        .lean(),
      Announcement.find({ published: true })
        .sort({ pinned: -1, publishedAt: -1 })
        .limit(4)
        .lean(),
    ]);

    const scrimIds = upcomingScrims.map((s) => s._id);
    const regCounts = scrimIds.length
      ? await ScrimRegistration.aggregate([
          { $match: { scrimId: { $in: scrimIds }, status: "approved" } },
          { $group: { _id: "$scrimId", count: { $sum: 1 } } },
        ])
      : [];
    const approvedMap = new Map(
      regCounts.map((r) => [r._id.toString(), r.count as number])
    );

    return {
      dbConnected: true,
      stats: {
        playersCount,
        teamsCount,
        scrimsCount,
        publishedMatchesCount,
      },
      upcomingScrims: upcomingScrims.map((s) => ({
        id: s._id.toString(),
        scrimCode: s.scrimCode,
        name: s.name,
        map: s.map,
        date: s.date.toISOString(),
        matchStartTime: s.matchStartTime,
        status: s.status,
        scoringMode: s.scoringMode,
        maxTeamSlots: s.maxTeamSlots,
        approvedCount: approvedMap.get(s._id.toString()) || 0,
        prizePool: s.prizePool,
        entryFee: s.entryFee,
        numberOfMatches: s.numberOfMatches,
      })),
      topTeams: topTeams.map((t, idx) => ({
        rank: idx + 1,
        id: t._id.toString(),
        name: t.name,
        tag: t.tag,
        logo: t.logo || "",
        matchesPlayed: t.stats?.matchesPlayed || 0,
        booyahs: t.stats?.booyahs || 0,
        totalKills: t.stats?.totalKills || 0,
        totalPoints: t.stats?.totalPoints || 0,
        memberCount: t.mainPlayers?.length || 0,
      })),
      announcements: announcements.map((a) => ({
        id: a._id.toString(),
        title: a.title,
        content: a.content,
        category: a.category,
        pinned: a.pinned,
        publishedAt: a.publishedAt.toISOString(),
      })),
    };
  } catch {
    return {
      dbConnected: false,
      stats: { playersCount: 0, teamsCount: 0, scrimsCount: 0, publishedMatchesCount: 0 },
      upcomingScrims: [],
      topTeams: [],
      announcements: [],
    };
  }
}

export default async function HomePage() {
  const data = await loadHomeData();
  const siteUrl = getSiteUrl();

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${siteUrl}/#organization`,
        name: "SCRIMFORGE",
        url: siteUrl,
        description:
          "Competitive Free Fire scrim and Free Fire tournaments management platform.",
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        url: siteUrl,
        name: "SCRIMFORGE — Free Fire Scrim & Free Fire Tournaments",
        publisher: { "@id": `${siteUrl}/#organization` },
        potentialAction: {
          "@type": "SearchAction",
          target: `${siteUrl}/scrims?search={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "FAQPage",
        mainEntity: HOMEPAGE_FAQS.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: f.a,
          },
        })),
      },
    ],
  };

  return (
    <div className="min-h-screen bg-[#07080d]">
      <JsonLd data={jsonLd} />
      <Navbar />

      {/* HERO BANNER */}
      <section className="relative overflow-hidden border-b border-white/[0.06] bg-tactical-grid">
        <div className="pointer-events-none absolute -top-40 left-1/2 h-[500px] w-[900px] -translate-x-1/2 rounded-full bg-[#00ff88]/10 blur-[120px]" />
        <div className="pointer-events-none absolute bottom-0 right-0 h-[360px] w-[500px] rounded-full bg-[#00b4ff]/10 blur-[120px]" />

        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:py-28">
          <div className="mx-auto max-w-4xl text-center">
            <Badge variant="neon" className="mb-6 px-3.5 py-1">
              <Flame className="h-3.5 w-3.5" />
              Official Free Fire Scrim &amp; Free Fire Tournaments Platform
            </Badge>
            <h1 className="font-display text-5xl font-bold uppercase tracking-tight text-white sm:text-7xl lg:text-8xl leading-[0.95]">
              DOMINATE THE{" "}
              <span className="text-gradient-esports">BATTLEFIELD</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-base text-[#98a2b3] sm:text-lg">
              Build your 4-player squad, register in one click as team captain,
              unlock private room credentials, and track verified point tables
              powered by Standard & Custom Free Fire scoring engines.
            </p>
            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button asChild size="lg" className="w-full sm:w-auto px-8">
                <Link href="/register">
                  <UserPlus className="h-5 w-5" />
                  Register Now
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="secondary"
                className="w-full sm:w-auto px-8"
              >
                <Link href="/scrims">
                  <Swords className="h-5 w-5" />
                  Explore Scrims
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="w-full sm:w-auto px-7 border-[#00ff88]/35 text-[#00ff88] hover:bg-[#00ff88]/10"
              >
                <a href="/downloads/scrimforge-app.apk" download="scrimforge-app.apk">
                  <Download className="h-5 w-5" />
                  Download App (APK)
                </a>
              </Button>
            </div>
          </div>

          {/* LIVE PLATFORM STATS FROM MONGODB */}
          <div className="mx-auto mt-16 grid max-w-4xl grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { label: "Registered Players", value: data.stats.playersCount, icon: Users, color: "text-[#00ff88]" },
              { label: "Active Squads", value: data.stats.teamsCount, icon: Shield, color: "text-[#38bdf8]" },
              { label: "Total Scrims", value: data.stats.scrimsCount, icon: Swords, color: "text-[#00ff88]" },
              { label: "Published Matches", value: data.stats.publishedMatchesCount, icon: Trophy, color: "text-amber-300" },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-white/[0.08] bg-[#0e121c]/85 p-5 text-center backdrop-blur-sm"
              >
                <stat.icon className={`mx-auto mb-2 h-5 w-5 ${stat.color}`} />
                <p className="font-display text-3xl font-bold text-white">
                  {stat.value.toLocaleString()}
                </p>
                <p className="mt-0.5 text-xs uppercase tracking-wider text-[#98a2b3]">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* UPCOMING SCRIMS */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#00ff88]">
              Live & Open Lobbies
            </p>
            <h2 className="mt-1 font-display text-3xl font-bold text-white sm:text-4xl">
              Upcoming Scrims
            </h2>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/scrims">
              View All Scrims
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        {data.upcomingScrims.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Swords className="mx-auto mb-3 h-10 w-10 text-[#00ff88]/60" />
              <p className="font-display text-xl font-bold text-white">
                {data.dbConnected ? "No Open Scrims Right Now" : "Connect MongoDB to Load Live Scrims"}
              </p>
              <p className="mt-1 text-sm text-[#98a2b3]">
                {data.dbConnected
                  ? "Check back shortly or browse completed tournament point tables."
                  : "Configure MONGODB_URI in .env.local and run the seed script to populate real database records."}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {data.upcomingScrims.map((scrim) => (
              <Link
                key={scrim.id}
                href={`/scrims/${scrim.id}`}
                className="group rounded-2xl border border-white/[0.08] bg-[#10141e] p-5 transition-all hover:border-[#00ff88]/40 hover:-translate-y-0.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-[#38bdf8]">
                    {scrim.scrimCode}
                  </span>
                  <StatusBadge status={scrim.status} />
                </div>
                <h3 className="mt-3 font-display text-2xl font-bold text-white group-hover:text-[#00ff88] transition-colors">
                  {scrim.name}
                </h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Badge variant="muted">
                    <MapPin className="h-3 w-3" />
                    {scrim.map}
                  </Badge>
                  <Badge variant={scrim.scoringMode === "custom" ? "amber" : "blue"}>
                    {scrim.scoringMode}
                  </Badge>
                  <Badge variant="muted">{scrim.numberOfMatches} Matches</Badge>
                </div>

                <div className="mt-5 grid grid-cols-3 gap-2 rounded-xl border border-white/[0.06] bg-[#0a0d14] p-3 text-center">
                  <div>
                    <p className="text-[10px] uppercase text-[#667085]">Slots</p>
                    <p className="font-display text-base font-bold text-white">
                      {scrim.approvedCount}/{scrim.maxTeamSlots}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-[#667085]">Entry</p>
                    <p className="font-display text-base font-bold text-[#00ff88]">
                      {formatCurrency(scrim.entryFee)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-[#667085]">Prize</p>
                    <p className="font-display text-base font-bold text-amber-300">
                      {scrim.prizePool > 0 ? formatCurrency(scrim.prizePool) : "Glory"}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between text-xs text-[#98a2b3]">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" />
                    {formatDate(scrim.date)} · {scrim.matchStartTime}
                  </span>
                  <span className="font-semibold text-[#00ff88]">
                    Details →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* LATEST RANKINGS + FEATURED TEAMS */}
      <section className="border-y border-white/[0.06] bg-[#0b0e15]/60">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-16 sm:px-6 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <div className="mb-6 flex items-end justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#38bdf8]">
                  Verified Standings
                </p>
                <h2 className="mt-1 font-display text-3xl font-bold text-white">
                  Top Ranked Squads
                </h2>
              </div>
              <Link href="/rankings" className="text-sm font-semibold text-[#38bdf8] hover:underline">
                Full Rankings →
              </Link>
            </div>

            <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#10141e]">
              {data.topTeams.length === 0 ? (
                <div className="p-10 text-center text-sm text-[#98a2b3]">
                  Rankings appear automatically once teams compete and match results are published.
                </div>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/[0.06] text-[11px] uppercase tracking-wider text-[#98a2b3]">
                      <th className="px-4 py-3 text-center w-14">#</th>
                      <th className="px-4 py-3">Squad</th>
                      <th className="px-3 py-3 text-center">Booyah</th>
                      <th className="px-3 py-3 text-center">Kills</th>
                      <th className="px-4 py-3 text-right">Points</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {data.topTeams.map((t) => (
                      <tr key={t.id} className="hover:bg-white/[0.03]">
                        <td className="px-4 py-3 text-center font-display font-bold text-white">
                          {t.rank}
                        </td>
                        <td className="px-4 py-3">
                          <Link href={`/teams/${t.id}`} className="flex items-center gap-3 hover:text-[#00ff88]">
                            <TeamAvatar name={t.name} tag={t.tag} logo={t.logo} size="sm" />
                            <div>
                              <p className="font-semibold text-white">{t.name}</p>
                              <p className="text-xs text-[#98a2b3]">[{t.tag}]</p>
                            </div>
                          </Link>
                        </td>
                        <td className="px-3 py-3 text-center text-amber-300 font-semibold">
                          {t.booyahs}
                        </td>
                        <td className="px-3 py-3 text-center text-[#38bdf8]">
                          {t.totalKills}
                        </td>
                        <td className="px-4 py-3 text-right font-display text-lg font-bold text-[#00ff88]">
                          {t.totalPoints}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* ANNOUNCEMENTS */}
          <div className="lg:col-span-2">
            <div className="mb-6">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">
                Tournament Desk
              </p>
              <h2 className="mt-1 font-display text-3xl font-bold text-white">
                Announcements
              </h2>
            </div>
            <div className="space-y-3">
              {data.announcements.length === 0 ? (
                <div className="rounded-2xl border border-white/[0.08] bg-[#10141e] p-8 text-center text-sm text-[#98a2b3]">
                  <Megaphone className="mx-auto mb-2 h-8 w-8 text-[#667085]" />
                  No announcements published yet.
                </div>
              ) : (
                data.announcements.map((a) => (
                  <div
                    key={a.id}
                    className="rounded-2xl border border-white/[0.08] bg-[#10141e] p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant={a.pinned ? "neon" : "muted"}>
                        {a.category}
                      </Badge>
                      <span className="text-[11px] text-[#667085]">
                        {formatDate(a.publishedAt)}
                      </span>
                    </div>
                    <h3 className="mt-2 font-display text-lg font-bold text-white">
                      {a.title}
                    </h3>
                    <p className="mt-1 text-sm text-[#98a2b3] line-clamp-3">
                      {a.content}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="mb-10 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#00ff88]">
            Simple Esports Workflow
          </p>
          <h2 className="mt-1 font-display text-3xl font-bold text-white sm:text-4xl">
            How It Works
          </h2>
        </div>

        <div className="grid gap-5 md:grid-cols-4">
          {[
            {
              step: "01",
              title: "Create Player Account",
              desc: "Register with your verified Free Fire IGN and unique UID.",
              icon: UserPlus,
            },
            {
              step: "02",
              title: "Build Your 4-Man Squad",
              desc: "Captain creates a team and invites 3 main players + optional subs.",
              icon: Users,
            },
            {
              step: "03",
              title: "One-Click Registration",
              desc: "Only the captain registers the entire validated roster in one submission.",
              icon: Crosshair,
            },
            {
              step: "04",
              title: "Compete & Track Tables",
              desc: "Unlock room ID/password securely and climb published point tables.",
              icon: Trophy,
            },
          ].map((item) => (
            <div
              key={item.step}
              className="rounded-2xl border border-white/[0.08] bg-[#10141e] p-6"
            >
              <div className="flex items-center justify-between">
                <span className="font-display text-3xl font-bold text-[#00ff88]/30">
                  {item.step}
                </span>
                <item.icon className="h-6 w-6 text-[#00ff88]" />
              </div>
              <h3 className="mt-4 font-display text-xl font-bold text-white">
                {item.title}
              </h3>
              <p className="mt-2 text-sm text-[#98a2b3]">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FREE FIRE SCRIM & TOURNAMENTS FAQ (SEO) */}
      <section className="border-t border-white/[0.06] bg-[#0b0e15]/50">
        <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
          <div className="mb-10 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#38bdf8]">
              Players &amp; Captains Guide
            </p>
            <h2 className="mt-1 font-display text-3xl font-bold text-white sm:text-4xl">
              Free Fire Scrim &amp; Tournament FAQ
            </h2>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {HOMEPAGE_FAQS.map((item) => (
              <div
                key={item.q}
                className="rounded-2xl border border-white/[0.08] bg-[#10141e] p-5"
              >
                <h3 className="flex items-start gap-2 font-display text-lg font-bold text-white">
                  <HelpCircle className="mt-1 h-4 w-4 shrink-0 text-[#00ff88]" />
                  {item.q}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#98a2b3]">
                  {item.a}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
