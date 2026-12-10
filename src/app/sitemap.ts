import type { MetadataRoute } from "next";

import { PUBLIC_ORIGIN } from "@/features/advertising/policy";

const PUBLIC_PATHS = ["/", "/register", "/login", "/privacy/advertising"];

export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_PATHS.map((path) => ({ url: `${PUBLIC_ORIGIN}${path}` }));
}
