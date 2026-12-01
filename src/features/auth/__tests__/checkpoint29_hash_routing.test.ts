import { describe, it, expect } from "vitest";
import { resolveLegacyHash, isKnownAppRoute } from "../../../../app/AppWrapper";

describe("Defect 5: Legacy Hash-Style Bookmarks Route Migration", () => {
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

  it("ignores empty hashes and generic anchors, while routing unknown #/ paths to 404 instead of silently staying on current page", () => {
    expect(resolveLegacyHash("#").redirectUrl).toBeNull();
    expect(resolveLegacyHash("#/").redirectUrl).toBeNull();
    expect(resolveLegacyHash("#unrelated-anchor").redirectUrl).toBeNull();
    expect(resolveLegacyHash("#/nonexistent-legacy-page").redirectUrl).toBe(
      "/nonexistent-legacy-page",
    );
    expect(isKnownAppRoute("/nonexistent-legacy-page")).toBe(false);
  });
});
