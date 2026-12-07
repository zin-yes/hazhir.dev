"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";

import { CelebrationEngine } from "../logic/celebration-engine";

export type CelebrationHandle = {
  partyPoppers: () => void;
  sparkleShower: (x: number, y: number) => void;
};

type CelebrationCanvasProps = {
  layer: "ambient-sparkles" | "confetti";
};

const CelebrationCanvas = forwardRef<CelebrationHandle, CelebrationCanvasProps>(function CelebrationCanvas(
  { layer },
  forwardedRef,
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<CelebrationEngine | null>(null);

  useImperativeHandle(forwardedRef, () => ({
    partyPoppers: () => engineRef.current?.partyPoppers(),
    sparkleShower: (x, y) => engineRef.current?.sparkleShower(x, y),
  }));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const engine = new CelebrationEngine(canvas, reducedMotion, layer === "ambient-sparkles");
    engineRef.current = engine;

    const resizeObserver = new ResizeObserver(([entry]) => {
      if (!entry) return;
      engine.resize(entry.contentRect.width, entry.contentRect.height);
    });
    resizeObserver.observe(canvas);
    engine.start();

    return () => {
      resizeObserver.disconnect();
      engine.stop();
      engineRef.current = null;
    };
  }, [layer]);

  return <canvas ref={canvasRef} aria-hidden className={`pointer-events-none absolute inset-0 h-full w-full ${layer === "confetti" ? "z-30" : "z-0"}`} />;
});

export default CelebrationCanvas;
