import { test, expect } from "vitest";
import { calcTaxDrag } from "./taxCalculator";

test("tax drag compounds annually, not as terminal deduction", () => {
  const r = calcTaxDrag({
    principal: 10000,
    monthlyContribution: 0,
    annualReturnRatePct: 8,
    taxRatePct: 15,
    years: 30,
  });
  expect(r.fvGross).toBeCloseTo(109357.3, 0);
  expect(r.fvNetOfTax).toBeCloseTo(76464.52, 0);
  expect(r.wastedWealth).toBeGreaterThan(30000); // old formula produced ~16.4k: must exceed it
});
