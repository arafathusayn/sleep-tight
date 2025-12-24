import type { Duration } from "@/schema";
import type { DurationString } from "@/types";
import { DurationSchema } from "@/schema";

export interface SleepOptions {
  signal?: AbortSignal;
}

function getAbortError(signal: AbortSignal): Error {
  if (signal.reason instanceof Error) {
    return signal.reason;
  }
  return new DOMException("Sleep aborted", "AbortError");
}

export function sleep(
  duration: Duration,
  options?: SleepOptions,
): Promise<void>;
export function sleep<const S extends string>(
  literal: DurationString<S>,
  options?: SleepOptions,
): Promise<void>;
export function sleep(
  input: Duration | string,
  options?: SleepOptions,
): Promise<void> {
  const milliseconds =
    typeof input === "number" ? input : DurationSchema.parse(input);

  return new Promise((resolve, reject) => {
    const signal = options?.signal;

    // Check if already aborted
    if (signal?.aborted === true) {
      reject(getAbortError(signal));
      return;
    }

    let onAbort: (() => void) | undefined;

    const cleanup = (): void => {
      if (onAbort !== undefined && signal !== undefined) {
        signal.removeEventListener("abort", onAbort);
      }
    };

    const timeoutId = setTimeout(() => {
      cleanup();
      resolve();
    }, milliseconds);

    // Set up abort listener if signal provided
    if (signal !== undefined) {
      onAbort = (): void => {
        clearTimeout(timeoutId);
        cleanup();
        reject(getAbortError(signal));
      };

      signal.addEventListener("abort", onAbort);
    }
  });
}
