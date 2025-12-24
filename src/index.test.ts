import { test, expect, describe } from "bun:test";
import {
  sleep,
  ms,
  sec,
  min,
  hr,
  DurationSchema,
  UNITS,
  isUnit,
} from "@/index";
import type { Duration, DurationString, Unit } from "@/index";

// ─────────────────────────────────────────────────────────────
// Compile-Time Type Tests (type-checked only, never executed)
// ─────────────────────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-unused-vars
function compileTimeTests(): void {
  // ✓ Valid: branded duration
  void sleep(ms(1));
  void sleep(sec(1));
  void sleep(min(1));
  void sleep(hr(1));

  // ✓ Valid: string literals with all units
  void sleep("1ms");
  void sleep("1s");
  void sleep("1m");
  void sleep("1h");

  // ✓ Valid: various digit counts
  void sleep("12s");
  void sleep("123s");
  void sleep("1234s");
  void sleep("12345s");
  void sleep("123456789s");

  // ✓ Valid: decimals
  void sleep("0.1s");
  void sleep("0.01s");
  void sleep("0.001s");
  void sleep("1.5s");
  void sleep("10.25s");
  void sleep("100.999s");

  // ✗ Invalid: raw numbers (not branded Duration)
  // @ts-expect-error -- raw number literal is not assignable to Duration type
  void sleep(1000);
  // @ts-expect-error -- zero literal is not assignable to Duration type
  void sleep(0);

  // ✗ Invalid: missing unit suffix
  // @ts-expect-error -- string without unit suffix is not a valid DurationString
  void sleep("10");
  // @ts-expect-error -- decimal without unit suffix is not a valid DurationString
  void sleep("0.5");

  // ✗ Invalid: wrong unit suffixes
  // @ts-expect-error -- 'x' is not a valid duration unit (only ms/s/m/h)
  void sleep("10x");
  // @ts-expect-error -- 'sec' is not a valid unit, use 's' instead
  void sleep("10sec");
  // @ts-expect-error -- 'min' is not a valid unit, use 'm' instead
  void sleep("10min");
  // @ts-expect-error -- 'hr' is not a valid unit, use 'h' instead
  void sleep("10hr");
  // @ts-expect-error -- 'd' (days) is not a supported duration unit
  void sleep("10d");
  // @ts-expect-error -- 'w' (weeks) is not a supported duration unit
  void sleep("10w");
  // @ts-expect-error -- uppercase 'MS' is not valid, units are case-sensitive
  void sleep("10MS");
  // @ts-expect-error -- uppercase 'S' is not valid, units are case-sensitive
  void sleep("10S");

  // ✗ Invalid: negative values
  // @ts-expect-error -- negative numbers are not valid duration strings
  void sleep("-1s");
  // @ts-expect-error -- negative decimals are not valid duration strings
  void sleep("-0.5s");

  // ✗ Invalid: empty string
  // @ts-expect-error -- empty string is not a valid DurationString
  void sleep("");

  // Type inference checks
  const _duration: Duration = ms(100);
  const _unit: Unit = "ms";
  const _durationString: DurationString<"10s"> = "10s";
}

// ─────────────────────────────────────────────────────────────
// Public API Export Tests
// ─────────────────────────────────────────────────────────────

describe("public API exports", () => {
  test("exports all expected functions and values", () => {
    expect(typeof ms).toBe("function");
    expect(typeof sec).toBe("function");
    expect(typeof min).toBe("function");
    expect(typeof hr).toBe("function");
    expect(typeof sleep).toBe("function");
    expect(typeof isUnit).toBe("function");
    expect(typeof DurationSchema.parse).toBe("function");
    expect(typeof DurationSchema.safeParse).toBe("function");
    expect(UNITS).toEqual({ ms: 1, s: 1000, m: 60000, h: 3600000 });
  });
});
