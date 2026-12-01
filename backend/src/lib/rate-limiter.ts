/**
 * Einfacher Rate-Limiter für eine externe API, die mehrere Grenzen gleichzeitig hat
 * (z. B. abgeordnetenwatch: höchstens 1 Request pro Sekunde UND 30 Requests pro Minute).
 *
 * - Aufrufe von `acquire()` werden strikt nacheinander abgearbeitet, auch wenn mehrere
 *   Crawler parallel Politiker prüfen.
 * - `minIntervalMs`: Mindestabstand zwischen zwei Requests.
 * - `maxPerWindow` / `windowMs`: Gleitendes Fenster (z. B. 30 Requests in 60 s).
 * - `pauseFor(ms)`: Nach einem HTTP 429 (Retry-After) alle weiteren Requests anhalten.
 */
export interface RateLimiterOptions {
  minIntervalMs: number;
  maxPerWindow: number;
  windowMs: number;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
}

export interface RateLimiter {
  acquire(): Promise<void>;
  pauseFor(ms: number): void;
}

const defaultSleep = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

export function createRateLimiter(options: RateLimiterOptions): RateLimiter {
  const now = options.now ?? Date.now;
  const sleep = options.sleep ?? defaultSleep;
  const recent: number[] = []; // Zeitpunkte der letzten Requests (aufsteigend)
  let pausedUntil = 0;
  let queue: Promise<void> = Promise.resolve();

  function computeWait(t: number): number {
    while (recent.length > 0 && recent[0] <= t - options.windowMs) {
      recent.shift();
    }
    let wait = Math.max(0, pausedUntil - t);
    const last = recent[recent.length - 1];
    if (last !== undefined) {
      wait = Math.max(wait, last + options.minIntervalMs - t);
    }
    if (recent.length >= options.maxPerWindow) {
      const oldestInWindow = recent[recent.length - options.maxPerWindow];
      wait = Math.max(wait, oldestInWindow + options.windowMs - t);
    }
    return wait;
  }

  async function takeSlot(): Promise<void> {
    // Schleife, weil sich pausedUntil während des Wartens ändern kann
    for (;;) {
      const wait = computeWait(now());
      if (wait <= 0) break;
      await sleep(wait);
    }
    recent.push(now());
  }

  return {
    acquire() {
      const slot = queue.then(takeSlot);
      queue = slot.catch(() => undefined);
      return slot;
    },
    pauseFor(ms: number) {
      pausedUntil = Math.max(pausedUntil, now() + ms);
    },
  };
}

/**
 * Liest den Retry-After-Header (Sekunden oder HTTP-Datum) und liefert Millisekunden.
 */
export function parseRetryAfterMs(
  value: string | number | undefined | null,
  nowMs: number = Date.now(),
): number | null {
  if (value === undefined || value === null || value === "") return null;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
  const date = Date.parse(String(value));
  if (Number.isNaN(date)) return null;
  return Math.max(0, date - nowMs);
}
