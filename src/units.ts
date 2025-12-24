export const UNITS = { ms: 1, s: 1_000, m: 60_000, h: 3_600_000 } as const;

export type Unit = keyof typeof UNITS;

export function isUnit(s: unknown): s is Unit {
  return typeof s === "string" && Object.hasOwn(UNITS, s);
}
