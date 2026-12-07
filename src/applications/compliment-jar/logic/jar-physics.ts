// A small position-based 3D physics world for paper slips piling up in a jar.
// Slips collide as flattened ellipsoids (cheap, stable, and they stack tightly
// like real paper) and tumble while falling, then settle close to flat.
// Units are jar-local: the jar floor sits at y = 0 and its axis is x = z = 0.

export const JAR_DIMENSIONS = {
  innerRadius: 0.72,
  neckRadius: 0.6,
  shoulderHeight: 1.75,
  rimHeight: 2.05,
};

export const SLIP_SIZE = { width: 0.46, depth: 0.22, thickness: 0.012 };

const HORIZONTAL_COLLISION_RADIUS = 0.2;
const VERTICAL_COLLISION_RADIUS = 0.05;
const VERTICAL_SQUASH = HORIZONTAL_COLLISION_RADIUS / VERTICAL_COLLISION_RADIUS;
const GRAVITY = 9.8;
const FIXED_STEP_SECONDS = 1 / 120;
const COLLISION_ITERATIONS = 4;
const VELOCITY_DAMPING = 0.995;
const SPIN_DAMPING_ON_CONTACT = 0.88;
const FLATTEN_RATE_ON_CONTACT = 0.06;
const SPAWN_HEIGHT = 3.4;
export const MAX_SLIPS_IN_JAR = 100;

const SLIP_COLORS = ["#efe3c2", "#efc6cf", "#c3e2cf", "#c5d3ee", "#dccbec", "#f0d2a8", "#f3eee2"];

export type PaperSlip = {
  position: { x: number; y: number; z: number };
  previousPosition: { x: number; y: number; z: number };
  rotation: { yaw: number; pitch: number; roll: number };
  spin: { yaw: number; pitch: number; roll: number };
  color: string;
  hasLanded: boolean;
  onLand?: () => void;
};

function nearestMultipleOfPi(angle: number): number {
  return Math.round(angle / Math.PI) * Math.PI;
}

export class JarPhysicsWorld {
  public readonly slips: PaperSlip[] = [];
  private pendingRainCount = 0;
  private rainTimer = 0;
  private accumulatedSeconds = 0;
  private colorIndex = 0;
  private readonly lidOpenRequests = new Set<PaperSlip>();

  public get representedNoteCount(): number {
    return this.slips.length + this.pendingRainCount;
  }

  // Whether something is falling in right now, so the lid should be open.
  public get wantsLidOpen(): boolean {
    return this.pendingRainCount > 0 || this.lidOpenRequests.size > 0;
  }

  // Bring the jar in line with the real note count by raining in missing slips.
  public syncToNoteCount(noteCount: number) {
    const missing = Math.min(noteCount, MAX_SLIPS_IN_JAR) - this.representedNoteCount;
    if (missing > 0) this.pendingRainCount += missing;
  }

  // Drop the slip someone just wrote, straight down the middle.
  public dropSlip(onLand?: () => void) {
    if (this.slips.length >= MAX_SLIPS_IN_JAR) {
      onLand?.();
      return;
    }
    const slip = this.spawnSlip((Math.random() - 0.5) * 0.15, (Math.random() - 0.5) * 0.15, onLand);
    this.lidOpenRequests.add(slip);
  }

  private spawnSlip(x: number, z: number, onLand?: () => void): PaperSlip {
    const slip: PaperSlip = {
      position: { x, y: SPAWN_HEIGHT, z },
      previousPosition: { x, y: SPAWN_HEIGHT, z },
      rotation: { yaw: Math.random() * Math.PI * 2, pitch: Math.random() * 1.2, roll: Math.random() * 1.2 },
      spin: {
        yaw: (Math.random() - 0.5) * 6,
        pitch: (Math.random() - 0.5) * 10,
        roll: (Math.random() - 0.5) * 10,
      },
      color: SLIP_COLORS[this.colorIndex++ % SLIP_COLORS.length]!,
      hasLanded: false,
      onLand,
    };
    this.slips.push(slip);
    return slip;
  }

  public advance(elapsedSeconds: number) {
    this.accumulatedSeconds += Math.min(elapsedSeconds, 0.1);
    while (this.accumulatedSeconds >= FIXED_STEP_SECONDS) {
      this.accumulatedSeconds -= FIXED_STEP_SECONDS;
      this.releaseRain(FIXED_STEP_SECONDS);
      this.step(FIXED_STEP_SECONDS);
    }
  }

  private releaseRain(stepSeconds: number) {
    if (this.pendingRainCount <= 0) return;
    this.rainTimer -= stepSeconds;
    if (this.rainTimer > 0) return;
    this.rainTimer = 0.09;
    this.pendingRainCount--;
    const spawnAngle = Math.random() * Math.PI * 2;
    const spawnDistance = Math.random() * (JAR_DIMENSIONS.neckRadius - HORIZONTAL_COLLISION_RADIUS);
    this.spawnSlip(Math.cos(spawnAngle) * spawnDistance, Math.sin(spawnAngle) * spawnDistance);
  }

