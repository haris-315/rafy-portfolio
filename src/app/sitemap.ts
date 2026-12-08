import type { MetadataRoute } from "next";
import { site, volumes } from "@/lib/content";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: site.seo.url, changeFrequency: "monthly", priority: 1 },
    ...volumes.map((v) => ({
      url: `${site.seo.url}/volumes/${v.slug}`,
      changeFrequency: "yearly" as const,
      priority: v.featured ? 0.8 : 0.6,
    })),
  ];
}
