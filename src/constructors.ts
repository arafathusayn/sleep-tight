import { UNITS } from "@/units";
import { DurationSchema, type Duration } from "@/schema";

export const ms = (n: number): Duration => DurationSchema.parse(n);
export const sec = (n: number): Duration => DurationSchema.parse(n * UNITS.s);
export const min = (n: number): Duration => DurationSchema.parse(n * UNITS.m);
export const hr = (n: number): Duration => DurationSchema.parse(n * UNITS.h);
