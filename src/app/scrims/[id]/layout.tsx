import type { Metadata } from "next";
import { connectDB } from "@/lib/db";
import { buildMetadata, getSiteUrl } from "@/lib/seo";
import { isValidObjectId } from "@/lib/security";
import { JsonLd } from "@/components/seo/json-ld";
import { Scrim } from "@/models/Scrim";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  if (!isValidObjectId(id)) {
    return buildMetadata({
      title: "Free Fire Scrim Details",
      description: "View Free Fire scrim details, squad slots, and official point tables.",
      path: `/scrims/${id}`,
      noIndex: true,
    });
  }

  try {
    await connectDB();
    const scrim = await Scrim.findById(id)
      .select("name scrimCode map description status scoringMode numberOfMatches maxTeamSlots")
      .lean();

    if (!scrim || scrim.status === "draft") {
      return buildMetadata({
        title: "Free Fire Scrim Not Found",
        description: "This Free Fire scrim is not publicly available.",
        path: `/scrims/${id}`,
        noIndex: true,
      });
    }

    return buildMetadata({
      title: `${scrim.name} — Free Fire Scrim (${scrim.map})`,
      description: `${scrim.description.slice(0, 145)} Compete on ${scrim.map} across ${scrim.numberOfMatches} matches (${scrim.maxTeamSlots} team slots) in this Free Fire tournament.`,
      path: `/scrims/${id}`,
      keywords: [
        scrim.name,
        `${scrim.map} free fire scrim`,
        `free fire tournament ${scrim.scrimCode}`,
      ],
    });
  } catch {
    return buildMetadata({
      title: "Free Fire Scrim & Tournament Lobby",
      description: "Compete in verified Free Fire scrims and tournaments on SCRIMFORGE.",
      path: `/scrims/${id}`,
    });
  }
}

export default async function ScrimDetailLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let eventLd: Record<string, unknown> | null = null;

  if (isValidObjectId(id)) {
    try {
      await connectDB();
      const scrim = await Scrim.findById(id)
        .select("name description map date status entryFee prizePool maxTeamSlots")
        .lean();

      if (scrim && scrim.status !== "draft") {
        eventLd = {
          "@context": "https://schema.org",
          "@type": "SportsEvent",
          name: `${scrim.name} — Free Fire Scrim`,
          description: scrim.description,
          sport: "Free Fire Esports",
          startDate: scrim.date?.toISOString?.(),
          eventStatus:
            scrim.status === "cancelled"
              ? "https://schema.org/EventCancelled"
              : "https://schema.org/EventScheduled",
          eventAttendanceMode: "https://schema.org/OnlineEventAttendanceMode",
          location: {
            "@type": "VirtualLocation",
            url: `${getSiteUrl()}/scrims/${id}`,
          },
          organizer: {
            "@type": "Organization",
            name: "SCRIMFORGE",
            url: getSiteUrl(),
          },
          ...(scrim.entryFee === 0
            ? {
                offers: {
                  "@type": "Offer",
                  price: 0,
                  priceCurrency: "USD",
                  availability: "https://schema.org/InStock",
                  url: `${getSiteUrl()}/scrims/${id}`,
                },
              }
            : {}),
        };
      }
    } catch {
      // skip JSON-LD if DB unavailable
    }
  }

  return (
    <>
      {eventLd && <JsonLd data={eventLd} />}
      {children}
    </>
  );
}
