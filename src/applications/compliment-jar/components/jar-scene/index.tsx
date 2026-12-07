"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

import { JAR_DIMENSIONS, JAR_FULL_NOTE_COUNT, type JarPhysicsWorld } from "../../logic/jar-physics";
import { createBrassLid, createGlassJar, createPaperSlips } from "./jar-models";

const TURNTABLE_RADIANS_PER_SECOND = 0.22;
const LID_MOVE_SPEED = 5;
const UP_AXIS = new THREE.Vector3(0, 1, 0);
const FORWARD_AXIS = new THREE.Vector3(0, 0, 1);
const SIDEWAYS_AXIS = new THREE.Vector3(1, 0, 0);

type LidPose = { position: THREE.Vector3; orientation: THREE.Quaternion };

// Where the lid should be: screwed on, hovering just behind the mouth while a
// slip drops in, or leaning against the jar on the table once it is full.
function lidPoseFor(state: "closed" | "lifted" | "leaning", turntableAngle: number): LidPose {
  const spin = new THREE.Quaternion().setFromAxisAngle(UP_AXIS, turntableAngle);
  if (state === "closed") {
    return { position: new THREE.Vector3(0, JAR_DIMENSIONS.rimHeight - 0.2, 0), orientation: spin };
  }
  if (state === "lifted") {
    return {
      position: new THREE.Vector3(0, JAR_DIMENSIONS.rimHeight + 0.35, -0.85),
      orientation: new THREE.Quaternion().setFromAxisAngle(SIDEWAYS_AXIS, -0.55),
    };
  }
  const leaningOrientation = spin.clone().multiply(new THREE.Quaternion().setFromAxisAngle(FORWARD_AXIS, 1.32));
  return {
    position: new THREE.Vector3(1.2, 0.72, 0.15).applyAxisAngle(UP_AXIS, turntableAngle),
    orientation: leaningOrientation,
  };
}

// Must match the app backdrop. Glass refracts whatever is rendered behind it,
// so a real background (not a transparent canvas) is what keeps it clear.
const BACKDROP_COLOR = "#15112a";

function createScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(BACKDROP_COLOR);

  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
  camera.position.set(0, 2.7, 6.6);
  camera.lookAt(0, 1.45, 0);

  const keyLight = new THREE.DirectionalLight("#fff1dc", 1.7);
  keyLight.position.set(2.5, 6, 3);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.left = -2;
  keyLight.shadow.camera.right = 2;
  keyLight.shadow.camera.top = 4;
  keyLight.shadow.camera.bottom = -2;
  keyLight.shadow.radius = 6;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight("#ffc6d6", 1.6);
  rimLight.position.set(-4, 3, -4);
  scene.add(rimLight);

  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(3, 64),
    new THREE.ShadowMaterial({ color: "#000000", opacity: 0.38 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  return { scene, camera };
}

export default function JarScene({ world, className }: { world: JarPhysicsWorld; className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.AgXToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.VSMShadowMap;
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    container.appendChild(renderer.domElement);

    const { scene, camera } = createScene();
    const environmentGenerator = new THREE.PMREMGenerator(renderer);
    const environmentTexture = environmentGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = environmentTexture;

    const turntable = new THREE.Group();
    scene.add(turntable);
    const jar = createGlassJar();
    const lid = createBrassLid();
    const slips = createPaperSlips();
    turntable.add(slips, jar);
    scene.add(lid);
    lid.position.copy(lidPoseFor("closed", 0).position);

    const resize = () => {
      const width = container.clientWidth;
      const height = container.clientHeight;
      if (width === 0 || height === 0) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);
    resize();

    const slipTransform = new THREE.Object3D();
    const slipColor = new THREE.Color();
    let coloredSlipCount = 0;
    let lastFrameTime = performance.now();
    let animationFrameId = 0;

    const render = (frameTime: number) => {
      const elapsedSeconds = Math.min((frameTime - lastFrameTime) / 1000, 0.1);
      lastFrameTime = frameTime;
      world.advance(elapsedSeconds);

      turntable.rotation.y += TURNTABLE_RADIANS_PER_SECOND * elapsedSeconds;

      const lidState =
        world.slips.length >= JAR_FULL_NOTE_COUNT ? "leaning" : world.wantsLidOpen ? "lifted" : "closed";
      const lidTarget = lidPoseFor(lidState, turntable.rotation.y);
      const lidBlend = Math.min(1, LID_MOVE_SPEED * elapsedSeconds);
      lid.position.lerp(lidTarget.position, lidBlend);
      lid.quaternion.slerp(lidTarget.orientation, lidBlend);

      slips.count = world.slips.length;
      world.slips.forEach((slip, slipIndex) => {
        slipTransform.position.set(slip.position.x, slip.position.y, slip.position.z);
        slipTransform.rotation.set(slip.rotation.pitch, slip.rotation.yaw, slip.rotation.roll, "YXZ");
        slipTransform.updateMatrix();
        slips.setMatrixAt(slipIndex, slipTransform.matrix);
        if (slipIndex >= coloredSlipCount) {
          slips.setColorAt(slipIndex, slipColor.set(slip.color));
          coloredSlipCount = slipIndex + 1;
          if (slips.instanceColor) slips.instanceColor.needsUpdate = true;
        }
      });
      slips.instanceMatrix.needsUpdate = true;
      slips.computeBoundingSphere();

      renderer.render(scene, camera);
      animationFrameId = requestAnimationFrame(render);
    };
    animationFrameId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => material.dispose());
        }
      });
      environmentTexture.dispose();
      environmentGenerator.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [world]);

  return (
    <div
      ref={containerRef}
      aria-hidden
      className={className}
      style={{ maskImage: "radial-gradient(ellipse closest-side, black 78%, transparent)" }}
    />
  );
}
