import { Car, road } from "./src/physics.ts";
import assert from "node:assert/strict";
const a = new Car(),
  b = new Car(),
  up = new Set(["up"]);
a.step(1, up);
b.step(0.05, up);
assert.equal(a.z, b.z);
for (let i = 0; i < 500; i++) {
  a.step(0.016, up);
  assert(Math.abs(a.x - road(a.z)) < 3.17);
}
assert(a.km > 0);
a.reset();
a.step(0.05, new Set(["down"]));
assert(a.v < 0);
a.reset();
a.auto = false;
a.shift(1);
assert.equal(a.gear, 2);
a.v = 22;
a.cooldown = 0;
a.shift(-1);
assert.equal(a.gear, 2);
a.v = 0;
a.shift(-1);
assert.equal(a.gear, 1);
a.v = 11;
for (let i = 0; i < 60; i++) a.step(0.05, new Set(["hand"]));
assert.equal(a.v, 0);
console.log("Physique OK");
