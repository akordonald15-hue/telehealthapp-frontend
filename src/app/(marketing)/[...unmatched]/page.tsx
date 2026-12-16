import { notFound } from "next/navigation";

// Catches addresses no other route matches. It lives in the marketing group, which has no
// loading screen: under (site)/loading.tsx the page had already started streaming with a
// 200 status before notFound() ran, so search engines saw unknown addresses as real pages.
export default function UnmatchedPage() {
  notFound();
}
