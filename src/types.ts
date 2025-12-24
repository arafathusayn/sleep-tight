import type { Unit } from "@/units";

type Digit = "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9";

export type DurationString<T extends string = string> =
  T extends `${Digit}${string}${Unit}`
    ? T
    : T extends `${Digit}${Unit}`
      ? T
      : never;
