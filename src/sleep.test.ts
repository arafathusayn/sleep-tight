import { test, expect, describe } from "bun:test";
import fc from "fast-check";
import { sleep } from "@/sleep";
import { ms } from "@/constructors";

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) => {
      setTimeout(() => {
        reject(new Error("Test timeout"));
      }, timeoutMs);
    }),
  ]);
}

describe("sleep() - property tests", () => {
  test("always returns a Promise for valid Duration", () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 100 }), (n) => {
        expect(sleep(ms(n))).toBeInstanceOf(Promise);
      }),
    );
  });

  test("accepts string duration literals", () => {
    expect(sleep("1ms")).toBeInstanceOf(Promise);
    expect(sleep("10s")).toBeInstanceOf(Promise);
    expect(sleep("1m")).toBeInstanceOf(Promise);
    expect(sleep("1h")).toBeInstanceOf(Promise);
    expect(sleep("10 ms")).toBeInstanceOf(Promise);
  });
});

describe("sleep() - timing", () => {
  test("resolves after approximately the specified time", async () => {
    const start = Date.now();
    await withTimeout(sleep(ms(10)), 100);
    const elapsed = Date.now() - start;
    expect(elapsed).toBeGreaterThanOrEqual(9);
  });

  test("sequential sleeps accumulate", async () => {
    const start = Date.now();
    await withTimeout(sleep(ms(5)), 100);
    await withTimeout(sleep(ms(5)), 100);
    await withTimeout(sleep(ms(5)), 100);
    const elapsed = Date.now() - start;
    expect(elapsed).toBeGreaterThanOrEqual(14);
  });

  test("parallel sleeps run concurrently", async () => {
    const start = Date.now();
    await withTimeout(
      Promise.all([sleep(ms(10)), sleep(ms(10)), sleep(ms(10))]),
      100,
    );
    const elapsed = Date.now() - start;
    expect(elapsed).toBeLessThan(50);
    expect(elapsed).toBeGreaterThanOrEqual(9);
  });
});

