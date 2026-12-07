// A tiny canvas particle engine: an ambient field of twinkling sparkles plus
// on-demand confetti bursts and party poppers. No dependencies.

const CONFETTI_COLORS = ["#ffd166", "#ff6b9a", "#7ce0c3", "#8ab6ff", "#c59bff", "#fff4d6", "#ff9f5a"];

type ConfettiShape = "ribbon" | "square" | "circle" | "star";

type ConfettiParticle = {
  x: number;
  y: number;
  velocityX: number;
  velocityY: number;
  rotation: number;
  rotationSpeed: number;
  wobblePhase: number;
  wobbleSpeed: number;
  size: number;
  color: string;
  shape: ConfettiShape;
  ageSeconds: number;
  lifetimeSeconds: number;
};

type AmbientSparkle = {
  x: number;
  y: number;
  size: number;
  twinklePhase: number;
  twinkleSpeed: number;
  driftSpeed: number;
};

export type BurstOptions = {
  x: number;
  y: number;
  angleDegrees?: number;
  spreadDegrees?: number;
  count?: number;
  speed?: number;
};

const GRAVITY_PIXELS_PER_SECOND_SQUARED = 900;
const AIR_DRAG_PER_SECOND = 1.6;
const MAX_LIVE_PARTICLES = 900;

function randomBetween(minimum: number, maximum: number): number {
  return minimum + Math.random() * (maximum - minimum);
}

function pickRandom<Item>(items: readonly Item[]): Item {
  return items[Math.floor(Math.random() * items.length)]!;
}

function drawFourPointStar(context: CanvasRenderingContext2D, radius: number) {
  context.beginPath();
  for (let pointIndex = 0; pointIndex < 8; pointIndex++) {
    const angle = (pointIndex * Math.PI) / 4;
    const distance = pointIndex % 2 === 0 ? radius : radius * 0.32;
    context.lineTo(Math.cos(angle) * distance, Math.sin(angle) * distance);
  }
  context.closePath();
  context.fill();
}