  private step(stepSeconds: number) {
    const gravityStep = GRAVITY * stepSeconds * stepSeconds;
    for (const slip of this.slips) {
      const { position, previousPosition, rotation, spin } = slip;
      const velocityX = (position.x - previousPosition.x) * VELOCITY_DAMPING;
      const velocityY = (position.y - previousPosition.y) * VELOCITY_DAMPING;
      const velocityZ = (position.z - previousPosition.z) * VELOCITY_DAMPING;
      previousPosition.x = position.x;
      previousPosition.y = position.y;
      previousPosition.z = position.z;
      position.x += velocityX;
      position.y += velocityY - gravityStep;
      position.z += velocityZ;
      // Paper flutters: a little sideways drift while airborne.
      if (!slip.hasLanded) {
        position.x += Math.sin(rotation.pitch * 2) * 0.0015;
        position.z += Math.cos(rotation.roll * 2) * 0.0015;
      }
      rotation.yaw += spin.yaw * stepSeconds;
      rotation.pitch += spin.pitch * stepSeconds;
      rotation.roll += spin.roll * stepSeconds;
    }

    for (let iteration = 0; iteration < COLLISION_ITERATIONS; iteration++) {
      this.resolveSlipCollisions();
      for (const slip of this.slips) this.keepInsideJar(slip);
    }
  }

  private resolveSlipCollisions() {
    const minimumDistance = HORIZONTAL_COLLISION_RADIUS * 2;
    for (let firstIndex = 0; firstIndex < this.slips.length; firstIndex++) {
      const first = this.slips[firstIndex]!;
      for (let secondIndex = firstIndex + 1; secondIndex < this.slips.length; secondIndex++) {
        const second = this.slips[secondIndex]!;
        const deltaX = second.position.x - first.position.x;
        const deltaY = (second.position.y - first.position.y) * VERTICAL_SQUASH;
        const deltaZ = second.position.z - first.position.z;
        const distanceSquared = deltaX * deltaX + deltaY * deltaY + deltaZ * deltaZ;
        if (distanceSquared >= minimumDistance * minimumDistance || distanceSquared === 0) continue;
        const distance = Math.sqrt(distanceSquared);
        const push = (minimumDistance - distance) / 2;
        const pushX = (deltaX / distance) * push;
        const pushY = ((deltaY / distance) * push) / VERTICAL_SQUASH;
        const pushZ = (deltaZ / distance) * push;
        first.position.x -= pushX;
        first.position.y -= pushY;
        first.position.z -= pushZ;
        second.position.x += pushX;
        second.position.y += pushY;
        second.position.z += pushZ;
        const firstIsAbove = first.position.y > second.position.y;
        this.settle(firstIsAbove ? first : second, (firstIsAbove ? second : first).hasLanded);
        this.settle(firstIsAbove ? second : first, false);
      }
    }
  }

  private keepInsideJar(slip: PaperSlip) {
    const { position, previousPosition } = slip;
    const isBelowRim = position.y < JAR_DIMENSIONS.rimHeight;
    if (isBelowRim) {
      const wallRadius =
        position.y > JAR_DIMENSIONS.shoulderHeight ? JAR_DIMENSIONS.neckRadius : JAR_DIMENSIONS.innerRadius;
      const allowedRadius = wallRadius - HORIZONTAL_COLLISION_RADIUS;
      const radialDistance = Math.hypot(position.x, position.z);
      if (radialDistance > allowedRadius) {
        const correction = allowedRadius / radialDistance;
        position.x *= correction;
        position.z *= correction;
      }
    }
    if (position.y < VERTICAL_COLLISION_RADIUS) {
      position.y = VERTICAL_COLLISION_RADIUS;
      previousPosition.x = position.x - (position.x - previousPosition.x) * 0.5;
      previousPosition.z = position.z - (position.z - previousPosition.z) * 0.5;
      this.settle(slip, true);
    }
  }

  // Contact bleeds off spin and eases the slip toward lying flat. Touching the
  // floor or an already-landed slip from above counts as landing.
  private settle(slip: PaperSlip, restingOnSomething: boolean) {
    const { rotation, spin } = slip;
    spin.yaw *= SPIN_DAMPING_ON_CONTACT;
    spin.pitch *= SPIN_DAMPING_ON_CONTACT;
    spin.roll *= SPIN_DAMPING_ON_CONTACT;
    rotation.pitch += (nearestMultipleOfPi(rotation.pitch) - rotation.pitch) * FLATTEN_RATE_ON_CONTACT;
    rotation.roll += (nearestMultipleOfPi(rotation.roll) - rotation.roll) * FLATTEN_RATE_ON_CONTACT;
    if (restingOnSomething && !slip.hasLanded) {
      slip.hasLanded = true;
      this.lidOpenRequests.delete(slip);
      const onLand = slip.onLand;
      slip.onLand = undefined;
      onLand?.();
    }
  }
}