describe("sleep() - abort with signal", () => {
  test("rejects immediately when signal is already aborted", async () => {
    const controller = new AbortController();
    controller.abort();

    const start = Date.now();
    let rejected = false;
    try {
      await sleep(ms(100), { signal: controller.signal });
    } catch (error) {
      rejected = true;
      expect(error).toBeInstanceOf(Error);
      if (error instanceof Error) {
        expect(error.message).toContain("aborted");
      }
    }
    expect(rejected).toBe(true);
    const elapsed = Date.now() - start;
    expect(elapsed).toBeLessThan(50);
  });

  test("rejects when signal is aborted during sleep", async () => {
    const controller = new AbortController();

    const start = Date.now();
    const sleepPromise = sleep(ms(100), { signal: controller.signal });

    // Abort after 10ms
    setTimeout(() => {
      controller.abort();
    }, 10);

    let rejected = false;
    try {
      await sleepPromise;
    } catch (error) {
      rejected = true;
      expect(error).toBeInstanceOf(Error);
      if (error instanceof Error) {
        expect(error.message).toContain("aborted");
      }
    }
    expect(rejected).toBe(true);
    const elapsed = Date.now() - start;
    expect(elapsed).toBeLessThan(100);
    expect(elapsed).toBeGreaterThanOrEqual(9);
  });

  test("resolves normally when signal is not aborted", async () => {
    const controller = new AbortController();

    const start = Date.now();
    await sleep(ms(10), { signal: controller.signal });
    const elapsed = Date.now() - start;
    expect(elapsed).toBeGreaterThanOrEqual(9);
  });

  test("rejects with AbortError name", async () => {
    const controller = new AbortController();
    controller.abort();

    try {
      await sleep(ms(100), { signal: controller.signal });
      expect(true).toBe(false); // Should not reach here
    } catch (error) {
      expect(error).toBeInstanceOf(Error);
      if (error instanceof Error) {
        expect(error.name).toBe("AbortError");
      }
    }
  });

  test("can abort multiple concurrent sleeps with same controller", async () => {
    const controller = new AbortController();

    const promises = [
      sleep(ms(100), { signal: controller.signal }),
      sleep(ms(100), { signal: controller.signal }),
      sleep(ms(100), { signal: controller.signal }),
    ];

    setTimeout(() => {
      controller.abort();
    }, 10);

    const results = await Promise.allSettled(promises);
    for (const result of results) {
      expect(result.status).toBe("rejected");
    }
  });

  test("uses custom abort reason when provided", async () => {
    const controller = new AbortController();
    const customReason = new Error("Custom abort reason");
    controller.abort(customReason);

    try {
      await sleep(ms(100), { signal: controller.signal });
      expect(true).toBe(false);
    } catch (error) {
      expect(error).toBe(customReason);
    }
  });

  test("uses default AbortError when reason is not an Error", async () => {
    const controller = new AbortController();
    controller.abort("string reason"); // Non-Error reason

    try {
      await sleep(ms(100), { signal: controller.signal });
      expect(true).toBe(false);
    } catch (error) {
      expect(error).toBeInstanceOf(Error);
      if (error instanceof Error) {
        expect(error.name).toBe("AbortError");
        expect(error.message).toContain("aborted");
      }
    }
  });

  test("without signal option, sleep is not abortable", async () => {
    const start = Date.now();
    await sleep(ms(10));
    const elapsed = Date.now() - start;
    expect(elapsed).toBeGreaterThanOrEqual(9);
  });

  test("cleans up abort listener after normal completion", async () => {
    let addCalled = false;
    let removeCalled = false;

    const controller = new AbortController();
    const signal = controller.signal;

    const originalAdd = signal.addEventListener.bind(signal);
    const originalRemove = signal.removeEventListener.bind(signal);

    Object.defineProperty(signal, "addEventListener", {
      value(
        type: string,
        callback: EventListener,
        options?: AddEventListenerOptions | boolean,
      ) {
        if (type === "abort") addCalled = true;
        originalAdd(type, callback, options);
      },
    });

    Object.defineProperty(signal, "removeEventListener", {
      value(
        type: string,
        callback: EventListener,
        options?: EventListenerOptions | boolean,
      ) {
        if (type === "abort") removeCalled = true;
        originalRemove(type, callback, options);
      },
    });

    await sleep(ms(5), { signal });

    // Listener should be added and then removed after normal completion
    expect(addCalled).toBe(true);
    expect(removeCalled).toBe(true);
  });

  test("cleans up abort listener after abort", async () => {
    let addCalled = false;
    let removeCalled = false;

    const controller = new AbortController();
    const signal = controller.signal;

    const originalAdd = signal.addEventListener.bind(signal);
    const originalRemove = signal.removeEventListener.bind(signal);

    Object.defineProperty(signal, "addEventListener", {
      value(
        type: string,
        callback: EventListener,
        options?: AddEventListenerOptions | boolean,
      ) {
        if (type === "abort") addCalled = true;
        originalAdd(type, callback, options);
      },
    });

    Object.defineProperty(signal, "removeEventListener", {
      value(
        type: string,
        callback: EventListener,
        options?: EventListenerOptions | boolean,
      ) {
        if (type === "abort") removeCalled = true;
        originalRemove(type, callback, options);
      },
    });

    const sleepPromise = sleep(ms(100), { signal });
    controller.abort();

    try {
      await sleepPromise;
    } catch {
      // Expected
    }

    // Listener should be added and then removed after abort
    expect(addCalled).toBe(true);
    expect(removeCalled).toBe(true);
  });
});

describe("sleep() - abort property tests", () => {
  test("always rejects quickly when pre-aborted", async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 100, max: 10000 }),
        async (duration) => {
          const controller = new AbortController();
          controller.abort();

          const start = Date.now();
          try {
            await sleep(ms(duration), { signal: controller.signal });
          } catch {
            // Expected
          }
          const elapsed = Date.now() - start;
          return elapsed < 50;
        },
      ),
    );
  });
});
