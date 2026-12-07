// Folds the written paper slip in half twice, then throws the little packet
// into the jar. Runs on the Web Animations API so it can target the jar's
// live position on screen.

export type FoldingSlipElements = {
  packet: HTMLElement;
  paper: HTMLElement;
  ink: HTMLElement;
  topFlap: HTMLElement;
  leftFlap: HTMLElement;
};

const FOLD_EASING = "cubic-bezier(0.55, 0, 0.35, 1)";

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export async function foldSlipIntoJar(elements: FoldingSlipElements, jarTarget: HTMLElement): Promise<void> {
  const { packet, paper, ink, topFlap, leftFlap } = elements;
  const runningAnimations: Animation[] = [];
  const run = (element: HTMLElement, keyframes: Keyframe[], options: KeyframeAnimationOptions) => {
    const animation = element.animate(keyframes, { fill: "forwards", ...options });
    runningAnimations.push(animation);
    return animation.finished;
  };

  if (prefersReducedMotion()) {
    await run(packet, [{ opacity: 1 }, { opacity: 0 }], { duration: 250 });
    runningAnimations.forEach((animation) => animation.cancel());
    return;
  }

  // 1. Ink side goes face down: the writing fades as the top half lifts.
  await run(ink, [{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: "ease-out" });

  // 2. Fold the top half down over the bottom half.
  run(paper, [{ clipPath: "inset(50% 0 0 0)" }, { clipPath: "inset(50% 0 0 0)" }], { duration: 1 });
  await run(
    topFlap,
    [
      { opacity: 1, transform: "perspective(900px) rotateX(0deg)" },
      { opacity: 1, transform: "perspective(900px) rotateX(-180deg)" },
    ],
    { duration: 420, easing: FOLD_EASING },
  );

  // 3. Fold the left half over the right.
  run(paper, [{ clipPath: "inset(50% 0 0 50%)" }, { clipPath: "inset(50% 0 0 50%)" }], { duration: 1 });
  run(
    topFlap,
    [
      { opacity: 1, transform: "perspective(900px) rotateX(-180deg)", clipPath: "inset(0 0 0 50%)" },
      { opacity: 1, transform: "perspective(900px) rotateX(-180deg)", clipPath: "inset(0 0 0 50%)" },
    ],
    { duration: 1 },
  );
  await run(
    leftFlap,
    [
      { opacity: 1, transform: "perspective(900px) rotateY(0deg)" },
      { opacity: 1, transform: "perspective(900px) rotateY(180deg)" },
    ],
    { duration: 380, easing: FOLD_EASING },
  );

  // 4. A little wind-up, then toss the folded packet into the jar's mouth.
  const packetBounds = packet.getBoundingClientRect();
  const foldedCenterX = packetBounds.left + packetBounds.width * 0.75;
  const foldedCenterY = packetBounds.top + packetBounds.height * 0.75;
  const jarBounds = jarTarget.getBoundingClientRect();
  const jarMouthX = jarBounds.left + jarBounds.width / 2;
  const jarMouthY = jarBounds.top + jarBounds.height * 0.2;
  const travelX = jarMouthX - foldedCenterX;
  const travelY = jarMouthY - foldedCenterY;

  packet.style.transformOrigin = "75% 75%";
  await run(
    packet,
    [
      { transform: "translate(0, 0) scale(1) rotate(0deg)", opacity: 1, offset: 0 },
      { transform: "translate(0, 14px) scale(0.92) rotate(4deg)", opacity: 1, offset: 0.18 },
      {
        transform: `translate(${travelX * 0.5}px, ${travelY * 0.5 - 70}px) scale(0.42) rotate(-120deg)`,
        opacity: 1,
        offset: 0.6,
      },
      { transform: `translate(${travelX}px, ${travelY}px) scale(0.12) rotate(-260deg)`, opacity: 0, offset: 1 },
    ],
    { duration: 720, easing: "cubic-bezier(0.4, 0, 0.6, 1)" },
  );

  // Stay hidden: the caller swaps in a fresh blank slip right after.
  packet.style.opacity = "0";
  runningAnimations.forEach((animation) => animation.cancel());
}
