import DocumentShell from "@/app/document";
export { metadata, viewport } from "@/app/document";

// Same document as the application routes, without their loading screen. See [...unmatched]/page.tsx.
export default function UnmatchedRoot({ children }: { children: React.ReactNode }) {
  return <DocumentShell>{children}</DocumentShell>;
}
