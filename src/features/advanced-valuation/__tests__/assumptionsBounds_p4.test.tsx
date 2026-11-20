import React from "react";
import { describe, it, expect, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  ASSUMPTION_BOUNDS,
  calculateScenario,
  DEFAULT_ASSUMPTIONS,
  sanitizeScenario,
} from "../lib/calculator";
import { useStockStore } from "../store/useStockStore";
import { AssumptionsEditor } from "../components/AssumptionsEditor";

describe("Checkpoint 16 P4 — Scenario assumption bounds & validation", () => {
  beforeEach(() => {
    useStockStore.getState().reset();
  });

  it("clamps -50% growth to -20% and 0x exit multiple to 1x in calculator engine", () => {
    const clamped = sanitizeScenario({
      growthY1Y5: -50,
      growthY6Y10: -50,
      requiredReturn: 0,
      exitMultiple: 0,
      probability: 150,
    });
    expect(clamped.growthY1Y5).toBe(ASSUMPTION_BOUNDS.growthY1Y5.min); // -20
    expect(clamped.growthY6Y10).toBe(ASSUMPTION_BOUNDS.growthY6Y10.min); // -20
    expect(clamped.requiredReturn).toBe(ASSUMPTION_BOUNDS.requiredReturn.min); // 1
    expect(clamped.exitMultiple).toBe(ASSUMPTION_BOUNDS.exitMultiple.min); // 1
    expect(clamped.probability).toBe(ASSUMPTION_BOUNDS.probability.max); // 100

    const scenario = calculateScenario(10, {
      growthY1Y5: -50,
      growthY6Y10: 5,
      requiredReturn: 10,
      exitMultiple: 0,
      probability: 100,
    });
    // Year 1 uses -20% (10 * 0.8 = 8), never -50% (5)
    expect(scenario.projections[0]!.profit).toBeCloseTo(8, 5);
    // Exit value uses 1x, never 0x
    expect(scenario.exitValue).toBeGreaterThan(0);
  });

  it("enforces bounds on both setAssumption and bulk setAssumptions in useStockStore", () => {
    const store = useStockStore.getState();
    store.setAssumption("worst", "growthY1Y5", -50);
    store.setAssumption("worst", "exitMultiple", 0);
    expect(useStockStore.getState().assumptions.worst.growthY1Y5).toBe(-20);
    expect(useStockStore.getState().assumptions.worst.exitMultiple).toBe(1);

    // Bulk session restore must also clamp dirty persisted assumptions
    useStockStore.getState().setAssumptions({
      ...DEFAULT_ASSUMPTIONS,
      normal: {
        growthY1Y5: -50,
        growthY6Y10: 95,
        requiredReturn: -5,
        exitMultiple: 0,
        probability: 120,
      },
    });
    const normal = useStockStore.getState().assumptions.normal;
    expect(normal.growthY1Y5).toBe(-20);
    expect(normal.growthY6Y10).toBe(40);
    expect(normal.requiredReturn).toBe(1);
    expect(normal.exitMultiple).toBe(1);
    expect(normal.probability).toBe(100);
  });

  it("renders AssumptionsEditor inputs with explicit min/max attributes and visible range hints", () => {
    const html = renderToStaticMarkup(<AssumptionsEditor />);
    expect(html).toContain('name="growthY1Y5_worst"');
    expect(html).toContain('min="-20"');
    expect(html).toContain('max="40"');
    expect(html).toContain('name="exitMultiple_worst"');
    expect(html).toContain('min="1"');
    expect(html).toContain('max="50"');
    expect(html).toContain("(-20% .. 40%)");
    expect(html).toContain("(1x .. 50x)");
  });
});
