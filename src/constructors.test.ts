import { test, expect, describe } from "bun:test";
import fc from "fast-check";
import { ms, sec, min, hr } from "@/constructors";
import { UNITS } from "@/units";
import { DurationSchema } from "@/schema";

describe("constructors - property tests", () => {
  describe("ms()", () => {
    test("returns input unchanged for any positive number", () => {
      fc.assert(
        fc.property(fc.double({ min: 0.0001, noNaN: true }), (n) => {
          if (n > 0 && Number.isFinite(n)) {
            expect<number>(ms(n)).toBe(n);
          }
        }),
      );
    });

    test("rejects zero", () => {
      expect(() => ms(0)).toThrow("positive");
    });

    test("rejects any negative number", () => {
      fc.assert(
        fc.property(fc.double({ max: -0.0001, noNaN: true }), (n) => {
          if (n < 0 && Number.isFinite(n)) {
            expect(() => ms(n)).toThrow("positive");
          }
        }),
      );
    });

    test("rejects non-finite values", () => {
      expect(() => ms(Infinity)).toThrow();
      expect(() => ms(-Infinity)).toThrow();
      expect(() => ms(NaN)).toThrow();
    });
  });

  describe("sec()", () => {
    test("multiplies by 1000 for any positive number", () => {
      fc.assert(
        fc.property(
          fc.double({ min: 0.001, max: 1_000_000, noNaN: true }),
          (n) => {
            if (n > 0 && Number.isFinite(n)) {
              expect<number>(sec(n)).toBe(n * UNITS.s);
            }
          },
        ),
      );
    });

    test("rejects zero", () => {
      expect(() => sec(0)).toThrow("positive");
    });

    test("rejects any negative number", () => {
      fc.assert(
        fc.property(
          fc.double({ min: -1_000_000, max: -0.001, noNaN: true }),
          (n) => {
            if (n < 0 && Number.isFinite(n)) {
              expect(() => sec(n)).toThrow("positive");
            }
          },
        ),
      );
    });

    test("rejects non-finite values", () => {
      expect(() => sec(Infinity)).toThrow();
      expect(() => sec(-Infinity)).toThrow();
      expect(() => sec(NaN)).toThrow();
    });
  });

  describe("min()", () => {
    test("multiplies by 60000 for any positive number", () => {
      fc.assert(
        fc.property(
          fc.double({ min: 0.001, max: 100_000, noNaN: true }),
          (n) => {
            if (n > 0 && Number.isFinite(n)) {
              expect<number>(min(n)).toBe(n * UNITS.m);
            }
          },
        ),
      );
    });

    test("rejects zero", () => {
      expect(() => min(0)).toThrow("positive");
    });

    test("rejects any negative number", () => {
      fc.assert(
        fc.property(
          fc.double({ min: -100_000, max: -0.001, noNaN: true }),
          (n) => {
            if (n < 0 && Number.isFinite(n)) {
              expect(() => min(n)).toThrow("positive");
            }
          },
        ),
      );
    });

    test("rejects non-finite values", () => {
      expect(() => min(Infinity)).toThrow();
      expect(() => min(-Infinity)).toThrow();
      expect(() => min(NaN)).toThrow();
    });
  });

  describe("hr()", () => {
    test("multiplies by 3600000 for any positive number", () => {
      fc.assert(
        fc.property(
          fc.double({ min: 0.001, max: 10_000, noNaN: true }),
          (n) => {
            if (n > 0 && Number.isFinite(n)) {
              expect<number>(hr(n)).toBe(n * UNITS.h);
            }
          },
        ),
      );
    });

    test("rejects zero", () => {
      expect(() => hr(0)).toThrow("positive");
    });

    test("rejects any negative number", () => {
      fc.assert(
        fc.property(
          fc.double({ min: -10_000, max: -0.001, noNaN: true }),
          (n) => {
            if (n < 0 && Number.isFinite(n)) {
              expect(() => hr(n)).toThrow("positive");
            }
          },
        ),
      );
    });

    test("rejects non-finite values", () => {
      expect(() => hr(Infinity)).toThrow();
      expect(() => hr(-Infinity)).toThrow();
      expect(() => hr(NaN)).toThrow();
    });
  });
});

describe("constructor consistency - property tests", () => {
  test("ms(n) equals n", () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 1_000_000 }), (n) => {
        expect<number>(ms(n)).toBe(n);
      }),
    );
  });

  test("sec(n) equals ms(n * 1000)", () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 1_000_000 }), (n) => {
        expect<number>(sec(n)).toBe(ms(n * UNITS.s));
      }),
    );
  });

  test("min(n) equals sec(n * 60)", () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 10_000 }), (n) => {
        expect<number>(min(n)).toBe(sec(n * 60));
      }),
    );
  });

  test("hr(n) equals min(n * 60)", () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 1000 }), (n) => {
        expect<number>(hr(n)).toBe(min(n * 60));
      }),
    );
  });

  test("all constructors return branded Duration type", () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 1000 }), (n) => {
        expect(DurationSchema.safeParse(ms(n)).success).toBe(true);
        expect(DurationSchema.safeParse(sec(n)).success).toBe(true);
        expect(DurationSchema.safeParse(min(n)).success).toBe(true);
        expect(DurationSchema.safeParse(hr(n)).success).toBe(true);
      }),
    );
  });
});

describe("constructor edge cases", () => {
  test("boundary values", () => {
    expect<number>(ms(Number.MIN_VALUE)).toBe(Number.MIN_VALUE);
    expect<number>(ms(Number.MAX_SAFE_INTEGER)).toBe(Number.MAX_SAFE_INTEGER);
  });

  test("very small decimals", () => {
    expect<number>(ms(0.001)).toBe(0.001);
    expect<number>(sec(0.001)).toBe(1);
    expect<number>(min(0.001)).toBe(60);
    expect<number>(hr(0.001)).toBe(3600);
  });
});
