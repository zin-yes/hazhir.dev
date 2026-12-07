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

export const SLIP_SIZE = { width: 0.5, depth: 0.27, thickness: 0.014, foldHeight: 0.09 };

// Sized so about 40 slips fill the jar to the rim; anything past that overflows.
export const JAR_FULL_NOTE_COUNT = 40;
const JAR_GLASS_OUTER_RADIUS = 0.8;
const GROUND_RADIUS = 2.4;
const HORIZONTAL_COLLISION_RADIUS = 0.26;
const VERTICAL_COLLISION_RADIUS = 0.15;
const VERTICAL_SQUASH = HORIZONTAL_COLLISION_RADIUS / VERTICAL_COLLISION_RADIUS;
const GRAVITY = 9.8;
const PAPER_FLUTTER_ACCELERATION = 1.2;
const MAXIMUM_SPEED = 7;
const RESTING_FRICTION = 0.9;
const FIXED_STEP_SECONDS = 1 / 120;
const COLLISION_ITERATIONS = 4;
const VELOCITY_DAMPING = 0.995;
const SPIN_DAMPING_ON_CONTACT = 0.88;
const FLATTEN_RATE_ON_CONTACT = 0.06;
const RAIN_SPAWN_HEIGHT = 3.4;
const WRITTEN_SLIP_SPAWN_HEIGHT = 2.55;
export const MAX_SLIPS_IN_JAR = 110;

const SLIP_COLORS = ["#efe3c2", "#efc6cf", "#c3e2cf", "#c5d3ee", "#dccbec", "#f0d2a8", "#f3eee2"];

