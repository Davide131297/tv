import { createRateLimiter, parseRetryAfterMs } from "../lib/rate-limiter";

function fakeClock() {
  let t = 0;
  return {
    now: () => t,
    sleep: async (ms: number) => {
      t += ms;
    },
  };
}

describe("createRateLimiter", () => {
  it("hält den Mindestabstand von 1 Sekunde zwischen Requests ein", async () => {
    const clock = fakeClock();
    const limiter = createRateLimiter({
      minIntervalMs: 1000,
      maxPerWindow: 30,
      windowMs: 60_000,
      ...clock,
    });

    const times: number[] = [];
    for (let i = 0; i < 5; i++) {
      await limiter.acquire();
      times.push(clock.now());
    }
    expect(times).toEqual([0, 1000, 2000, 3000, 4000]);
  });

  it("erlaubt höchstens 30 Requests pro Minute", async () => {
    const clock = fakeClock();
    const limiter = createRateLimiter({
      minIntervalMs: 1000,
      maxPerWindow: 30,
      windowMs: 60_000,
      ...clock,
    });

    const times: number[] = [];
    for (let i = 0; i < 61; i++) {
      await limiter.acquire();
      times.push(clock.now());
    }

    // In jedem 60-Sekunden-Fenster dürfen höchstens 30 Requests liegen
    for (let i = 30; i < times.length; i++) {
      expect(times[i] - times[i - 30]).toBeGreaterThanOrEqual(60_000);
    }
    // Der 31. Request wartet, bis der erste aus dem Fenster fällt
    expect(times[30]).toBe(60_000);
  });

  it("bearbeitet parallele Aufrufe nacheinander", async () => {
    const clock = fakeClock();
    const limiter = createRateLimiter({
      minIntervalMs: 1000,
      maxPerWindow: 30,
      windowMs: 60_000,
      ...clock,
    });

    const times: number[] = [];
    await Promise.all(
      Array.from({ length: 4 }, () =>
        limiter.acquire().then(() => times.push(clock.now())),
      ),
    );
    expect(times).toEqual([0, 1000, 2000, 3000]);
  });

  it("pausiert nach pauseFor alle weiteren Requests", async () => {
    const clock = fakeClock();
    const limiter = createRateLimiter({
      minIntervalMs: 1000,
      maxPerWindow: 30,
      windowMs: 60_000,
      ...clock,
    });

    await limiter.acquire();
    limiter.pauseFor(30_000);
    await limiter.acquire();
    expect(clock.now()).toBe(30_000);
  });
});

describe("parseRetryAfterMs", () => {
  it("liest Sekunden", () => {
    expect(parseRetryAfterMs("12")).toBe(12_000);
    expect(parseRetryAfterMs(3)).toBe(3000);
  });

  it("liest ein HTTP-Datum", () => {
    const now = Date.parse("2026-12-01T10:00:00Z");
    expect(parseRetryAfterMs("Tue, 01 Dec 2026 10:00:30 GMT", now)).toBe(30_000);
  });

  it("liefert null bei fehlendem oder ungültigem Wert", () => {
    expect(parseRetryAfterMs(undefined)).toBeNull();
    expect(parseRetryAfterMs("")).toBeNull();
    expect(parseRetryAfterMs("bald")).toBeNull();
  });
});
