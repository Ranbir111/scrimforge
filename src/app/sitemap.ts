import type { MetadataRoute } from "next";
import { connectDB } from "@/lib/db";
import { getSiteUrl } from "@/lib/seo";
import { Scrim } from "@/models/Scrim";
import { Team } from "@/models/Team";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${siteUrl}/`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${siteUrl}/scrims`,
      lastModified: now,
      changeFrequency: "hourly",
      priority: 0.95,
    },
    {
      url: `${siteUrl}/point-tables`,
      lastModified: now,
      changeFrequency: "hourly",
      priority: 0.9,
    },
    {
      url: `${siteUrl}/rankings`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.85,
    },
    {
      url: `${siteUrl}/teams`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.8,
    },
    {
      url: `${siteUrl}/guide`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.75,
    },
    {
      url: `${siteUrl}/about`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${siteUrl}/contact`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.5,
    },
  ];

  try {
    await connectDB();
    const [scrims, teams] = await Promise.all([
      Scrim.find({ status: { $ne: "draft" } })
        .select("_id updatedAt")
        .sort({ updatedAt: -1 })
        .limit(500)
        .lean(),
      Team.find({ status: "active" })
        .select("_id updatedAt")
        .sort({ updatedAt: -1 })
        .limit(500)
        .lean(),
    ]);

    const scrimEntries: MetadataRoute.Sitemap = scrims.map((s) => ({
      url: `${siteUrl}/scrims/${s._id.toString()}`,
      lastModified: s.updatedAt || now,
      changeFrequency: "hourly",
      priority: 0.85,
    }));

    const teamEntries: MetadataRoute.Sitemap = teams.map((t) => ({
      url: `${siteUrl}/teams/${t._id.toString()}`,
      lastModified: t.updatedAt || now,
      changeFrequency: "daily",
      priority: 0.7,
    }));

    return [...staticRoutes, ...scrimEntries, ...teamEntries];
  } catch {
    return staticRoutes;
  }
}
