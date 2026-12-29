import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/scrims",
          "/scrims/",
          "/point-tables",
          "/rankings",
          "/teams",
          "/teams/",
          "/guide",
          "/about",
          "/contact",
        ],
        disallow: [
          "/api/",
          "/admin/",
          "/dashboard/",
          "/join/",
          "/verify-email",
          "/reset-password",
          "/forgot-password",
        ],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
