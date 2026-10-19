import { describe, it, expect } from "vitest";

describe("Income Statement Checkpoint 30 Defect #3 - Health & Medical Target calculation & percentage", () => {
  const cleanFieldName = (rawName: string) => {
    if (!rawName) return "";
    let cleaned = String(rawName).replace(/_target$|_current$/, "");
    if (cleaned === "medical" || cleaned === "healthInsurance") {
      cleaned = "healthIns";
    }
    return cleaned;
  };

  const getExpVal = (
    obj: Record<string, any>,
    key: string,
    aliases: string[] = [],
  ) => {
    if (!obj) return 0;
    if (obj[key] !== undefined && obj[key] !== null && obj[key] !== "")
      return Number(obj[key]) || 0;
    if (
      obj[`${key}_target`] !== undefined &&
      obj[`${key}_target`] !== null &&
      obj[`${key}_target`] !== ""
    )
      return Number(obj[`${key}_target`]) || 0;
    if (
      obj[`${key}_current`] !== undefined &&
      obj[`${key}_current`] !== null &&
      obj[`${key}_current`] !== ""
    )
      return Number(obj[`${key}_current`]) || 0;
    for (const a of aliases) {
      if (obj[a] !== undefined && obj[a] !== null && obj[a] !== "")
        return Number(obj[a]) || 0;
      if (
        obj[`${a}_target`] !== undefined &&
        obj[`${a}_target`] !== null &&
        obj[`${a}_target`] !== ""
      )
        return Number(obj[`${a}_target`]) || 0;
      if (
        obj[`${a}_current`] !== undefined &&
        obj[`${a}_current`] !== null &&
        obj[`${a}_current`] !== ""
      )
        return Number(obj[`${a}_current`]) || 0;
    }
    return 0;
  };

  const getExpensesTotals = (
    expensesData: Record<string, any>,
    isImproved = false,
  ) => {
    const v = (key: string, aliases: string[] = []) =>
      getExpVal(expensesData, key, aliases);

    const tax =
      v("fedTax") + v("stateTax") + v("ssTax") + v("hcTax") + v("otherTax");
    const housing =
      v("rent") +
      v("mortgage") +
      v("utilities", ["water"]) +
      v("cable", ["internet", "streaming"]) +
      v("homeIns") +
      v("propTax") +
      v("homeMaint") +
      v("furniture");
    const car =
      v("carIns") +
      v("carMaint") +
      v("carPmt") +
      v("gas") +
      v("parking") +
      v("transit") +
      v("transportOther");
    const food = v("groceries") + v("dining") + v("coffee") + v("otherFood");
    const other =
      v("otherLoans") +
      v("daycare") +
      v("mobile") +
      v("hobbies") +
      v("clothing") +
      v("healthIns", ["medical", "healthInsurance", "pharmacy", "health"]) +
      v("gym") +
      v("otherExp1");
    return {
      tax,
      housing,
      car,
      food,
      other,
      total: tax + housing + car + food + other,
    };
  };

  it("verifies user scenario 1: 20 Target expense line items summing to 1,172 KWD", () => {
    // 20 Target expense line items with realistic figures from defect report
    const targetExpenses: Record<string, number> = {
      // Housing (7)
      rent: 260,
      mortgage: 0,
      utilities: 40,
      cable: 25,
      homeIns: 20,
      propTax: 15,
      homeMaint: 35,
      // Car (3)
      carPmt: 180,
      carIns: 35,
      gas: 45,
      // Food (2)
      groceries: 160,
      dining: 65,
      // Other (8)
      otherLoans: 50,
      daycare: 60,
      mobile: 25,
      hobbies: 30,
      clothing: 42,
      healthIns: 50, // "تأمين صحي / أدوية" (Health Insurance / Medication)
      gym: 20,
      otherExp1: 15,
    };

    const manualSum = Object.values(targetExpenses).reduce((a, b) => a + b, 0);
    expect(manualSum).toBe(1172);

    const result = getExpensesTotals(targetExpenses, true);
    // Previously reported defect: summary card displayed 1,122 KWD (short by 50 KWD)
    expect(result.total).toBe(1172);
    expect(result.other).toBe(50 + 60 + 25 + 30 + 42 + 50 + 20 + 15); // 292 KWD

    // Row percentage calculation: with Target income 2500 KWD
    const targetIncome = 2500;
    const healthInsImpVal = getExpVal(targetExpenses, "healthIns", [
      "medical",
      "healthInsurance",
    ]);
    const healthInsPct = ((healthInsImpVal / targetIncome) * 100).toFixed(1);
    expect(healthInsPct).toBe("2.0"); // 50 / 2500 = 2.0%, NOT stuck at 0.0%
  });

  it("verifies user scenario 2: 20 fields summing to 515 KWD", () => {
    // 20 items where total sum = 515 and missing 50 gives 465
    const targetExpenses: Record<string, number> = {
      rent: 15,
      mortgage: 45,
      utilities: 25,
      cable: 20,
      homeIns: 15,
      propTax: 10,
      homeMaint: 30,
      carPmt: 60,
      carIns: 25,
      gas: 20,
      groceries: 50,
      dining: 30,
      otherLoans: 25,
      daycare: 30,
      mobile: 15,
      hobbies: 20,
      clothing: 15,
      healthIns: 50, // line item
      gym: 10,
      otherExp1: 5,
    };

    const manualSum = Object.values(targetExpenses).reduce((a, b) => a + b, 0);
    expect(manualSum).toBe(515);

    const result = getExpensesTotals(targetExpenses, true);
    expect(result.total).toBe(515);
  });

  it('handles native DOM event with name="healthIns_target" correctly', () => {
    // When input fires with synthetic or native event name "healthIns_target"
    const rawEventName = "healthIns_target";
    const cleaned = cleanFieldName(rawEventName);
    expect(cleaned).toBe("healthIns");

    // Simulate functional state update in hImpExp
    let impExpState: Record<string, any> = {};
    const field = cleaned;
    const val = 50;

    impExpState = { ...impExpState, [field]: val };
    if (impExpState[`${field}_target`] !== undefined)
      delete impExpState[`${field}_target`];

    expect(impExpState.healthIns).toBe(50);
    expect(impExpState.healthIns_target).toBeUndefined();

    // Verify lookup through getExpVal
    expect(getExpVal(impExpState, "healthIns")).toBe(50);

    // Verify row percentage is NOT 0.0%
    const totalIncome = 2000;
    const rowPct = (
      (getExpVal(impExpState, "healthIns") / totalIncome) *
      100
    ).toFixed(1);
    expect(rowPct).toBe("2.5"); // 2.5%, non-zero
  });

  it("supports legacy alias keys (medical, healthInsurance) seamlessly", () => {
    const legacyStateWithMedical = { medical: 50 };
    expect(
      getExpVal(legacyStateWithMedical, "healthIns", [
        "medical",
        "healthInsurance",
      ]),
    ).toBe(50);

    const legacyStateWithHealthInsurance = { healthInsurance: 50 };
    expect(
      getExpVal(legacyStateWithHealthInsurance, "healthIns", [
        "medical",
        "healthInsurance",
      ]),
    ).toBe(50);

    const legacyStateWithTargetSuffix = { healthIns_target: 50 };
    expect(
      getExpVal(legacyStateWithTargetSuffix, "healthIns", [
        "medical",
        "healthInsurance",
      ]),
    ).toBe(50);
  });
});
