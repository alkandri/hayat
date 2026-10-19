import { describe, it, expect, beforeEach } from "vitest";

describe("Defect 5: Legacy Hash-Style Bookmarks Route Migration", () => {
  const APP_ROUTES = [
    "/debt-destroyer",
    "/income-statement",
    "/balance-sheet",
    "/annual-tracker",
    "/analytics",
    "/terminal",
    "/what-if",
    "/advanced-valuation",
    "/self-assessment",
    "/settings",
    "/help-center",
    "/contact-center",
    "/make-money",
    "/portfolio-journal",
    "/protection-audit",
    "/doc-organizer",
    "/bank-comparison",
    "/stock-valuations",
    "/bonds-discovery",
    "/commodities",
    "/reits-discovery",
    "/diversification",
    "/time-machine",
    "/education-planner",
    "/tax-dreams",
    "/meeting",
    "/smart-habits",
    "/make-checklist",
    "/ticker-help",
    "/advisors",
    "/offers",
    "/control-panel",
    "/valuation",
  ];

  function resolveLegacyHash(hash: string): {
    redirectUrl: string | null;
    strippedHistory: boolean;
  } {
    if (
      !hash ||
      hash === "#main-content" ||
      hash.startsWith("#main-content") ||
      hash === "#" ||
      hash === "#/"
    ) {
      return { redirectUrl: null, strippedHistory: false };
    }

    const cleanHash = hash.replace(/^#\/?/, "/");
    const basePath = cleanHash.split("?")[0]?.split("#")[0] || "";
    const isMatch = APP_ROUTES.some(
      (r) => basePath === r || basePath.startsWith(r + "/"),
    );

    if (isMatch) {
      return { redirectUrl: cleanHash, strippedHistory: true };
    }
    return { redirectUrl: null, strippedHistory: false };
  }

  it("correctly maps #/debt-destroyer to /debt-destroyer", () => {
    const result = resolveLegacyHash("#/debt-destroyer");
    expect(result.redirectUrl).toBe("/debt-destroyer");
    expect(result.strippedHistory).toBe(true);
  });

  it("correctly maps #debt-destroyer without slash to /debt-destroyer", () => {
    const result = resolveLegacyHash("#debt-destroyer");
    expect(result.redirectUrl).toBe("/debt-destroyer");
    expect(result.strippedHistory).toBe(true);
  });

  it("correctly maps parameterized hash routes like #/debt-destroyer?view=snowball", () => {
    const result = resolveLegacyHash("#/debt-destroyer?view=snowball");
    expect(result.redirectUrl).toBe("/debt-destroyer?view=snowball");
    expect(result.strippedHistory).toBe(true);
  });

  it("correctly maps other Checkpoint 21-28 legacy bookmarks", () => {
    expect(resolveLegacyHash("#/income-statement").redirectUrl).toBe(
      "/income-statement",
    );
    expect(resolveLegacyHash("#/balance-sheet").redirectUrl).toBe(
      "/balance-sheet",
    );
    expect(resolveLegacyHash("#/annual-tracker").redirectUrl).toBe(
      "/annual-tracker",
    );
    expect(resolveLegacyHash("#/what-if").redirectUrl).toBe("/what-if");
    expect(resolveLegacyHash("#/terminal").redirectUrl).toBe("/terminal");
    expect(resolveLegacyHash("#/advanced-valuation").redirectUrl).toBe(
      "/advanced-valuation",
    );
  });

  it("ignores accessibility skip link #main-content without misdirection", () => {
    const result = resolveLegacyHash("#main-content");
    expect(result.redirectUrl).toBeNull();
    expect(result.strippedHistory).toBe(false);
  });

  it("ignores empty hashes and generic anchors", () => {
    expect(resolveLegacyHash("#").redirectUrl).toBeNull();
    expect(resolveLegacyHash("#/").redirectUrl).toBeNull();
    expect(resolveLegacyHash("#unrelated-anchor").redirectUrl).toBeNull();
  });
});
