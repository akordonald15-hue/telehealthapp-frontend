import type { MetadataRoute } from "next";

import { PUBLIC_ORIGIN } from "@/features/advertising/policy";
import { isPrivacyPolicyPublished } from "@/features/privacy/release";

const PUBLIC_PATHS = ["/", "/register", "/login", "/privacy/advertising"];

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = isPrivacyPolicyPublished() ? [...PUBLIC_PATHS, "/privacy", "/privacy/deletion"] : PUBLIC_PATHS;
  return paths.map((path) => ({ url: `${PUBLIC_ORIGIN}${path}` }));
}
