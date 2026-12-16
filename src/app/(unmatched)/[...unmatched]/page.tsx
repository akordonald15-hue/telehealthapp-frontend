import { notFound } from "next/navigation";

// Catches addresses no other route matches. It has a route group of its own so that:
// - no loading screen wraps it: under (site)/loading.tsx the response had already
//   started streaming with a 200 before notFound() ran, so search engines saw
//   unknown addresses as real pages;
// - it stays out of the marketing document, which carries the homepage-only Meta Pixel.
export default function UnmatchedPage() {
  notFound();
}
