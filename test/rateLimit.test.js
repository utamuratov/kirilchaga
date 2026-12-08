import { test } from "node:test";
import assert from "node:assert/strict";
import { createRateLimiter } from "../src/rateLimit.js";

function setup() {
  let t = 0;
  const clock = { advance: (ms) => (t += ms) };
  const rl = createRateLimiter({ capacity: 5, refillPerSec: 1, now: () => t, cleanupMs: 0 });
  return { rl, clock };
}

test("ketma-ket 5 ta o'tadi, 6-si tashlanadi", () => {
  const { rl } = setup();
  for (let i = 0; i < 5; i++) assert.equal(rl.allow(1), true);
  assert.equal(rl.allow(1), false);
});

test("soniyasiga 1 ta tiklanadi", () => {
  const { rl, clock } = setup();
  for (let i = 0; i < 5; i++) rl.allow(1);
  assert.equal(rl.allow(1), false);
  clock.advance(1000);
  assert.equal(rl.allow(1), true);
  assert.equal(rl.allow(1), false);
});

test("foydalanuvchilar bir-biriga ta'sir qilmaydi", () => {
  const { rl } = setup();
  for (let i = 0; i < 10; i++) rl.allow(1);
  assert.equal(rl.allow(2), true);
});

test("faol bo'lmagan yozuvlar tozalanadi", () => {
  const { rl, clock } = setup();
  rl.allow(1);
  rl.allow(2);
  clock.advance(2000);
  rl.allow(3);
  clock.advance(3500); // 1 va 2: 5.5s o'tdi (to'ldi), 3: 3.5s (hali yo'q)
  rl.cleanup();
  assert.equal(rl.size(), 1);
});
