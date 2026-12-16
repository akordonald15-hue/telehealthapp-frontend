import type { MetadataRoute } from "next";

import { PUBLIC_ORIGIN } from "@/features/advertising/policy";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: `${PUBLIC_ORIGIN}/sitemap.xml`,
  };
}
