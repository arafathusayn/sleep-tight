import { z } from "zod";
import { UNITS, isUnit } from "@/units";

// Using alternation instead of optional group to avoid nested quantifiers (ReDoS-safe)
export const DURATION_REGEX = /^(?<value>\d+\.\d+|\d+)\s*(?<unit>ms|s|m|h)$/;

function parseMatch(s: string): number | undefined {
  const result = DURATION_REGEX.exec(s);
  const groups = result?.groups;
  if (!groups || typeof groups.value !== "string" || !isUnit(groups.unit)) {
    return undefined;
  }
  return parseFloat(groups.value) * UNITS[groups.unit];
}

export const DurationSchema = z
  .union([
    z.number(),
    z.string().transform((s, ctx) => {
      const result = parseMatch(s);
      if (result === undefined) {
        ctx.addIssue({ code: "custom", message: `Invalid duration: "${s}"` });
        return z.NEVER;
      }
      return result;
    }),
  ])
  .pipe(z.number().positive("Duration must be positive"))
  .brand<"Duration">();

export type Duration = z.infer<typeof DurationSchema>;