export class CelebrationEngine {
  private readonly context: CanvasRenderingContext2D;
  private confetti: ConfettiParticle[] = [];
  private sparkles: AmbientSparkle[] = [];
  private widthPixels = 0;
  private heightPixels = 0;
  private animationFrameId: number | null = null;
  private lastFrameTime = 0;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly reducedMotion: boolean,
    private readonly showAmbientSparkles: boolean,
  ) {
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas 2D is not supported.");
    this.context = context;
  }

  public resize(widthPixels: number, heightPixels: number) {
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    this.widthPixels = widthPixels;
    this.heightPixels = heightPixels;
    this.canvas.width = Math.round(widthPixels * pixelRatio);
    this.canvas.height = Math.round(heightPixels * pixelRatio);
    this.context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    this.seedAmbientSparkles();
  }

  private seedAmbientSparkles() {
    if (!this.showAmbientSparkles) return;
    const sparkleCount = Math.round((this.widthPixels * this.heightPixels) / 9000);
    this.sparkles = Array.from({ length: Math.min(sparkleCount, 140) }, () => ({
      x: Math.random() * this.widthPixels,
      y: Math.random() * this.heightPixels,
      size: randomBetween(0.6, 2.4),
      twinklePhase: Math.random() * Math.PI * 2,
      twinkleSpeed: randomBetween(0.8, 2.6),
      driftSpeed: this.reducedMotion ? 0 : randomBetween(2, 9),
    }));
  }

  public start() {
    if (this.animationFrameId !== null) return;
    this.lastFrameTime = performance.now();
    const tick = (frameTime: number) => {
      const elapsedSeconds = Math.min((frameTime - this.lastFrameTime) / 1000, 0.05);
      this.lastFrameTime = frameTime;
      this.update(elapsedSeconds);
      this.draw();
      this.animationFrameId = requestAnimationFrame(tick);
    };
    this.animationFrameId = requestAnimationFrame(tick);
  }

  public stop() {
    if (this.animationFrameId !== null) cancelAnimationFrame(this.animationFrameId);
    this.animationFrameId = null;
  }

  public burst(options: BurstOptions) {
    const count = Math.round((options.count ?? 80) * (this.reducedMotion ? 0.25 : 1));
    const angleRadians = ((options.angleDegrees ?? -90) * Math.PI) / 180;
    const spreadRadians = ((options.spreadDegrees ?? 360) * Math.PI) / 180;
    const speed = options.speed ?? 700;

    for (let particleIndex = 0; particleIndex < count; particleIndex++) {
      const direction = angleRadians + randomBetween(-spreadRadians / 2, spreadRadians / 2);
      const particleSpeed = speed * randomBetween(0.45, 1.1);
      this.confetti.push({
        x: options.x,
        y: options.y,
        velocityX: Math.cos(direction) * particleSpeed,
        velocityY: Math.sin(direction) * particleSpeed,
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: randomBetween(-10, 10),
        wobblePhase: Math.random() * Math.PI * 2,
        wobbleSpeed: randomBetween(4, 10),
        size: randomBetween(5, 10),
        color: pickRandom(CONFETTI_COLORS),
        shape: pickRandom<ConfettiShape>(["ribbon", "ribbon", "square", "circle", "star"]),
        ageSeconds: 0,
        lifetimeSeconds: randomBetween(2.2, 3.8),
      });
    }
    if (this.confetti.length > MAX_LIVE_PARTICLES) {
      this.confetti.splice(0, this.confetti.length - MAX_LIVE_PARTICLES);
    }
  }

  public partyPoppers() {
    const popperSpeed = Math.max(this.heightPixels, 500) * 1.35;
    this.burst({ x: 0, y: this.heightPixels, angleDegrees: -62, spreadDegrees: 38, count: 110, speed: popperSpeed });
    this.burst({
      x: this.widthPixels,
      y: this.heightPixels,
      angleDegrees: -118,
      spreadDegrees: 38,
      count: 110,
      speed: popperSpeed,
    });
  }

  public sparkleShower(x: number, y: number) {
    this.burst({ x, y, count: 36, speed: 320 });
  }

  private update(elapsedSeconds: number) {
    const dragFactor = Math.exp(-AIR_DRAG_PER_SECOND * elapsedSeconds);
    for (const particle of this.confetti) {
      particle.ageSeconds += elapsedSeconds;
      particle.velocityY += GRAVITY_PIXELS_PER_SECOND_SQUARED * 0.45 * elapsedSeconds;
      particle.velocityX *= dragFactor;
      particle.velocityY *= dragFactor;
      particle.wobblePhase += particle.wobbleSpeed * elapsedSeconds;
      particle.x += (particle.velocityX + Math.sin(particle.wobblePhase) * 30) * elapsedSeconds;
      particle.y += particle.velocityY * elapsedSeconds;
      particle.rotation += particle.rotationSpeed * elapsedSeconds;
    }
    this.confetti = this.confetti.filter(
      (particle) => particle.ageSeconds < particle.lifetimeSeconds && particle.y < this.heightPixels + 40,
    );

    for (const sparkle of this.sparkles) {
      sparkle.twinklePhase += sparkle.twinkleSpeed * elapsedSeconds;
      sparkle.y -= sparkle.driftSpeed * elapsedSeconds;
      if (sparkle.y < -4) {
        sparkle.y = this.heightPixels + 4;
        sparkle.x = Math.random() * this.widthPixels;
      }
    }
  }

  private draw() {
    const context = this.context;
    context.clearRect(0, 0, this.widthPixels, this.heightPixels);

    for (const sparkle of this.sparkles) {
      const brightness = 0.25 + 0.75 * Math.max(0, Math.sin(sparkle.twinklePhase));
      context.globalAlpha = brightness * 0.85;
      context.fillStyle = "#fff6d8";
      context.save();
      context.translate(sparkle.x, sparkle.y);
      if (sparkle.size > 1.9 && brightness > 0.7) {
        drawFourPointStar(context, sparkle.size * 2.4);
      } else {
        context.beginPath();
        context.arc(0, 0, sparkle.size, 0, Math.PI * 2);
        context.fill();
      }
      context.restore();
    }

    for (const particle of this.confetti) {
      const fadeOut = Math.min(1, (particle.lifetimeSeconds - particle.ageSeconds) / 0.6);
      context.globalAlpha = Math.max(0, fadeOut);
      context.fillStyle = particle.color;
      context.save();
      context.translate(particle.x, particle.y);
      context.rotate(particle.rotation);
      const flip = Math.abs(Math.cos(particle.wobblePhase));
      switch (particle.shape) {
        case "ribbon":
          context.fillRect(-particle.size * 0.25, -particle.size, particle.size * 0.5, particle.size * 2 * flip + 1);
          break;
        case "square":
          context.fillRect(-particle.size / 2, -particle.size / 2, particle.size, particle.size * flip + 1);
          break;
        case "circle":
          context.beginPath();
          context.ellipse(0, 0, particle.size / 2, (particle.size / 2) * flip + 0.5, 0, 0, Math.PI * 2);
          context.fill();
          break;
        case "star":
          drawFourPointStar(context, particle.size);
          break;
      }
      context.restore();
    }
    context.globalAlpha = 1;
  }
}
