import { render, screen, cleanup } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import PrivacyPage from "@/app/(site)/privacy/page";
import DeletionInstructions from "@/app/(site)/privacy/deletion/page";
import { footerColumns } from "@/components/marketing/landing_page_v2/content";
import sitemap from "@/app/sitemap";

afterEach(cleanup);

it("publishes the approved policy without inventing guardian verification or universal retention", () => {
  const { container } = render(<PrivacyPage />);
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Caretekk Privacy Policy");
  const text = container.textContent!;
  expect(text).toContain("RC 9558685");
  expect(text).toContain("Under 18");
  expect(text).toContain("does not currently provide a verified guardian-child account link");
  expect(text).toContain("We do not sell patient health information or use it to target advertising");
  expect(text).toContain("not the legal deadline for completing every request");
  expect(text).toContain("not deletion of all records or all copies");
  expect(text).not.toMatch(/DRAFT|Pending approval|\[Confirm/);
  expect(screen.getByRole("link", { name: "info@caretekk.com" }).getAttribute("href")).toBe("mailto:info@caretekk.com");
});

it("provides manual deletion instructions without promising automatic erasure", () => {
  const { container } = render(<DeletionInstructions />);
  expect(screen.getByRole("link", { name: "info@caretekk.com" }).getAttribute("href")).toContain("mailto:info@caretekk.com");
  expect(container.textContent).toContain("Requests are handled manually");
  expect(container.textContent).toContain("two working days");
  expect(container.textContent).toContain("not the legal deadline");
  expect(container.textContent).toContain("do not promise automatic or immediate deletion");
});

it("makes both public pages discoverable while retaining the advertising notice", () => {
  const paths = ["/privacy", "/privacy/deletion", "/privacy/advertising"];
  expect(footerColumns.flatMap((column) => column.links.map((link) => link.href))).toEqual(expect.arrayContaining(paths));
  expect(sitemap().map((entry) => entry.url)).toEqual(expect.arrayContaining(paths.map((path) => `https://www.caretekk.com${path}`)));
});