export type PaperSlip = {
  position: { x: number; y: number; z: number };
  previousPosition: { x: number; y: number; z: number };
  rotation: { yaw: number; pitch: number; roll: number };
  restingTilt: { pitch: number; roll: number };
  isOutsideJar: boolean;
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
  private simulatedSeconds = 0;
  private lidHeldOpenUntil = 0;

  public get representedNoteCount(): number {
    return this.slips.length + this.pendingRainCount;
  }

  // Whether something is falling in right now, so the lid should be open.
  public get wantsLidOpen(): boolean {
    return (
      this.pendingRainCount > 0 ||
      this.lidOpenRequests.size > 0 ||
      this.simulatedSeconds < this.lidHeldOpenUntil
    );
  }

  // Open the lid ahead of a slip that is about to arrive.
  public holdLidOpen(seconds: number) {
    this.lidHeldOpenUntil = Math.max(this.lidHeldOpenUntil, this.simulatedSeconds + seconds);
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
    const slip = this.spawnSlip(
      (Math.random() - 0.5) * 0.15,
      (Math.random() - 0.5) * 0.15,
      WRITTEN_SLIP_SPAWN_HEIGHT,
      onLand,
    );
    slip.spin.pitch *= 0.4;
    slip.spin.roll *= 0.4;
    this.lidOpenRequests.add(slip);
  }

  private spawnSlip(x: number, z: number, y: number, onLand?: () => void): PaperSlip {
    const slip: PaperSlip = {
      position: { x, y, z },
      previousPosition: { x, y, z },
      rotation: { yaw: Math.random() * Math.PI * 2, pitch: Math.random() * 1.2, roll: Math.random() * 1.2 },
      restingTilt: { pitch: (Math.random() - 0.5) * 0.9, roll: (Math.random() - 0.5) * 0.9 },
      isOutsideJar: false,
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
      this.simulatedSeconds += FIXED_STEP_SECONDS;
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
    this.spawnSlip(Math.cos(spawnAngle) * spawnDistance, Math.sin(spawnAngle) * spawnDistance, RAIN_SPAWN_HEIGHT);
  }

  private step(stepSeconds: number) {
    const gravityStep = GRAVITY * stepSeconds * stepSeconds;
    for (const slip of this.slips) {
      const { position, previousPosition, rotation, spin } = slip;
      let velocityX = (position.x - previousPosition.x) * VELOCITY_DAMPING;
      let velocityY = (position.y - previousPosition.y) * VELOCITY_DAMPING;
      let velocityZ = (position.z - previousPosition.z) * VELOCITY_DAMPING;
      // Collision corrections can inject speed; real paper never pops out fast.
      const speedPerStep = Math.hypot(velocityX, velocityY, velocityZ);
      const maximumSpeedPerStep = MAXIMUM_SPEED * stepSeconds;
      if (speedPerStep > maximumSpeedPerStep) {
        const slowDown = maximumSpeedPerStep / speedPerStep;
        velocityX *= slowDown;
        velocityY *= slowDown;
        velocityZ *= slowDown;
      }
      const horizontalSpeedPerSecond = Math.hypot(velocityX, velocityZ) / stepSeconds;
      if (slip.hasLanded && horizontalSpeedPerSecond < 2) {
        velocityX *= RESTING_FRICTION;
        velocityZ *= RESTING_FRICTION;
      }
      previousPosition.x = position.x;
      previousPosition.y = position.y;
      previousPosition.z = position.z;
      position.x += velocityX;
      position.y += velocityY - gravityStep;
      position.z += velocityZ;
      // Paper flutters: a gentle sideways push that changes as it tumbles.
      if (!slip.hasLanded) {
        const flutterStep = PAPER_FLUTTER_ACCELERATION * stepSeconds * stepSeconds;
        position.x += Math.sin(rotation.pitch * 2) * flutterStep;
        position.z += Math.cos(rotation.roll * 2) * flutterStep;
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
        // Slips still in the air pass by each other; only the pile pushes back.
        if (!first.hasLanded && !second.hasLanded) continue;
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
    const radialDistance = Math.hypot(position.x, position.z);

    // Once a slip tumbles over the rim it lives outside the glass for good.
    if (!slip.isOutsideJar && position.y >= JAR_DIMENSIONS.rimHeight && radialDistance > JAR_GLASS_OUTER_RADIUS) {
      slip.isOutsideJar = true;
    }

    if (position.y < JAR_DIMENSIONS.rimHeight + VERTICAL_COLLISION_RADIUS && radialDistance > 0) {
      if (slip.isOutsideJar) {
        const minimumRadius = JAR_GLASS_OUTER_RADIUS + HORIZONTAL_COLLISION_RADIUS * 0.6;
        if (radialDistance < minimumRadius) this.scaleRadially(position, minimumRadius / radialDistance);
      } else if (position.y < JAR_DIMENSIONS.rimHeight) {
        const wallRadius =
          position.y > JAR_DIMENSIONS.shoulderHeight ? JAR_DIMENSIONS.neckRadius : JAR_DIMENSIONS.innerRadius;
        const allowedRadius = wallRadius - HORIZONTAL_COLLISION_RADIUS;
        if (radialDistance > allowedRadius) this.scaleRadially(position, allowedRadius / radialDistance);
      }
    }

    const groundRadius = Math.hypot(position.x, position.z);
    if (groundRadius > GROUND_RADIUS) this.scaleRadially(position, GROUND_RADIUS / groundRadius);

    if (position.y < VERTICAL_COLLISION_RADIUS) {
      position.y = VERTICAL_COLLISION_RADIUS;
      previousPosition.x = position.x - (position.x - previousPosition.x) * 0.5;
      previousPosition.z = position.z - (position.z - previousPosition.z) * 0.5;
      this.settle(slip, true);
    }
  }

  private scaleRadially(position: { x: number; z: number }, factor: number) {
    position.x *= factor;
    position.z *= factor;
  }

  // Contact bleeds off spin and eases the slip toward lying flat. Touching the
  // floor or an already-landed slip from above counts as landing.
  private settle(slip: PaperSlip, restingOnSomething: boolean) {
    const { rotation, spin } = slip;
    spin.yaw *= SPIN_DAMPING_ON_CONTACT;
    spin.pitch *= SPIN_DAMPING_ON_CONTACT;
    spin.roll *= SPIN_DAMPING_ON_CONTACT;
    const targetPitch = nearestMultipleOfPi(rotation.pitch) + slip.restingTilt.pitch;
    const targetRoll = nearestMultipleOfPi(rotation.roll) + slip.restingTilt.roll;
    rotation.pitch += (targetPitch - rotation.pitch) * FLATTEN_RATE_ON_CONTACT;
    rotation.roll += (targetRoll - rotation.roll) * FLATTEN_RATE_ON_CONTACT;
    if (restingOnSomething && !slip.hasLanded) {
      slip.hasLanded = true;
      this.lidOpenRequests.delete(slip);
      const onLand = slip.onLand;
      slip.onLand = undefined;
      onLand?.();
    }
  }
}
