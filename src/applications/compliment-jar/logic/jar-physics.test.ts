import { expect, test } from "bun:test";

import { JAR_DIMENSIONS, JarPhysicsWorld, MAX_SLIPS_IN_JAR } from "./jar-physics";

function simulate(world: JarPhysicsWorld, seconds: number) {
  for (let elapsed = 0; elapsed < seconds; elapsed += 1 / 60) world.advance(1 / 60);
}

test("rained-in slips all end up resting inside the jar and the lid closes", () => {
  const startedAt = performance.now();
  const world = new JarPhysicsWorld();
  world.syncToNoteCount(40);
  simulate(world, 10);

  expect(world.slips).toHaveLength(40);
  for (const slip of world.slips) {
    expect(slip.hasLanded).toBe(true);
    expect(Math.hypot(slip.position.x, slip.position.z)).toBeLessThanOrEqual(JAR_DIMENSIONS.innerRadius);
    expect(slip.position.y).toBeGreaterThan(0);
    expect(slip.position.y).toBeLessThan(JAR_DIMENSIONS.rimHeight);
  }
  expect(world.wantsLidOpen).toBe(false);
  console.log(`settle 40 slips: ${(performance.now() - startedAt).toFixed(1)}ms`);
});

test("a newly written slip lands exactly once and is not double counted by a refresh", () => {
  const startedAt = performance.now();
  const world = new JarPhysicsWorld();
  world.syncToNoteCount(5);
  simulate(world, 4);

  let landingCount = 0;
  world.dropSlip(() => landingCount++);
  expect(world.wantsLidOpen).toBe(true);
  world.syncToNoteCount(6);
  simulate(world, 4);

  expect(landingCount).toBe(1);
  expect(world.slips).toHaveLength(6);
  console.log(`drop and land: ${(performance.now() - startedAt).toFixed(1)}ms`);
});

test("the jar stops adding slips past its capacity but still fires the landing callback", () => {
  const startedAt = performance.now();
  const world = new JarPhysicsWorld();
  world.syncToNoteCount(MAX_SLIPS_IN_JAR + 30);
  simulate(world, 1);
  expect(world.representedNoteCount).toBe(MAX_SLIPS_IN_JAR);

  simulate(world, 15);
  let landed = false;
  world.dropSlip(() => (landed = true));
  expect(landed).toBe(true);
  expect(world.slips.length).toBe(MAX_SLIPS_IN_JAR);
  console.log(`capacity cap: ${(performance.now() - startedAt).toFixed(1)}ms`);
});
