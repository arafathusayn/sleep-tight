import { test, expect, describe } from "bun:test";
import fc from "fast-check";
import safeRegex from "safe-regex2";
import { DurationSchema, DURATION_REGEX } from "@/schema";
import { UNITS } from "@/units";

describe("DurationSchema", () => {
  describe("number input - property tests", () => {
    test("accepts any positive number", () => {
      fc.assert(
        fc.property(fc.double({ min: 0.0001, noNaN: true }), (n) => {
          if (n > 0 && Number.isFinite(n)) {
            expect<number>(DurationSchema.parse(n)).toBe(n);
          }
        }),
      );
    });

    test("rejects zero", () => {
      expect(() => DurationSchema.parse(0)).toThrow("positive");
    });

    test("rejects any negative number", () => {
      fc.assert(
        fc.property(fc.double({ max: -0.0001, noNaN: true }), (n) => {
          if (n < 0 && Number.isFinite(n)) {
            expect(() => DurationSchema.parse(n)).toThrow("positive");
          }
        }),
      );
    });

    test("rejects Infinity and -Infinity", () => {
      expect(() => DurationSchema.parse(Infinity)).toThrow();
      expect(() => DurationSchema.parse(-Infinity)).toThrow();
    });

    test("rejects NaN", () => {
      expect(() => DurationSchema.parse(NaN)).toThrow();
    });
  });

  describe("string input - property tests", () => {
    const validUnits = ["ms", "s", "m", "h"] as const;

    test("parses integer with any valid unit correctly", () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 1_000_000 }),
          fc.constantFrom(...validUnits),
          (n, unit) => {
            const input = String(n) + unit;
            const expected = n * UNITS[unit];
            expect<number>(DurationSchema.parse(input)).toBe(expected);
          },
        ),
      );
    });

    test("parses decimal with any valid unit correctly", () => {
      fc.assert(
        fc.property(
          fc.double({ min: 0.001, max: 1_000_000, noNaN: true }),
          fc.constantFrom(...validUnits),
          (n, unit) => {
            if (!Number.isFinite(n)) return;
            const input = String(n) + unit;
            const expected = n * UNITS[unit];
            const result = DurationSchema.parse(input);
            expect(Math.abs(result - expected)).toBeLessThan(0.0001);
          },
        ),
      );
    });

    test("whitespace between number and unit does not affect result", () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 10000 }),
          fc.constantFrom(...validUnits),
          fc.array(fc.constantFrom(" ", "\t"), { minLength: 0, maxLength: 5 }),
          (n, unit, wsArr) => {
            const ws = wsArr.join("");
            const withoutWs = DurationSchema.parse(String(n) + unit);
            const withWs = DurationSchema.parse(String(n) + ws + unit);
            expect<number>(withWs).toBe(withoutWs);
          },
        ),
      );
    });

    test("rejects zero with any unit", () => {
      fc.assert(
        fc.property(fc.constantFrom(...validUnits), (unit) => {
          expect(() => DurationSchema.parse("0" + unit)).toThrow("positive");
        }),
      );
    });
  });

  describe("invalid string input - property tests", () => {
    test("rejects strings without valid unit suffix", () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 1000 }),
          fc
            .string({ minLength: 1, maxLength: 5 })
            .filter(
              (s) =>
                !["ms", "s", "m", "h"].includes(s) && /^[a-zA-Z]+$/.test(s),
            ),
          (n, invalidUnit) => {
            expect(() => DurationSchema.parse(String(n) + invalidUnit)).toThrow(
              "Invalid duration",
            );
          },
        ),
      );
    });

    test("rejects number-only strings", () => {
      fc.assert(
        fc.property(fc.integer({ min: 0, max: 10000 }), (n) => {
          expect(() => DurationSchema.parse(String(n))).toThrow(
            "Invalid duration",
          );
        }),
      );
    });

    test("rejects strings with leading whitespace", () => {
      fc.assert(
        fc.property(
          fc.array(fc.constantFrom(" ", "\t"), { minLength: 1, maxLength: 3 }),
          fc.integer({ min: 1, max: 1000 }),
          fc.constantFrom("ms", "s", "m", "h"),
          (wsArr, n, unit) => {
            const ws = wsArr.join("");
            expect(() => DurationSchema.parse(ws + String(n) + unit)).toThrow(
              "Invalid duration",
            );
          },
        ),
      );
    });

    test("rejects strings with trailing whitespace", () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 1000 }),
          fc.constantFrom("ms", "s", "m", "h"),
          fc.array(fc.constantFrom(" ", "\t"), { minLength: 1, maxLength: 3 }),
          (n, unit, wsArr) => {
            const ws = wsArr.join("");
            expect(() => DurationSchema.parse(String(n) + unit + ws)).toThrow(
              "Invalid duration",
            );
          },
        ),
      );
    });

    test("rejects empty and whitespace-only strings", () => {
      fc.assert(
        fc.property(
          fc.array(fc.constantFrom(" ", "\t", "\n"), {
            minLength: 0,
            maxLength: 5,
          }),
          (wsArr) => {
            const ws = wsArr.join("");
            expect(() => DurationSchema.parse(ws)).toThrow("Invalid duration");
          },
        ),
      );
    });

    test("rejects uppercase units", () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 1000 }),
          fc.constantFrom("MS", "S", "M", "H"),
          (n, unit) => {
            expect(() => DurationSchema.parse(String(n) + unit)).toThrow(
              "Invalid duration",
            );
          },
        ),
      );
    });

    test("rejects negative duration strings", () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 1000 }),
          fc.constantFrom("ms", "s", "m", "h"),
          (n, unit) => {
            expect(() => DurationSchema.parse("-" + String(n) + unit)).toThrow(
              "Invalid duration",
            );
          },
        ),
      );
    });
  });

  describe("edge cases", () => {
    test("handles leading zeros in string", () => {
      expect<number>(DurationSchema.parse("01s")).toBe(1000);
      expect<number>(DurationSchema.parse("001s")).toBe(1000);
      expect<number>(DurationSchema.parse("00100ms")).toBe(100);
    });

    test("handles trailing zeros in decimals", () => {
      expect<number>(DurationSchema.parse("1.0s")).toBe(1000);
      expect<number>(DurationSchema.parse("1.00s")).toBe(1000);
      expect<number>(DurationSchema.parse("1.500s")).toBe(1500);
    });

    test("rejects malformed decimals", () => {
      expect(() => DurationSchema.parse(".5s")).toThrow("Invalid duration");
      expect(() => DurationSchema.parse("5.s")).toThrow("Invalid duration");
      expect(() => DurationSchema.parse("1.2.3s")).toThrow("Invalid duration");
      expect(() => DurationSchema.parse("1..5s")).toThrow("Invalid duration");
    });

    test("rejects scientific notation", () => {
      expect(() => DurationSchema.parse("1e3s")).toThrow("Invalid duration");
      expect(() => DurationSchema.parse("1E3s")).toThrow("Invalid duration");
    });

    test("rejects special characters", () => {
      expect(() => DurationSchema.parse("+10s")).toThrow("Invalid duration");
      expect(() => DurationSchema.parse("10,000ms")).toThrow(
        "Invalid duration",
      );
      expect(() => DurationSchema.parse("1_000ms")).toThrow("Invalid duration");
    });

    test("rejects unit before number", () => {
      expect(() => DurationSchema.parse("s10")).toThrow("Invalid duration");
      expect(() => DurationSchema.parse("ms100")).toThrow("Invalid duration");
    });

    test("rejects unicode", () => {
      expect(() => DurationSchema.parse("10秒")).toThrow("Invalid duration");
      expect(() => DurationSchema.parse("１０s")).toThrow("Invalid duration");
    });

    test("boundary values", () => {
      expect<number>(DurationSchema.parse(Number.MIN_VALUE)).toBe(
        Number.MIN_VALUE,
      );
      expect<number>(DurationSchema.parse(Number.MAX_SAFE_INTEGER)).toBe(
        Number.MAX_SAFE_INTEGER,
      );
    });
  });

  describe("regex safety (ReDoS protection)", () => {
    test("DURATION_REGEX is safe from ReDoS", () => {
      expect(safeRegex(DURATION_REGEX)).toBe(true);
    });

    test("handles pathological inputs quickly", () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1000, max: 10000 }),
          fc.constantFrom("a", "x", "1", "."),
          (len, char) => {
            const input = char.repeat(len);
            const start = Date.now();
            try {
              DurationSchema.parse(input);
            } catch {
              // Expected to throw for invalid inputs
            }
            const elapsed = Date.now() - start;
            expect(elapsed).toBeLessThan(100);
          },
        ),
      );
    });

    test("handles long valid inputs quickly", () => {
      const longDigits = "1".repeat(100) + "ms";
      const start = Date.now();
      expect<number>(DurationSchema.parse(longDigits)).toBeGreaterThan(0);
      expect(Date.now() - start).toBeLessThan(100);
    });

    test("handles long whitespace quickly", () => {
      const longWhitespace = "10" + " ".repeat(10000) + "s";
      const start = Date.now();
      expect<number>(DurationSchema.parse(longWhitespace)).toBe(10000);
      expect(Date.now() - start).toBeLessThan(100);
    });
  });

  describe("metamorphic relations", () => {
    const validUnits = ["ms", "s", "m", "h"] as const;

    test("scaling: doubling input doubles output", () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 500 }),
          fc.constantFrom(...validUnits),
          (n, unit) => {
            const single = DurationSchema.parse(String(n) + unit);
            const double = DurationSchema.parse(String(n * 2) + unit);
            expect<number>(double).toBe(single * 2);
          },
        ),
      );
    });

    test("scaling: halving input halves output", () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 2, max: 1000 }).filter((n) => n % 2 === 0),
          fc.constantFrom(...validUnits),
          (n, unit) => {
            const full = DurationSchema.parse(String(n) + unit);
            const half = DurationSchema.parse(String(n / 2) + unit);
            expect<number>(half).toBe(full / 2);
          },
        ),
      );
    });

    test("unit equivalence: 1000ms = 1s", () => {
      fc.assert(
        fc.property(fc.integer({ min: 1, max: 1000 }), (n) => {
          const inMs = DurationSchema.parse(String(n * 1000) + "ms");
          const inS = DurationSchema.parse(String(n) + "s");
          expect<number>(inMs).toBe(inS);
        }),
      );
    });

    test("unit equivalence: 60s = 1m", () => {
      fc.assert(
        fc.property(fc.integer({ min: 1, max: 100 }), (n) => {
          const inS = DurationSchema.parse(String(n * 60) + "s");
          const inM = DurationSchema.parse(String(n) + "m");
          expect<number>(inS).toBe(inM);
        }),
      );
    });

    test("unit equivalence: 60m = 1h", () => {
      fc.assert(
        fc.property(fc.integer({ min: 1, max: 100 }), (n) => {
          const inM = DurationSchema.parse(String(n * 60) + "m");
          const inH = DurationSchema.parse(String(n) + "h");
          expect<number>(inM).toBe(inH);
        }),
      );
    });

    test("additive: parse(a) + parse(b) for same unit", () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 500 }),
          fc.integer({ min: 1, max: 500 }),
          fc.constantFrom(...validUnits),
          (a, b, unit) => {
            const sumParsed = DurationSchema.parse(String(a + b) + unit);
            const parsedSum =
              DurationSchema.parse(String(a) + unit) +
              DurationSchema.parse(String(b) + unit);
            expect<number>(sumParsed).toBe(parsedSum);
          },
        ),
      );
    });

    test("whitespace invariance: result unchanged by internal whitespace", () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 10000 }),
          fc.constantFrom(...validUnits),
          fc.array(fc.constantFrom(" ", "\t"), { minLength: 0, maxLength: 5 }),
          (n, unit, wsArr) => {
            const ws = wsArr.join("");
            const without = DurationSchema.parse(String(n) + unit);
            const withWs = DurationSchema.parse(String(n) + ws + unit);
            expect<number>(withWs).toBe(without);
          },
        ),
      );
    });
  });

  describe("safeParse", () => {
    test("returns success for valid input", () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 10000 }),
          fc.constantFrom("ms", "s", "m", "h"),
          (n, unit) => {
            const result = DurationSchema.safeParse(String(n) + unit);
            expect(result.success).toBe(true);
          },
        ),
      );
    });

    test("returns failure for invalid input", () => {
      fc.assert(
        fc.property(fc.string({ minLength: 1, maxLength: 10 }), (s) => {
          // Skip strings that might accidentally be valid
          if (/^\d+(\.\d+)?\s*(ms|s|m|h)$/.test(s)) return;
          const result = DurationSchema.safeParse(s);
          expect(result.success).toBe(false);
        }),
      );
    });
  });
});
