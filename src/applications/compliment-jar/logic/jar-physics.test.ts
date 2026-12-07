import { expect, test } from "bun:test";

import { JAR_DIMENSIONS, JAR_FULL_NOTE_COUNT, JarPhysicsWorld, MAX_SLIPS_IN_JAR } from "./jar-physics";

function simulate(world: JarPhysicsWorld, seconds: number) {
  for (let elapsed = 0; elapsed < seconds; elapsed += 1 / 60) world.advance(1 / 60);
}

test("a jar that is not yet full keeps every slip inside and the lid closes", () => {
  const startedAt = performance.now();
  const world = new JarPhysicsWorld();
  world.syncToNoteCount(30);
  simulate(world, 12);

  expect(world.slips).toHaveLength(30);
  for (const slip of world.slips) {
    expect(slip.hasLanded).toBe(true);
    expect(slip.isOutsideJar).toBe(false);
    expect(Math.hypot(slip.position.x, slip.position.z)).toBeLessThanOrEqual(JAR_DIMENSIONS.innerRadius);
    expect(slip.position.y).toBeGreaterThan(0);
    expect(slip.position.y).toBeLessThan(JAR_DIMENSIONS.rimHeight);
  }
  expect(world.wantsLidOpen).toBe(false);
  console.log(`settle 30 slips: ${(performance.now() - startedAt).toFixed(1)}ms`);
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

test("around 40 notes fill the jar and more spill over the rim onto the table", () => {
  const startedAt = performance.now();
  const halfFull = new JarPhysicsWorld();
  halfFull.syncToNoteCount(JAR_FULL_NOTE_COUNT / 2);
  simulate(halfFull, 12);
  const halfFullTop = Math.max(...halfFull.slips.map((slip) => slip.position.y));
  expect(halfFullTop).toBeLessThan(JAR_DIMENSIONS.rimHeight * 0.7);

  const overflowing = new JarPhysicsWorld();
  overflowing.syncToNoteCount(JAR_FULL_NOTE_COUNT + 25);
  simulate(overflowing, 20);
  const spilled = overflowing.slips.filter((slip) => slip.isOutsideJar);
  const stillInside = overflowing.slips.filter((slip) => !slip.isOutsideJar);
  expect(spilled.length).toBeGreaterThanOrEqual(15);
  expect(stillInside.length).toBeGreaterThanOrEqual(JAR_FULL_NOTE_COUNT - 8);
  for (const slip of spilled) expect(slip.position.y).toBeLessThan(JAR_DIMENSIONS.rimHeight + 0.6);
  console.log(`fill and overflow: ${(performance.now() - startedAt).toFixed(1)}ms`);
});
