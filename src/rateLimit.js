// Har bir kalit (foydalanuvchi) uchun "token bucket" cheklovchi.
// capacity — ketma-ket ruxsat etilgan so'rovlar, refillPerSec — soniyasiga qancha tiklanadi.
// Xotira o'sib ketmasligi uchun to'lib qolgan (faol bo'lmagan) yozuvlar vaqti-vaqti bilan o'chiriladi.
export function createRateLimiter({ capacity, refillPerSec, now = Date.now, cleanupMs = 60_000 }) {
  const buckets = new Map(); // key → { tokens, last }

  function allow(key) {
    const t = now();
    const b = buckets.get(key) ?? { tokens: capacity, last: t };
    b.tokens = Math.min(capacity, b.tokens + ((t - b.last) / 1000) * refillPerSec);
    b.last = t;
    const ok = b.tokens >= 1;
    if (ok) b.tokens -= 1;
    buckets.set(key, b);
    return ok;
  }

  function cleanup() {
    const t = now();
    const fullAfterMs = (capacity / refillPerSec) * 1000;
    for (const [key, b] of buckets) {
      if (t - b.last >= fullAfterMs) buckets.delete(key);
    }
  }

  const timer = cleanupMs ? setInterval(cleanup, cleanupMs) : null;
  timer?.unref?.();

  return {
    allow,
    cleanup,
    size: () => buckets.size,
    stop: () => timer && clearInterval(timer),
  };
}
