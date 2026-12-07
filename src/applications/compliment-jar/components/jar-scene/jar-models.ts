import * as THREE from "three";

import { JAR_DIMENSIONS, MAX_SLIPS_IN_JAR, SLIP_SIZE } from "../../logic/jar-physics";

const GLASS_THICKNESS = 0.05;
const BASE_THICKNESS = 0.07;
const LATHE_SEGMENTS = 96;

// Half cross-section of a mason jar, traced from the axis along the inside,
// over the rim and back down the outside, then spun into a solid of glass.
function createJarProfile(): THREE.Vector2[] {
  const inner = JAR_DIMENSIONS.innerRadius + 0.02;
  const outer = inner + GLASS_THICKNESS;
  const neckInner = JAR_DIMENSIONS.neckRadius + 0.02;
  const neckOuter = neckInner + GLASS_THICKNESS;
  const shoulderBottom = JAR_DIMENSIONS.shoulderHeight - 0.18;
  const rim = JAR_DIMENSIONS.rimHeight;
  const cornerRadius = 0.12;

  const profile: THREE.Vector2[] = [new THREE.Vector2(0.0001, BASE_THICKNESS)];
  for (let segment = 0; segment <= 6; segment++) {
    const angle = (-Math.PI / 2) * (1 - segment / 6);
    profile.push(
      new THREE.Vector2(
        inner - cornerRadius + Math.cos(angle) * cornerRadius,
        BASE_THICKNESS + cornerRadius + Math.sin(angle) * cornerRadius,
      ),
    );
  }
  profile.push(new THREE.Vector2(inner, shoulderBottom));
  for (let segment = 1; segment <= 8; segment++) {
    const progress = segment / 8;
    const eased = Math.sin((progress * Math.PI) / 2);
    profile.push(new THREE.Vector2(inner + (neckInner - inner) * eased, shoulderBottom + 0.2 * progress));
  }
  profile.push(new THREE.Vector2(neckInner, rim));
  profile.push(new THREE.Vector2(neckInner + 0.01, rim + 0.018));
  profile.push(new THREE.Vector2(neckOuter - 0.01, rim + 0.018));
  profile.push(new THREE.Vector2(neckOuter, rim));
  profile.push(new THREE.Vector2(neckOuter, shoulderBottom + 0.22));
  for (let segment = 1; segment <= 8; segment++) {
    const progress = segment / 8;
    const eased = 1 - Math.cos((progress * Math.PI) / 2);
    profile.push(new THREE.Vector2(neckOuter + (outer - neckOuter) * eased, shoulderBottom + 0.22 - 0.22 * progress));
  }
  for (let segment = 0; segment <= 6; segment++) {
    const angle = (-Math.PI / 2) * (segment / 6);
    profile.push(
      new THREE.Vector2(
        outer - cornerRadius + Math.cos(angle) * cornerRadius,
        cornerRadius + Math.sin(angle) * cornerRadius,
      ),
    );
  }
  profile.push(new THREE.Vector2(0.0001, 0));
  return profile;
}

export function createGlassJar(): THREE.Group {
  const jar = new THREE.Group();

  const glassMaterial = new THREE.MeshPhysicalMaterial({
    color: "#ffffff",
    metalness: 0,
    roughness: 0,
    transmission: 1,
    thickness: GLASS_THICKNESS * 2,
    ior: 1.5,
    attenuationColor: new THREE.Color("#e9f6f1"),
    attenuationDistance: 4,
    specularIntensity: 1,
    envMapIntensity: 0.9,
    side: THREE.FrontSide,
  });
  const glass = new THREE.Mesh(new THREE.LatheGeometry(createJarProfile(), LATHE_SEGMENTS), glassMaterial);
  glass.renderOrder = 2;
  jar.add(glass);

  const neckOuter = JAR_DIMENSIONS.neckRadius + 0.02 + GLASS_THICKNESS;
  for (const threadHeight of [JAR_DIMENSIONS.rimHeight - 0.08, JAR_DIMENSIONS.rimHeight - 0.18]) {
    const thread = new THREE.Mesh(new THREE.TorusGeometry(neckOuter, 0.014, 12, LATHE_SEGMENTS), glassMaterial);
    thread.rotation.x = Math.PI / 2;
    thread.position.y = threadHeight;
    jar.add(thread);
  }

  return jar;
}

export function createBrassLid(): THREE.Group {
  const lid = new THREE.Group();
  const brass = new THREE.MeshPhysicalMaterial({
    color: "#c9a25f",
    metalness: 1,
    roughness: 0.28,
    clearcoat: 0.4,
    clearcoatRoughness: 0.2,
    envMapIntensity: 1.3,
  });
  const lidRadius = JAR_DIMENSIONS.neckRadius + 0.11;

  const band = new THREE.Mesh(new THREE.CylinderGeometry(lidRadius, lidRadius, 0.16, LATHE_SEGMENTS, 1, true), brass);
  band.position.y = 0.08;
  const top = new THREE.Mesh(new THREE.CylinderGeometry(lidRadius - 0.02, lidRadius - 0.02, 0.02, LATHE_SEGMENTS), brass);
  top.position.y = 0.17;
  const roundedEdge = new THREE.Mesh(new THREE.TorusGeometry(lidRadius - 0.01, 0.02, 12, LATHE_SEGMENTS), brass);
  roundedEdge.rotation.x = Math.PI / 2;
  roundedEdge.position.y = 0.16;
  const lowerLip = new THREE.Mesh(new THREE.TorusGeometry(lidRadius, 0.012, 12, LATHE_SEGMENTS), brass);
  lowerLip.rotation.x = Math.PI / 2;

  for (const part of [band, top, roundedEdge, lowerLip]) {
    part.castShadow = true;
    lid.add(part);
  }
  return lid;
}

export function createPaperSlips(): THREE.InstancedMesh {
  const geometry = new THREE.BoxGeometry(SLIP_SIZE.width, SLIP_SIZE.thickness, SLIP_SIZE.depth, 4, 1, 2);
  // A soft fold down the middle so each slip reads as folded paper.
  const positions = geometry.attributes.position!;
  for (let vertexIndex = 0; vertexIndex < positions.count; vertexIndex++) {
    const x = positions.getX(vertexIndex);
    positions.setY(vertexIndex, positions.getY(vertexIndex) + (1 - Math.abs(x) / (SLIP_SIZE.width / 2)) * SLIP_SIZE.foldHeight);
  }
  geometry.computeVertexNormals();

  const paper = new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0, envMapIntensity: 0.6 });
  const slips = new THREE.InstancedMesh(geometry, paper, MAX_SLIPS_IN_JAR);
  slips.count = 0;
  slips.castShadow = true;
  slips.receiveShadow = true;
  slips.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  return slips;
}
