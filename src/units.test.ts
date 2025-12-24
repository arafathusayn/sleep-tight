import { test, expect, describe } from "bun:test";
import fc from "fast-check";
import { UNITS, isUnit } from "@/units";

const VALID_UNITS = ["ms", "s", "m", "h"] as const;

describe("UNITS", () => {
  test("has correct millisecond multiplier", () => {
    expect(UNITS.ms).toBe(1);
  });

  test("has correct second multiplier", () => {
    expect(UNITS.s).toBe(1000);
  });

  test("has correct minute multiplier", () => {
    expect(UNITS.m).toBe(60000);
  });

  test("has correct hour multiplier", () => {
    expect(UNITS.h).toBe(3600000);
  });

  test("has exactly 4 units", () => {
    expect(Object.keys(UNITS)).toHaveLength(4);
  });

  test("unit multipliers are mathematically consistent", () => {
    expect<number>(UNITS.s).toBe(UNITS.ms * 1000);
    expect<number>(UNITS.m).toBe(UNITS.s * 60);
    expect<number>(UNITS.h).toBe(UNITS.m * 60);
  });
});

describe("isUnit() - property tests", () => {
  test("returns true for all valid units", () => {
    fc.assert(
      fc.property(fc.constantFrom(...VALID_UNITS), (unit) => {
        expect(isUnit(unit)).toBe(true);
      }),
    );
  });

  test("returns false for any arbitrary string not in valid units", () => {
    const validUnitSet = new Set<string>(VALID_UNITS);
    fc.assert(
      fc.property(
        fc.string().filter((s) => !validUnitSet.has(s)),
        (s) => {
          expect(isUnit(s)).toBe(false);
        },
      ),
    );
  });

  test("returns false for uppercase variants of valid units", () => {
    fc.assert(
      fc.property(fc.constantFrom(...VALID_UNITS), (unit) => {
        expect(isUnit(unit.toUpperCase())).toBe(false);
      }),
    );
  });

  test("returns false for numbers", () => {
    fc.assert(
      fc.property(fc.double({ noNaN: true }), (n) => {
        expect(isUnit(n)).toBe(false);
      }),
    );
  });

  test("returns false for objects", () => {
    fc.assert(
      fc.property(fc.object(), (obj) => {
        expect(isUnit(obj)).toBe(false);
      }),
    );
  });

  test("returns false for arrays", () => {
    fc.assert(
      fc.property(fc.array(fc.anything()), (arr) => {
        expect(isUnit(arr)).toBe(false);
      }),
    );
  });

  test("returns false for booleans", () => {
    fc.assert(
      fc.property(fc.boolean(), (b) => {
        expect(isUnit(b)).toBe(false);
      }),
    );
  });

  test("returns false for null and undefined", () => {
    expect(isUnit(null)).toBe(false);
    expect(isUnit(undefined)).toBe(false);
  });
});

describe("isUnit() - specific cases", () => {
  test("rejects common time unit full words", () => {
    const fullWords = [
      "sec",
      "second",
      "seconds",
      "min",
      "minute",
      "minutes",
      "hr",
      "hour",
      "hours",
      "millisecond",
      "milliseconds",
    ];
    for (const word of fullWords) {
      expect(isUnit(word)).toBe(false);
    }
  });

  test("rejects unsupported time units", () => {
    expect(isUnit("d")).toBe(false);
    expect(isUnit("w")).toBe(false);
    expect(isUnit("y")).toBe(false);
  });
});
