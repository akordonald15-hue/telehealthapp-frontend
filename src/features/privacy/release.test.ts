import { describe, expect, it } from "vitest";
import content from "./content.json";
import { canPublishPrivacyPolicy, isPrivacyPolicyPublished } from "./release";

describe("privacy publication safety", () => {
  const approved = { approved: true, effectiveDate: "2027-01-01", unresolvedDecisions: [] };
  it("publishes the owner-approved factual wording", () => expect(isPrivacyPolicyPublished()).toBe(true));
  it("still blocks a draft even when approval alone is changed", () => expect(canPublishPrivacyPolicy(approved, { ...content, publicationBlockers: ["unfinished-copy"] })).toBe(false));
  it("requires source approval", () => expect(canPublishPrivacyPolicy({ ...approved, approved: false }, content)).toBe(false));
  it("does not mistake clean text for verified provider facts", () => expect(canPublishPrivacyPolicy(approved, { publicationBlockers: ["provider-controls"], text: "Clean text" })).toBe(false));
  it("requires every decision to be resolved", () => expect(canPublishPrivacyPolicy({ ...approved, unresolvedDecisions: ["children"] }, "Complete copy")).toBe(false));
  it.each([null, "", "2027-02-30", "tomorrow"])("rejects invalid effective date %s", (effectiveDate) => expect(canPublishPrivacyPolicy({ ...approved, effectiveDate }, "Complete copy")).toBe(false));
  it("permits complete reviewed copy including ordinary Markdown links", () => expect(canPublishPrivacyPolicy(approved, "Contact [info@caretekk.com](mailto:info@caretekk.com)")).toBe(true));
});
