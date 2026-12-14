"use client";

import * as THREE from "three";
import {
  ENVELOPE_PALETTES,
  resolveEnvelopeStyle,
  WAX_SEAL_PALETTES,
  type WaxSealShape,
} from "@/lib/experiences/artifact";
import type { ExperienceTheme } from "@/lib/experiences/types";
import type { RoomEnvironmentSpec } from "@/lib/experiences/writing-room";
import {
  createCurtainLinenTexture,
  createGoldNibDetailTexture,
  createHardwoodFloorTexture,
  createLinenBlotterTexture,
  createPleatedShadeTexture,
  createRadialShadowTexture,
  createWoodGrainTexture,
  createWoodRoughnessTexture,
  createWovenRugTexture,
} from "@/components/studio/three/room-textures";

export const DESK_SURFACE_Y = 0.72;
export const BLOTTER_SURFACE_Y = 0.728;

export interface WritingRoomRig {
  roomGroup: THREE.Group;
  gardenGroup: THREE.Group;
  deskGroup: THREE.Group;
  wallMaterial: THREE.MeshStandardMaterial;
  trimMaterial: THREE.MeshStandardMaterial;
  glassMaterial: THREE.MeshPhysicalMaterial;
  skyBackdropMaterial: THREE.MeshBasicMaterial;
  sunBeamMaterial: THREE.MeshBasicMaterial;
  rainGlassMaterial: THREE.MeshBasicMaterial;
  rainGlassTexture: THREE.CanvasTexture;
  lampShadeMaterial: THREE.MeshStandardMaterial;
  lampBulbMaterial: THREE.MeshStandardMaterial;
  candleFlameMesh: THREE.Mesh;
  particlesMesh: THREE.InstancedMesh;
  particleSeeds: Float32Array;
  flowerGroup: THREE.Group;
  envelopeRig: {
    root: THREE.Group;
    flipGroup: THREE.Group;
    flapPivot: THREE.Group;
    bodyMesh: THREE.Mesh;
    bodyFrontMesh: THREE.Mesh;
    flapMesh: THREE.Mesh;
    waxSealGroup: THREE.Group;
    waxBodyMesh: THREE.Mesh;
    waxRingMesh: THREE.Mesh;
    waxEmblemMesh: THREE.Mesh;
    waxMaterial: THREE.MeshPhysicalMaterial;
    emblemMaterial: THREE.MeshStandardMaterial;
    bodyMaterial: THREE.MeshStandardMaterial;
    frontMaterial: THREE.MeshStandardMaterial;
    flapMaterial: THREE.MeshStandardMaterial;
  };
  letterRig: {
    root: THREE.Group;
    sheetMesh: THREE.Mesh;
    material: THREE.MeshStandardMaterial;
  };
  penGroup: THREE.Group;
  waxStampGroup: THREE.Group;
  ribbonGroup: THREE.Group;
  postalStampGroup: THREE.Group;
  interactiveMeshes: THREE.Object3D[];
  disposableTextures: THREE.Texture[];
}

function tagInteractive(obj: THREE.Object3D, id: string, list: THREE.Object3D[]) {
  obj.userData.interactiveId = id;
  obj.layers.enable(1);
  obj.traverse((child) => {
    child.userData.interactiveId = id;
    child.layers.enable(1);
  });
  list.push(obj);
}

function addContactShadow(
  parent: THREE.Object3D,
  shadowTexture: THREE.Texture,
  width: number,
  depth: number,
  x: number,
  y: number,
  z: number,
  opacity = 0.5
) {
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    new THREE.MeshBasicMaterial({
      map: shadowTexture,
      transparent: true,
      opacity,
      depthWrite: false,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(x, y, z);
  parent.add(shadow);
  return shadow;
}

/**
 * Generates an organic cupped rose petal BufferGeometry with radial curvature
 * and a softly reflexed upper lip so roses appear sculptural instead of spherical.
 */
function createCuppedPetalGeometry(
  width = 0.026,
  height = 0.032,
  cupDepth = 0.0085,
  topCurl = 0.0045
): THREE.BufferGeometry {
  const cols = 4;
  const rows = 5;
  const geo = new THREE.PlaneGeometry(width, height, cols, rows);
  geo.translate(0, height * 0.5, 0);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const vx = pos.getX(i);
    const vy = Math.max(0, pos.getY(i));
    const u = THREE.MathUtils.clamp(vx / (width * 0.5), -1, 1);
    const v = THREE.MathUtils.clamp(vy / height, 0, 1);

    // Taper width near stem base and round top petal silhouette
    const widthEnvelope =
      0.32 + Math.sin(Math.pow(v, 0.72) * Math.PI * 0.88) * 0.78;
    const curvedX = vx * widthEnvelope;

    // Bowl cup across u and vertical arch along v, plus soft outward lip curl at v > 0.72
    const radialCup = (1 - u * u) * Math.sin(v * Math.PI * 0.92) * cupDepth;
    const lipCurl =
      v > 0.7 ? Math.pow(Math.max(0, (v - 0.7) / 0.3), 1.8) * topCurl : 0;
    const zCurve = radialCup - lipCurl;

    pos.setXYZ(i, curvedX, vy, zCurve);
  }
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Generates an arched, pointed ovate botanical leaf silhouette.
 */
function createCurvedLeafGeometry(
  width = 0.022,
  length = 0.044
): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, length, 2, 4);
  geo.translate(0, length * 0.5, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const vx = pos.getX(i);
    const vy = Math.max(0, pos.getY(i));
    const t = THREE.MathUtils.clamp(vy / length, 0, 1);
    const taper = Math.sin(Math.pow(t, 0.75) * Math.PI);
    const midribFold = Math.abs(vx / (width * 0.5)) * 0.0018;
    const droopZ = Math.pow(t, 1.6) * 0.009 - midribFold;
    pos.setXYZ(i, vx * taper, vy, droopZ);
  }
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

function createWaxSealShapeGeometry(shape: WaxSealShape): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();

  if (shape === "square-signet") {
    const r = 0.023;
    const c = 0.005;
    s.moveTo(-r + c, -r);
    s.lineTo(r - c, -r);
    s.quadraticCurveTo(r, -r, r, -r + c);
    s.lineTo(r, r - c);
    s.quadraticCurveTo(r, r, r - c, r);
    s.lineTo(-r + c, r);
    s.quadraticCurveTo(-r, r, -r, r - c);
    s.lineTo(-r, -r + c);
    s.quadraticCurveTo(-r, -r, -r + c, -r);
  } else if (shape === "heart-medallion") {
    s.moveTo(0, -0.024);
    s.bezierCurveTo(-0.028, -0.008, -0.028, 0.024, 0, 0.011);
    s.bezierCurveTo(0.028, 0.024, 0.028, -0.008, 0, -0.024);
  } else if (shape === "scalloped-petal") {
    const lobes = 10;
    const baseR = 0.023;
    for (let i = 0; i <= 64; i += 1) {
      const a = (i / 64) * Math.PI * 2;
      const r = baseR + Math.sin(a * lobes) * 0.0028;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) s.moveTo(x, y);
      else s.lineTo(x, y);
    }
  } else {
    for (let i = 0; i <= 48; i += 1) {
      const a = (i / 48) * Math.PI * 2;
      const wobble = Math.sin(a * 3) * 0.0014 + Math.cos(a * 5) * 0.001;
      const r = 0.024 + wobble;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) s.moveTo(x, y);
      else s.lineTo(x, y);
    }
  }

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.0055,
    bevelEnabled: true,
    bevelThickness: 0.0022,
    bevelSize: 0.0022,
    bevelSegments: 3,
    curveSegments: 16,
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

export function rebuildWaxSealShapeGeometry(
  rig: WritingRoomRig["envelopeRig"],
  shape: WaxSealShape
) {
  const prevGeo = rig.waxBodyMesh.geometry;
  rig.waxBodyMesh.geometry = createWaxSealShapeGeometry(shape);
  prevGeo.dispose();
}

export function applyEnvelopeMaterialColors(
  rig: WritingRoomRig["envelopeRig"],
  theme: ExperienceTheme
) {
  const env = resolveEnvelopeStyle(theme);
  const envPalette =
    ENVELOPE_PALETTES[env.bodyColor] ?? ENVELOPE_PALETTES.ivory;
  const waxPalette =
    WAX_SEAL_PALETTES[env.waxSeal.color] ?? WAX_SEAL_PALETTES.blush;

  rig.flapMaterial.color.set(envPalette.flapFill);
  rig.waxMaterial.color.set(waxPalette.swatch);
  rig.emblemMaterial.color.set(waxPalette.emblemColor);
  rig.waxEmblemMesh.visible = env.waxSeal.emblem !== "none";
}

export function buildWritingRoomSceneRig(params: {
  scene: THREE.Scene;
  anisotropy: number;
  initialEnv: RoomEnvironmentSpec;
  initialTheme: ExperienceTheme;
  letterTexture: THREE.CanvasTexture;
  envelopeBackTexture: THREE.CanvasTexture;
  envelopeFrontTexture: THREE.CanvasTexture;
  skyTexture: THREE.CanvasTexture;
  isSoftwareGl: boolean;
}): WritingRoomRig {
  const {
    scene,
    anisotropy,
    initialEnv,
    initialTheme,
    letterTexture,
    envelopeBackTexture,
    envelopeFrontTexture,
    skyTexture,
    isSoftwareGl,
  } = params;

  const interactiveMeshes: THREE.Object3D[] = [];
  const disposableTextures: THREE.Texture[] = [];

  const shadowTexture = createRadialShadowTexture();
  const woodTexture = createWoodGrainTexture(anisotropy);
  const woodRoughnessTexture = createWoodRoughnessTexture(anisotropy);
  const floorTexture = createHardwoodFloorTexture(anisotropy);
  const rugTexture = createWovenRugTexture(anisotropy);
  const blotterTexture = createLinenBlotterTexture(anisotropy);
  const shadeTexture = createPleatedShadeTexture(anisotropy);
  const curtainTexture = createCurtainLinenTexture(anisotropy);
  const nibTexture = createGoldNibDetailTexture(anisotropy);

  disposableTextures.push(
    shadowTexture,
    woodTexture,
    woodRoughnessTexture,
    floorTexture,
    rugTexture,
    blotterTexture,
    shadeTexture,
    curtainTexture,
    nibTexture
  );

  // Shared core materials
  const walnutMat = new THREE.MeshStandardMaterial({
    map: woodTexture,
    roughnessMap: woodRoughnessTexture,
    roughness: 0.44,
    metalness: 0.05,
    envMapIntensity: 1.05,
  });
  const darkWalnutMat = new THREE.MeshStandardMaterial({
    color: "#3d2218",
    map: woodTexture,
    roughness: 0.48,
    metalness: 0.04,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: "#cfa76f",
    roughness: 0.22,
    metalness: 0.88,
    envMapIntensity: 1.25,
  });
  const antiqueBrassMat = new THREE.MeshStandardMaterial({
    color: "#b78f58",
    roughness: 0.3,
    metalness: 0.84,
    envMapIntensity: 1.1,
  });

  // =========================================================================
  // 1. SPACIOUS ROMANTIC WRITING STUDIO ARCHITECTURE (Window pushed back to z = -2.65)
  // =========================================================================
  const roomGroup = new THREE.Group();
  roomGroup.name = "writing-room-shell";

  const wallMaterial = new THREE.MeshStandardMaterial({
    color: initialEnv.wallTint,
    roughness: 0.88,
    metalness: 0.02,
  });
  const trimMaterial = new THREE.MeshStandardMaterial({
    color: initialEnv.trimTint,
    roughness: 0.62,
    metalness: 0.05,
  });

  const BACK_WALL_Z = -2.65;
  const WINDOW_HALF_W = 1.84;
  const WINDOW_BOTTOM_Y = 0.58;
  const WINDOW_TOP_Y = 3.04;

  // Back plaster wall framing wide panoramic garden window (exact non-overlapping seams: x in [-4.56, -1.84], [-1.84, 1.84], [1.84, 4.56])
  const leftBackWall = new THREE.Mesh(
    new THREE.BoxGeometry(2.72, 3.9, 0.18),
    wallMaterial
  );
  leftBackWall.position.set(-3.2, 1.95, BACK_WALL_Z);
  leftBackWall.receiveShadow = true;
  roomGroup.add(leftBackWall);

  const rightBackWall = new THREE.Mesh(
    new THREE.BoxGeometry(2.72, 3.9, 0.18),
    wallMaterial
  );
  rightBackWall.position.set(3.2, 1.95, BACK_WALL_Z);
  rightBackWall.receiveShadow = true;
  roomGroup.add(rightBackWall);

  const lowerBackWall = new THREE.Mesh(
    new THREE.BoxGeometry(WINDOW_HALF_W * 2, WINDOW_BOTTOM_Y, 0.18),
    wallMaterial
  );
  lowerBackWall.position.set(0, WINDOW_BOTTOM_Y / 2, BACK_WALL_Z);
  lowerBackWall.receiveShadow = true;
  roomGroup.add(lowerBackWall);

  const upperHeader = new THREE.Mesh(
    new THREE.BoxGeometry(WINDOW_HALF_W * 2, 0.86, 0.18),
    wallMaterial
  );
  upperHeader.position.set(0, 3.47, BACK_WALL_Z);
  roomGroup.add(upperHeader);

  // Side walls & ceiling enclosure
  const sideLeftWall = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 3.9, 6.9),
    wallMaterial
  );
  sideLeftWall.position.set(-4.65, 1.95, 0.7);
  sideLeftWall.receiveShadow = true;
  roomGroup.add(sideLeftWall);

  const sideRightWall = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 3.9, 6.9),
    wallMaterial
  );
  sideRightWall.position.set(4.65, 1.95, 0.7);
  sideRightWall.receiveShadow = true;
  roomGroup.add(sideRightWall);

  const ceilingMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(9.6, 7.2),
    trimMaterial
  );
  ceilingMesh.rotation.x = Math.PI / 2;
  ceilingMesh.position.set(0, 3.85, 0.7);
  roomGroup.add(ceilingMesh);

  // Dado chair rail on exposed back wall segments flanking bookcases (no overlap through bookcases)
  for (const side of [-1, 1]) {
    const innerDado = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.05, 0.04),
      trimMaterial
    );
    innerDado.position.set(side * 2.11, 0.88, BACK_WALL_Z + 0.11);
    roomGroup.add(innerDado);

    const outerDado = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.05, 0.04),
      trimMaterial
    );
    outerDado.position.set(side * 4.18, 0.88, BACK_WALL_Z + 0.11);
    roomGroup.add(outerDado);
  }

  const backCrown = new THREE.Mesh(
    new THREE.BoxGeometry(9.12, 0.1, 0.09),
    trimMaterial
  );
  backCrown.position.set(0, 3.8, BACK_WALL_Z + 0.135);
  roomGroup.add(backCrown);

  for (const side of [-1, 1]) {
    const sideDado = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.05, 6.8),
      trimMaterial
    );
    sideDado.position.set(side * 4.54, 0.88, 0.7);
    roomGroup.add(sideDado);

    const sideBaseboard = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.14, 6.8),
      trimMaterial
    );
    sideBaseboard.position.set(side * 4.54, 0.07, 0.7);
    roomGroup.add(sideBaseboard);

    // Classic wall wainscoting panel frames
    for (const pz of [-1.45, 0.25, 1.95]) {
      const wPanel = new THREE.Mesh(
        new THREE.BoxGeometry(0.024, 0.56, 1.15),
        trimMaterial
      );
      wPanel.position.set(side * 4.545, 0.48, pz);
      roomGroup.add(wPanel);
    }
  }

  // Aged Wide-Plank Hardwood Flooring
  const floorMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(10.2, 7.6),
    new THREE.MeshStandardMaterial({
      map: floorTexture,
      roughness: 0.56,
      metalness: 0.04,
      envMapIntensity: 0.75,
    })
  );
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.set(0, 0, 0.65);
  floorMesh.receiveShadow = true;
  roomGroup.add(floorMesh);

  // Vintage Woven Aubusson Rug Extending Behind Desk Toward Window
  const rugMesh = new THREE.Mesh(
    new THREE.BoxGeometry(3.48, 0.008, 2.58),
    new THREE.MeshStandardMaterial({
      map: rugTexture,
      roughness: 0.94,
      metalness: 0.0,
    })
  );
  rugMesh.position.set(0, 0.006, -0.45);
  rugMesh.receiveShadow = true;
  roomGroup.add(rugMesh);

  // Grand French Garden Window Casing, Stepped Sill & Unobstructed Mullions
  const windowSill = new THREE.Mesh(
    new THREE.BoxGeometry(3.96, 0.075, 0.34),
    trimMaterial
  );
  windowSill.position.set(0, WINDOW_BOTTOM_Y + 0.015, BACK_WALL_Z + 0.05);
  windowSill.castShadow = true;
  windowSill.receiveShadow = true;
  roomGroup.add(windowSill);

  const windowApron = new THREE.Mesh(
    new THREE.BoxGeometry(3.78, 0.09, 0.05),
    trimMaterial
  );
  windowApron.position.set(0, WINDOW_BOTTOM_Y - 0.05, BACK_WALL_Z + 0.115);
  roomGroup.add(windowApron);

  // Side jambs & subtle French sidelight dividers (leaving wide 1.84m center pane unobstructed!)
  const jambPositions: Array<{ x: number; w: number }> = [
    { x: -WINDOW_HALF_W, w: 0.095 },
    { x: -0.92, w: 0.044 },
    { x: 0.92, w: 0.044 },
    { x: WINDOW_HALF_W, w: 0.095 },
  ];
  for (const { x, w } of jambPositions) {
    const post = new THREE.Mesh(
      new THREE.BoxGeometry(w, WINDOW_TOP_Y - WINDOW_BOTTOM_Y + 0.04, 0.12),
      trimMaterial
    );
    post.position.set(x, (WINDOW_BOTTOM_Y + WINDOW_TOP_Y) / 2, BACK_WALL_Z + 0.01);
    post.castShadow = true;
    roomGroup.add(post);
  }

  // Transom & top crown bar (at y = 2.48 & 3.04 so central sightline stays completely open)
  for (const cy of [2.48, WINDOW_TOP_Y]) {
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(
        WINDOW_HALF_W * 2 + 0.12,
        cy === WINDOW_TOP_Y ? 0.1 : 0.042,
        0.12
      ),
      trimMaterial
    );
    bar.position.set(0, cy, BACK_WALL_Z + 0.01);
    bar.castShadow = true;
    roomGroup.add(bar);
  }

  // Crystal Window Glass
  const glassMaterial = new THREE.MeshPhysicalMaterial({
    color: "#ffffff",
    transparent: true,
    opacity: isSoftwareGl ? 0.13 : 0.1,
    roughness: 0.07,
    metalness: 0.04,
    reflectivity: 0.92,
    depthWrite: false,
  });
  const windowGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(WINDOW_HALF_W * 2 - 0.04, WINDOW_TOP_Y - WINDOW_BOTTOM_Y - 0.04),
    glassMaterial
  );
  windowGlass.position.set(0, (WINDOW_BOTTOM_Y + WINDOW_TOP_Y) / 2, BACK_WALL_Z + 0.01);
  roomGroup.add(windowGlass);

  // Brass Curtain Rod, Finials & Flowing Pleated Linen Drapes Framing Outside the Glass
  const curtainRod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.016, 0.016, 4.52, 14),
    brassMat
  );
  curtainRod.rotation.z = Math.PI / 2;
  curtainRod.position.set(0, 3.22, BACK_WALL_Z + 0.22);
  roomGroup.add(curtainRod);

  for (const side of [-1, 1]) {
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.034, 14, 12), brassMat);
    finial.position.set(side * 2.28, 3.22, BACK_WALL_Z + 0.22);
    roomGroup.add(finial);
  }

  const curtainMat = new THREE.MeshPhysicalMaterial({
    color: "#f2e7d8",
    map: curtainTexture,
    roughness: 0.88,
    sheen: 0.45,
    sheenColor: new THREE.Color("#fff9f0"),
    side: THREE.DoubleSide,
  });

  for (const side of [-1, 1]) {
    const curtainGroup = new THREE.Group();
    for (let fold = 0; fold < 5; fold += 1) {
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.064, 0.086, 3.16, 12, 1, true),
        curtainMat
      );
      col.position.set(
        side * (1.8 + fold * 0.095),
        1.6,
        BACK_WALL_Z + 0.22 + (fold % 2) * 0.026
      );
      col.scale.set(0.86, 1, 0.54);
      col.castShadow = true;
      col.receiveShadow = true;
      curtainGroup.add(col);
    }
    const tieback = new THREE.Mesh(
      new THREE.TorusGeometry(0.135, 0.012, 8, 20, Math.PI * 1.15),
      antiqueBrassMat
    );
    tieback.rotation.x = Math.PI / 2;
    tieback.rotation.z = side === -1 ? -Math.PI * 0.1 : Math.PI * 0.9;
    tieback.position.set(side * 1.98, 1.32, BACK_WALL_Z + 0.23);
    curtainGroup.add(tieback);
    roomGroup.add(curtainGroup);
  }

  // Low Cushioned Mahogany & Linen Window Bench (placed well below sill height 0.58)
  const windowBench = new THREE.Group();
  windowBench.position.set(0, 0, BACK_WALL_Z + 0.44);
  addContactShadow(windowBench, shadowTexture, 1.72, 0.56, 0, 0.009, 0, 0.44);

  const benchFrame = new THREE.Mesh(
    new THREE.BoxGeometry(1.56, 0.06, 0.42),
    darkWalnutMat
  );
  benchFrame.position.y = 0.34;
  benchFrame.castShadow = true;
  benchFrame.receiveShadow = true;
  windowBench.add(benchFrame);

  const benchCushion = new THREE.Mesh(
    new THREE.BoxGeometry(1.48, 0.065, 0.38),
    new THREE.MeshStandardMaterial({
      map: blotterTexture,
      color: "#ede2d3",
      roughness: 0.9,
    })
  );
  benchCushion.position.y = 0.395;
  benchCushion.castShadow = true;
  benchCushion.receiveShadow = true;
  windowBench.add(benchCushion);

  for (const [bx, bz] of [
    [-0.68, -0.15],
    [0.68, -0.15],
    [-0.68, 0.15],
    [0.68, 0.15],
  ] as const) {
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.017, 0.32, 10),
      darkWalnutMat
    );
    leg.position.set(bx, 0.16, bz);
    leg.castShadow = true;
    windowBench.add(leg);
  }
  roomGroup.add(windowBench);

  // Built-in Flanking Antique Mahogany Bookcases (cleanly seated 1.5cm forward of wall front face -2.56 -> no Z-fighting)
  const bookGeo = new THREE.BoxGeometry(0.036, 0.24, 0.18);
  const bookMat = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    roughness: 0.72,
    metalness: 0.04,
  });
  const totalBookInstances = 72;
  const booksInstanced = new THREE.InstancedMesh(bookGeo, bookMat, totalBookInstances);
  booksInstanced.castShadow = true;
  booksInstanced.receiveShadow = true;

  const bookPalette = [
    "#6e2a35",
    "#2f483b",
    "#2e3e57",
    "#8e6641",
    "#cbb99c",
    "#573128",
    "#4b5b49",
    "#783b4a",
  ];
  const bookDummy = new THREE.Object3D();
  const tempColor = new THREE.Color();
  let bookIdx = 0;

  for (const side of [-1, 1]) {
    const caseX = side * 3.08;
    const caseZ = BACK_WALL_Z + 0.31; // = -2.34; backBoard back face sits at -2.545 vs wall front at -2.56
    const bookcase = new THREE.Group();
    bookcase.position.set(caseX, 0, caseZ);

    // Backboard & outer frame (zero coplanar faces with back wall)
    const backBoard = new THREE.Mesh(
      new THREE.BoxGeometry(1.24, 3.08, 0.036),
      darkWalnutMat
    );
    backBoard.position.set(0, 1.56, -0.187);
    bookcase.add(backBoard);

    for (const px of [-0.65, 0.65]) {
      const pilaster = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 3.12, 0.39),
        walnutMat
      );
      pilaster.position.set(px, 1.56, -0.01);
      pilaster.castShadow = true;
      pilaster.receiveShadow = true;
      bookcase.add(pilaster);
    }

    const cornice = new THREE.Mesh(
      new THREE.BoxGeometry(1.42, 0.11, 0.43),
      walnutMat
    );
    cornice.position.set(0, 3.16, 0.01);
    bookcase.add(cornice);

    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(1.38, 0.14, 0.39),
      darkWalnutMat
    );
    plinth.position.set(0, 0.075, -0.01);
    bookcase.add(plinth);

    const shelfHeights = [0.68, 1.28, 1.88, 2.48, 3.06];
    for (const sy of shelfHeights) {
      const shelf = new THREE.Mesh(
        new THREE.BoxGeometry(1.24, 0.036, 0.34),
        walnutMat
      );
      shelf.position.set(0, sy, 0.005);
      shelf.receiveShadow = true;
      bookcase.add(shelf);
    }

    // Populate shelf rows with instanced antique books cleanly seated in front of backboard
    const populatedRows = [0.7, 1.3, 1.9, 2.5];
    populatedRows.forEach((rowY, rIdx) => {
      const countInRow = 9;
      for (let b = 0; b < countInRow && bookIdx < totalBookInstances; b += 1) {
        const hScale = 0.85 + ((bookIdx * 17 + rIdx * 7) % 10) * 0.035;
        const tScale = 0.8 + ((bookIdx * 13) % 7) * 0.08;
        const bx = caseX - 0.48 + b * 0.095 + (b % 3) * 0.008;
        const tilt = b === countInRow - 1 ? side * 0.18 : 0;
        bookDummy.position.set(
          bx + (tilt !== 0 ? side * 0.02 : 0),
          rowY + 0.12 * hScale,
          caseZ + 0.015
        );
        bookDummy.rotation.set(0, 0, tilt);
        bookDummy.scale.set(tScale, hScale, 0.92 + (b % 3) * 0.05);
        bookDummy.updateMatrix();
        booksInstanced.setMatrixAt(bookIdx, bookDummy.matrix);
        tempColor.set(bookPalette[(bookIdx + rIdx * 2) % bookPalette.length]);
        booksInstanced.setColorAt(bookIdx, tempColor);
        bookIdx += 1;
      }
    });

    // Small decorative ceramic/brass keepsake on shelf 2 right corner
    const keepsake = new THREE.Mesh(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0, 0),
          new THREE.Vector2(0.035, 0),
          new THREE.Vector2(0.052, 0.07),
          new THREE.Vector2(0.026, 0.14),
          new THREE.Vector2(0.034, 0.16),
        ],
        16
      ),
      brassMat
    );
    keepsake.position.set(0.45, 1.318, 0.025);
    bookcase.add(keepsake);

    roomGroup.add(bookcase);
  }
  booksInstanced.count = bookIdx;
  booksInstanced.instanceMatrix.needsUpdate = true;
  if (booksInstanced.instanceColor) {
    booksInstanced.instanceColor.needsUpdate = true;
  }
  roomGroup.add(booksInstanced);

  scene.add(roomGroup);

  // =========================================================================
  // 2. HIGH-RESOLUTION OUTDOOR GARDEN SCENERY & WEATHER ATMOSPHERE
  // =========================================================================
  const gardenGroup = new THREE.Group();
  gardenGroup.name = "garden-panorama";

  const skyBackdropMaterial = new THREE.MeshBasicMaterial({
    map: skyTexture,
    depthWrite: false,
    fog: false,
  });
  // Exact 16:9 panoramic window backdrop framed cleanly behind the deep window
  const sceneryPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(12.8, 7.2),
    skyBackdropMaterial
  );
  sceneryPlane.position.set(0, 1.98, -5.45);
  gardenGroup.add(sceneryPlane);

  const beamCanvas = document.createElement("canvas");
  beamCanvas.width = 256;
  beamCanvas.height = 256;
  const beamCtx = beamCanvas.getContext("2d");
  if (beamCtx) {
    const grad = beamCtx.createRadialGradient(128, 74, 8, 128, 118, 128);
    grad.addColorStop(0, "rgba(255, 244, 210, 0.55)");
    grad.addColorStop(0.45, "rgba(255, 228, 180, 0.18)");
    grad.addColorStop(1, "rgba(255, 228, 180, 0)");
    beamCtx.fillStyle = grad;
    beamCtx.fillRect(0, 0, 256, 256);
  }
  const beamTexture = new THREE.CanvasTexture(beamCanvas);
  beamTexture.colorSpace = THREE.SRGBColorSpace;
  disposableTextures.push(beamTexture);

  const sunBeamMaterial = new THREE.MeshBasicMaterial({
    map: beamTexture,
    color: initialEnv.skyGlow,
    transparent: true,
    opacity: initialEnv.id === "rainy-afternoon" ? 0.04 : 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const sunBeamPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 4.2),
    sunBeamMaterial
  );
  sunBeamPlane.position.set(0.2, 2.2, -3.65);
  gardenGroup.add(sunBeamPlane);

  // Subtle window-pane raindrop streaks & mist overlay (active in Rainy mood)
  const rainCanvas = document.createElement("canvas");
  rainCanvas.width = 256;
  rainCanvas.height = 256;
  const rainCtx = rainCanvas.getContext("2d");
  if (rainCtx) {
    rainCtx.clearRect(0, 0, 256, 256);
    rainCtx.strokeStyle = "rgba(225, 238, 250, 0.38)";
    rainCtx.lineWidth = 1.2;
    for (let i = 0; i < 65; i += 1) {
      const rx = ((i * 53) % 248) + 4;
      const ry = (i * 89) % 240;
      const rLen = 14 + (i % 4) * 8;
      rainCtx.beginPath();
      rainCtx.moveTo(rx, ry);
      rainCtx.lineTo(rx - 2, ry + rLen);
      rainCtx.stroke();
    }
    rainCtx.fillStyle = "rgba(235, 244, 252, 0.45)";
    for (let i = 0; i < 40; i += 1) {
      const dx = ((i * 71) % 246) + 5;
      const dy = ((i * 113) % 246) + 5;
      rainCtx.beginPath();
      rainCtx.arc(dx, dy, (i % 2) + 0.9, 0, Math.PI * 2);
      rainCtx.fill();
    }
  }
  const rainGlassTexture = new THREE.CanvasTexture(rainCanvas);
  rainGlassTexture.wrapS = THREE.RepeatWrapping;
  rainGlassTexture.wrapT = THREE.RepeatWrapping;
  rainGlassTexture.repeat.set(2.4, 1.8);

  const rainGlassMaterial = new THREE.MeshBasicMaterial({
    map: rainGlassTexture,
    transparent: true,
    opacity: initialEnv.id === "rainy-afternoon" ? 0.55 : 0,
    depthWrite: false,
    fog: false,
  });
  const rainGlassPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(WINDOW_HALF_W * 2 - 0.06, WINDOW_TOP_Y - WINDOW_BOTTOM_Y - 0.06),
    rainGlassMaterial
  );
  rainGlassPlane.position.set(0, (WINDOW_BOTTOM_Y + WINDOW_TOP_Y) / 2, BACK_WALL_Z - 0.02);
  gardenGroup.add(rainGlassPlane);

  // Subtle Animated Weather Particles outside the window
  const particleCount = 64;
  const particleGeo = new THREE.BoxGeometry(0.011, 0.085, 0.011);
  const particleMat = new THREE.MeshBasicMaterial({
    color: "#fff4d9",
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    fog: false,
  });
  const particlesMesh = new THREE.InstancedMesh(particleGeo, particleMat, particleCount);
  particlesMesh.frustumCulled = false;
  const particleSeeds = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i += 1) {
    particleSeeds[i * 3] = -2.4 + ((i * 73) % 100) * 0.048;
    particleSeeds[i * 3 + 1] = 0.72 + ((i * 37) % 100) * 0.024;
    particleSeeds[i * 3 + 2] = -2.95 - ((i * 53) % 100) * 0.014;
  }
  gardenGroup.add(particlesMesh);

  scene.add(gardenGroup);

  // =========================================================================
  // 3. FOREGROUND MAHOGANY WRITING DESK & HEIRLOOM STUDIO ACCESSORIES
  // =========================================================================
  const deskGroup = new THREE.Group();
  deskGroup.name = "writing-desk";

  // Desk floor contact shadow
  addContactShadow(deskGroup, shadowTexture, 2.48, 1.32, 0, 0.01, 0, 0.42);

  // Polished Mahogany Tabletop (top sits exactly at DESK_SURFACE_Y = 0.72)
  const tabletop = new THREE.Mesh(
    new THREE.BoxGeometry(2.36, 0.056, 1.2),
    walnutMat
  );
  tabletop.position.set(0, DESK_SURFACE_Y - 0.028, 0);
  tabletop.receiveShadow = true;
  tabletop.castShadow = true;
  deskGroup.add(tabletop);

  // Beveled bullnose edge cornice under tabletop rim
  const rimCornice = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.022, 1.24),
    darkWalnutMat
  );
  rimCornice.position.set(0, DESK_SURFACE_Y - 0.058, 0);
  rimCornice.castShadow = true;
  deskGroup.add(rimCornice);

  // Carved apron with three inlaid drawer panels & champagne-gold bail pulls
  const apron = new THREE.Mesh(
    new THREE.BoxGeometry(2.16, 0.115, 1.02),
    darkWalnutMat
  );
  apron.position.set(0, DESK_SURFACE_Y - 0.12, 0);
  apron.castShadow = true;
  deskGroup.add(apron);

  for (const dx of [-0.68, 0, 0.68]) {
    for (const faceZ of [-0.515, 0.515]) {
      const drawerPanel = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.078, 0.018),
        walnutMat
      );
      drawerPanel.position.set(dx, DESK_SURFACE_Y - 0.12, faceZ);
      deskGroup.add(drawerPanel);

      const escutcheon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.012, 0.012, 0.008, 12),
        brassMat
      );
      escutcheon.rotation.x = Math.PI / 2;
      escutcheon.position.set(dx, DESK_SURFACE_Y - 0.12, faceZ + Math.sign(faceZ) * 0.012);
      deskGroup.add(escutcheon);

      const pullRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.014, 0.003, 6, 14),
        brassMat
      );
      pullRing.position.set(dx, DESK_SURFACE_Y - 0.132, faceZ + Math.sign(faceZ) * 0.016);
      deskGroup.add(pullRing);
    }
  }

  // Turned Fluted Mahogany Legs with Brass Sabot Foot Caps
  const legProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.021, 0),
    new THREE.Vector2(0.026, 0.08),
    new THREE.Vector2(0.022, 0.18),
    new THREE.Vector2(0.036, 0.42),
    new THREE.Vector2(0.031, 0.52),
    new THREE.Vector2(0.041, 0.61),
    new THREE.Vector2(0.041, 0.64),
  ];
  const legGeo = new THREE.LatheGeometry(legProfile, 16);
  const sabotGeo = new THREE.CylinderGeometry(0.024, 0.021, 0.055, 14);
  const legPositions: Array<[number, number]> = [
    [-0.98, -0.44],
    [0.98, -0.44],
    [-0.98, 0.44],
    [0.98, 0.44],
  ];
  for (const [lx, lz] of legPositions) {
    const leg = new THREE.Mesh(legGeo, darkWalnutMat);
    leg.position.set(lx, 0.005, lz);
    leg.castShadow = true;
    deskGroup.add(leg);

    const sabot = new THREE.Mesh(sabotGeo, antiqueBrassMat);
    sabot.position.set(lx, 0.032, lz);
    deskGroup.add(sabot);
  }

  // Linen & Stitched Calfskin Desk Blotter Pad (top at BLOTTER_SURFACE_Y = 0.728)
  const blotterMat = new THREE.MeshStandardMaterial({
    map: blotterTexture,
    roughness: 0.88,
    metalness: 0.02,
  });
  const blotter = new THREE.Mesh(
    new THREE.BoxGeometry(1.24, 0.008, 0.78),
    blotterMat
  );
  blotter.position.set(-0.02, DESK_SURFACE_Y + 0.004, 0.03);
  blotter.receiveShadow = true;
  deskGroup.add(blotter);

  for (const cx of [-0.625, 0.585]) {
    for (const cz of [-0.345, 0.405]) {
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(0.038, 0.01, 0.038),
        brassMat
      );
      cap.position.set(cx, DESK_SURFACE_Y + 0.0045, cz);
      deskGroup.add(cap);
    }
  }

  // -------------------------------------------------------------------------
  // UPGRADED LUXURY TABLE LAMP (Left Rear Desk Corner: -0.92, DESK_SURFACE_Y, -0.38)
  // -------------------------------------------------------------------------
  const lampGroup = new THREE.Group();
  lampGroup.position.set(-0.92, DESK_SURFACE_Y, -0.38);
  addContactShadow(lampGroup, shadowTexture, 0.22, 0.22, 0, 0.001, 0, 0.55);

  const lampPedestalProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.078, 0),
    new THREE.Vector2(0.075, 0.012),
    new THREE.Vector2(0.062, 0.022),
    new THREE.Vector2(0.036, 0.038),
    new THREE.Vector2(0.022, 0.068),
    new THREE.Vector2(0.044, 0.125),
    new THREE.Vector2(0.039, 0.165),
    new THREE.Vector2(0.018, 0.205),
    new THREE.Vector2(0.014, 0.285),
    new THREE.Vector2(0.026, 0.296),
    new THREE.Vector2(0.016, 0.308),
  ];
  const lampPedestal = new THREE.Mesh(
    new THREE.LatheGeometry(lampPedestalProfile, 26),
    brassMat
  );
  lampPedestal.castShadow = true;
  lampPedestal.receiveShadow = true;
  lampGroup.add(lampPedestal);

  // Brass harp arms supporting shade
  const harpCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.045, 0.305, 0),
    new THREE.Vector3(-0.068, 0.365, 0),
    new THREE.Vector3(0, 0.448, 0),
    new THREE.Vector3(0.068, 0.365, 0),
    new THREE.Vector3(0.045, 0.305, 0),
  ]);
  const lampHarp = new THREE.Mesh(
    new THREE.TubeGeometry(harpCurve, 22, 0.0035, 8, false),
    antiqueBrassMat
  );
  lampGroup.add(lampHarp);

  // Dual delicate pull-chains with acorn finials
  for (const cx of [-0.024, 0.024]) {
    const chain = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0014, 0.0014, 0.068, 6),
      antiqueBrassMat
    );
    chain.position.set(cx, 0.268, 0.016);
    lampGroup.add(chain);

    const tassel = new THREE.Mesh(
      new THREE.SphereGeometry(0.0045, 8, 8),
      brassMat
    );
    tassel.position.set(cx, 0.233, 0.016);
    lampGroup.add(tassel);
  }

  // Warm Frosted Filament Bulb
  const lampBulbMaterial = new THREE.MeshStandardMaterial({
    color: "#fff7e4",
    emissive: initialEnv.lampColor,
    emissiveIntensity: initialEnv.isNight ? 2.0 : 0.85,
    roughness: 0.22,
  });
  const lampBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.026, 14, 12),
    lampBulbMaterial
  );
  lampBulb.scale.y = 1.25;
  lampBulb.position.set(0, 0.345, 0);
  lampGroup.add(lampBulb);

  // Pleated Linen Empire Lampshade + Brass Trim Rings + Top Finial
  const lampShadeMaterial = new THREE.MeshStandardMaterial({
    color: "#f4ead7",
    map: shadeTexture,
    emissive: initialEnv.lampColor,
    emissiveMap: shadeTexture,
    emissiveIntensity: initialEnv.isNight ? 0.68 : 0.24,
    roughness: 0.72,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const lampShade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.098, 0.154, 0.168, 32, 1, true),
    lampShadeMaterial
  );
  lampShade.position.set(0, 0.372, 0);
  lampShade.castShadow = true;
  lampGroup.add(lampShade);

  const shadeTopRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.098, 0.0035, 8, 32),
    brassMat
  );
  shadeTopRing.rotation.x = Math.PI / 2;
  shadeTopRing.position.set(0, 0.456, 0);
  lampGroup.add(shadeTopRing);

  const shadeBotRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.154, 0.004, 8, 32),
    brassMat
  );
  shadeBotRing.rotation.x = Math.PI / 2;
  shadeBotRing.position.set(0, 0.288, 0);
  lampGroup.add(shadeBotRing);

  const lampFinial = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.011, 0),
        new THREE.Vector2(0.006, 0.009),
        new THREE.Vector2(0.012, 0.018),
        new THREE.Vector2(0, 0.032),
      ],
      14
    ),
    brassMat
  );
  lampFinial.position.set(0, 0.455, 0);
  lampGroup.add(lampFinial);

  deskGroup.add(lampGroup);

  // -------------------------------------------------------------------------
  // UPGRADED BOTANICAL GARDEN ROSES IN FLUTED CRYSTAL VASE (Right Rear: 0.78, DESK_SURFACE_Y, -0.36)
  // -------------------------------------------------------------------------
  const flowerGroup = new THREE.Group();
  flowerGroup.position.set(0.78, DESK_SURFACE_Y, -0.36);
  addContactShadow(flowerGroup, shadowTexture, 0.15, 0.15, 0, 0.001, 0, 0.46);

  // Thick solid crystal base foot
  const vaseFoot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.044, 0.048, 0.016, 24),
    new THREE.MeshPhysicalMaterial({
      color: "#eef3f5",
      roughness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.75,
    })
  );
  vaseFoot.position.y = 0.008;
  flowerGroup.add(vaseFoot);

  // Translucent water volume + meniscus inside vase
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: "#dce8ec",
    transparent: true,
    opacity: 0.34,
    roughness: 0.05,
    metalness: 0.02,
    depthWrite: false,
  });
  const waterBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.046, 0.042, 0.108, 22),
    waterMat
  );
  waterBody.position.y = 0.07;
  flowerGroup.add(waterBody);

  // Sculpted Fluted Crystal Glass Vase Outer Body
  const vaseProfile = [
    new THREE.Vector2(0.044, 0.014),
    new THREE.Vector2(0.056, 0.062),
    new THREE.Vector2(0.052, 0.118),
    new THREE.Vector2(0.034, 0.165),
    new THREE.Vector2(0.043, 0.195),
    new THREE.Vector2(0.039, 0.197),
  ];
  const vaseGlassMat = new THREE.MeshPhysicalMaterial({
    color: "#f6fafb",
    roughness: 0.07,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: isSoftwareGl ? 0.44 : 0.36,
    envMapIntensity: 1.5,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const vaseMesh = new THREE.Mesh(
    new THREE.LatheGeometry(vaseProfile, 26),
    vaseGlassMat
  );
  vaseMesh.castShadow = true;
  vaseMesh.receiveShadow = true;
  flowerGroup.add(vaseMesh);

  // Botanical Materials & Shared Sculpted Petal/Leaf Geometries
  const stemMat = new THREE.MeshStandardMaterial({
    color: "#435e3d",
    roughness: 0.74,
  });
  const leafMat = new THREE.MeshStandardMaterial({
    color: "#57734d",
    roughness: 0.62,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const calyxMat = new THREE.MeshStandardMaterial({
    color: "#4f6d45",
    roughness: 0.68,
    side: THREE.DoubleSide,
  });

  const innerPetalGeo = createCuppedPetalGeometry(0.018, 0.024, 0.008, 0.0015);
  const midPetalGeo = createCuppedPetalGeometry(0.026, 0.03, 0.0095, 0.0038);
  const outerPetalGeo = createCuppedPetalGeometry(0.031, 0.033, 0.009, 0.0062);
  const leafGeo = createCurvedLeafGeometry(0.024, 0.046);
  const sepalGeo = createCurvedLeafGeometry(0.009, 0.02);

  const roseSpecs: Array<{
    headPos: [number, number, number];
    baseOffset: [number, number];
    tilt: [number, number];
    scale: number;
    innerColor: string;
    outerColor: string;
  }> = [
    {
      headPos: [-0.032, 0.278, 0.018],
      baseOffset: [0.014, -0.01],
      tilt: [0.22, 0.25],
      scale: 1.05,
      innerColor: "#cf697e",
      outerColor: "#eab2be",
    },
    {
      headPos: [0.028, 0.305, -0.015],
      baseOffset: [-0.012, 0.012],
      tilt: [-0.14, -0.22],
      scale: 1.12,
      innerColor: "#db7b90",
      outerColor: "#f0c2cb",
    },
    {
      headPos: [0.002, 0.255, 0.036],
      baseOffset: [-0.004, -0.014],
      tilt: [0.34, -0.04],
      scale: 0.96,
      innerColor: "#e6b9b4",
      outerColor: "#f7ebe4",
    },
    {
      headPos: [-0.046, 0.242, -0.026],
      baseOffset: [0.016, 0.012],
      tilt: [-0.24, 0.32],
      scale: 0.88,
      innerColor: "#bf5b72",
      outerColor: "#df93a3",
    },
    {
      headPos: [0.042, 0.252, 0.024],
      baseOffset: [-0.015, -0.008],
      tilt: [0.24, -0.3],
      scale: 0.82,
      innerColor: "#d98295",
      outerColor: "#f1c7cf",
    },
  ];

  roseSpecs.forEach((spec, idx) => {
    const [hx, hy, hz] = spec.headPos;
    const [bx, bz] = spec.baseOffset;

    // Curved organic stem descending cleanly into vase water
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(bx, 0.032, bz),
      new THREE.Vector3(bx * 0.45, 0.125, bz * 0.45),
      new THREE.Vector3(hx * 0.58, (0.19 + hy) * 0.52, hz * 0.58),
      new THREE.Vector3(hx, hy - 0.006, hz),
    ]);
    const stemMesh = new THREE.Mesh(
      new THREE.TubeGeometry(stemCurve, 12, 0.0026, 6, false),
      stemMat
    );
    stemMesh.castShadow = true;
    flowerGroup.add(stemMesh);

    // Multi-layered rose blossom with golden-angle spiral petals
    const bloom = new THREE.Group();
    bloom.position.set(hx, hy, hz);
    bloom.rotation.set(spec.tilt[0], idx * 0.8, spec.tilt[1]);
    bloom.scale.setScalar(spec.scale);

    const innerMat = new THREE.MeshStandardMaterial({
      color: spec.innerColor,
      roughness: 0.56,
      side: THREE.DoubleSide,
    });
    const outerMat = new THREE.MeshStandardMaterial({
      color: spec.outerColor,
      roughness: 0.54,
      side: THREE.DoubleSide,
    });

    // Receptacle cup & green calyx sepals
    const receptacle = new THREE.Mesh(
      new THREE.ConeGeometry(0.0075, 0.012, 8),
      calyxMat
    );
    receptacle.rotation.x = Math.PI;
    receptacle.position.y = -0.004;
    bloom.add(receptacle);

    for (let s = 0; s < 4; s += 1) {
      const sa = (s / 4) * Math.PI * 2 + 0.3;
      const sepal = new THREE.Mesh(sepalGeo, calyxMat);
      sepal.position.set(Math.cos(sa) * 0.005, -0.002, Math.sin(sa) * 0.005);
      sepal.rotation.y = -sa + Math.PI / 2;
      sepal.rotation.x = 1.15;
      bloom.add(sepal);
    }

    // Inner tight bud whorl (3 spiral petals)
    for (let p = 0; p < 3; p += 1) {
      const a = p * 2.39996;
      const petal = new THREE.Mesh(innerPetalGeo, innerMat);
      petal.position.set(Math.cos(a) * 0.003, 0.001, Math.sin(a) * 0.003);
      petal.rotation.y = -a + Math.PI / 2;
      petal.rotation.x = 0.24;
      bloom.add(petal);
    }

    // Mid cupped whorl (4 petals)
    for (let p = 0; p < 4; p += 1) {
      const a = p * 1.57 + 0.45;
      const petal = new THREE.Mesh(midPetalGeo, innerMat);
      petal.position.set(Math.cos(a) * 0.0075, -0.001, Math.sin(a) * 0.0075);
      petal.rotation.y = -a + Math.PI / 2;
      petal.rotation.x = 0.52;
      petal.castShadow = true;
      bloom.add(petal);
    }

    // Outer reflexed petals (5 petals)
    for (let p = 0; p < 5; p += 1) {
      const a = (p / 5) * Math.PI * 2 + idx * 0.4;
      const petal = new THREE.Mesh(outerPetalGeo, outerMat);
      petal.position.set(Math.cos(a) * 0.0115, -0.003, Math.sin(a) * 0.0115);
      petal.rotation.y = -a + Math.PI / 2;
      petal.rotation.x = 0.84;
      petal.castShadow = true;
      bloom.add(petal);
    }

    flowerGroup.add(bloom);

    // Arched botanical rose leaves flanking upper stem
    const leafY = hy - 0.048;
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.position.set(hx * 0.82, leafY, hz * 0.82);
    leaf.rotation.set(0.75, idx * 1.35, 0.25);
    leaf.castShadow = true;
    flowerGroup.add(leaf);

    if (idx % 2 === 0) {
      const leaf2 = new THREE.Mesh(leafGeo, leafMat);
      leaf2.scale.setScalar(0.84);
      leaf2.position.set(hx * 0.65, leafY - 0.025, hz * 0.65);
      leaf2.rotation.set(0.85, idx * 1.35 + 2.4, -0.2);
      flowerGroup.add(leaf2);
    }
  });

  // Delicate instanced baby's-breath filler florets tucked around the roses (1 draw call)
  const floretCount = 14;
  const florets = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(0.0042, 0),
    new THREE.MeshStandardMaterial({ color: "#fbf5ec", roughness: 0.72 }),
    floretCount
  );
  const floretDummy = new THREE.Object3D();
  for (let f = 0; f < floretCount; f += 1) {
    const angle = (f / floretCount) * Math.PI * 2;
    const rad = 0.038 + (f % 3) * 0.014;
    floretDummy.position.set(
      Math.cos(angle) * rad,
      0.215 + (f % 4) * 0.022,
      Math.sin(angle) * rad
    );
    floretDummy.scale.setScalar(0.75 + (f % 3) * 0.22);
    floretDummy.updateMatrix();
    florets.setMatrixAt(f, floretDummy.matrix);
  }
  florets.instanceMatrix.needsUpdate = true;
  flowerGroup.add(florets);

  deskGroup.add(flowerGroup);

  // -------------------------------------------------------------------------
  // REGENCY BRASS CHAMBERSTICK & WAX CANDLE (Far Right Rear: 0.96, DESK_SURFACE_Y, -0.38)
  // -------------------------------------------------------------------------
  const candleGroup = new THREE.Group();
  candleGroup.position.set(0.96, DESK_SURFACE_Y, -0.38);
  addContactShadow(candleGroup, shadowTexture, 0.14, 0.14, 0, 0.001, 0, 0.45);

  const candleHolderProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.054, 0),
    new THREE.Vector2(0.056, 0.008),
    new THREE.Vector2(0.044, 0.012),
    new THREE.Vector2(0.015, 0.022),
    new THREE.Vector2(0.013, 0.072),
    new THREE.Vector2(0.028, 0.084),
    new THREE.Vector2(0.022, 0.088),
  ];
  const candleBase = new THREE.Mesh(
    new THREE.LatheGeometry(candleHolderProfile, 20),
    brassMat
  );
  candleBase.castShadow = true;
  candleGroup.add(candleBase);

  const candleRingHandle = new THREE.Mesh(
    new THREE.TorusGeometry(0.014, 0.0028, 8, 16),
    brassMat
  );
  candleRingHandle.position.set(0.058, 0.016, 0);
  candleGroup.add(candleRingHandle);

  const candleStick = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0135, 0.0145, 0.115, 16),
    new THREE.MeshStandardMaterial({ color: "#faf3e7", roughness: 0.48 })
  );
  candleStick.position.y = 0.142;
  candleStick.castShadow = true;
  candleGroup.add(candleStick);

  const candleFlameMesh = new THREE.Mesh(
    new THREE.ConeGeometry(0.0075, 0.026, 10),
    new THREE.MeshBasicMaterial({ color: "#ffda8c" })
  );
  candleFlameMesh.position.y = 0.212;
  candleGroup.add(candleFlameMesh);
  deskGroup.add(candleGroup);

  // -------------------------------------------------------------------------
  // EDITORIAL DESK DRESSING: LEATHER JOURNAL STACK & PETITE BRASS CLOCK (Far Left Side)
  // -------------------------------------------------------------------------
  const sideKeepsakes = new THREE.Group();
  sideKeepsakes.position.set(-0.96, DESK_SURFACE_Y, 0.24);
  sideKeepsakes.rotation.y = 0.22;
  addContactShadow(sideKeepsakes, shadowTexture, 0.28, 0.34, 0, 0.001, 0, 0.44);

  const ledger1 = new THREE.Mesh(
    new THREE.BoxGeometry(0.21, 0.026, 0.27),
    new THREE.MeshStandardMaterial({ color: "#5e2c35", roughness: 0.65 })
  );
  ledger1.position.y = 0.013;
  ledger1.castShadow = true;
  ledger1.receiveShadow = true;
  sideKeepsakes.add(ledger1);

  const ledger2 = new THREE.Mesh(
    new THREE.BoxGeometry(0.185, 0.022, 0.24),
    new THREE.MeshStandardMaterial({ color: "#3d4f43", roughness: 0.68 })
  );
  ledger2.position.set(0.006, 0.037, -0.004);
  ledger2.rotation.y = -0.08;
  ledger2.castShadow = true;
  ledger2.receiveShadow = true;
  sideKeepsakes.add(ledger2);

  // Gold gilt page edge highlight
  const pagesEdge = new THREE.Mesh(
    new THREE.BoxGeometry(0.175, 0.016, 0.228),
    new THREE.MeshStandardMaterial({ color: "#efe3cf", roughness: 0.8 })
  );
  pagesEdge.position.set(0.012, 0.037, -0.004);
  pagesEdge.rotation.y = -0.08;
  sideKeepsakes.add(pagesEdge);

  deskGroup.add(sideKeepsakes);

  // =========================================================================
  // 4. INTERACTIVE FOREGROUND STATIONERY ARTIFACTS
  // =========================================================================

  // A. EDITABLE 3D LETTER PAPER SHEET (Center-Left on Blotter)
  const letterRoot = new THREE.Group();
  letterRoot.position.set(-0.15, BLOTTER_SURFACE_Y + 0.003, 0.02);

  addContactShadow(letterRoot, shadowTexture, 0.42, 0.55, 0, -0.0015, 0, 0.55);

  const letterGeo = new THREE.PlaneGeometry(0.38, 0.5, 1, 6);
  const posAttr = letterGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i += 1) {
    const py = posAttr.getY(i);
    if (py < -0.15) {
      posAttr.setZ(i, Math.pow((-0.15 - py) / 0.1, 2) * 0.004);
    }
  }
  letterGeo.computeVertexNormals();

  const letterMaterial = new THREE.MeshStandardMaterial({
    map: letterTexture,
    roughness: 0.78,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const letterMesh = new THREE.Mesh(letterGeo, letterMaterial);
  letterMesh.rotation.x = -Math.PI / 2;
  letterMesh.castShadow = true;
  letterMesh.receiveShadow = true;
  letterRoot.add(letterMesh);

  const underSheet = new THREE.Mesh(
    new THREE.PlaneGeometry(0.38, 0.5),
    new THREE.MeshStandardMaterial({ color: "#f1e8da", roughness: 0.84 })
  );
  underSheet.rotation.x = -Math.PI / 2;
  underSheet.rotation.z = 0.045;
  underSheet.position.set(-0.008, -0.001, 0.006);
  underSheet.receiveShadow = true;
  letterRoot.add(underSheet);

  tagInteractive(letterRoot, "letter", interactiveMeshes);
  deskGroup.add(letterRoot);

  // B. CUSTOMIZABLE 3D ENVELOPE + ANIMATED FLAP + 3D WAX SEAL
  const envRoot = new THREE.Group();
  envRoot.position.set(0.44, BLOTTER_SURFACE_Y + 0.004, -0.02);
  envRoot.rotation.y = -0.24;

  addContactShadow(envRoot, shadowTexture, 0.36, 0.25, 0, -0.002, 0, 0.58);

  const flipGroup = new THREE.Group();
  envRoot.add(flipGroup);

  const envPalette =
    ENVELOPE_PALETTES[resolveEnvelopeStyle(initialTheme).bodyColor] ??
    ENVELOPE_PALETTES.ivory;
  const waxPalette =
    WAX_SEAL_PALETTES[resolveEnvelopeStyle(initialTheme).waxSeal.color] ??
    WAX_SEAL_PALETTES.blush;

  const envBackMaterial = new THREE.MeshStandardMaterial({
    map: envelopeBackTexture,
    roughness: 0.72,
    metalness: 0.03,
  });
  const envFrontMaterial = new THREE.MeshStandardMaterial({
    map: envelopeFrontTexture,
    roughness: 0.74,
    metalness: 0.03,
  });
  const envSideMaterial = new THREE.MeshStandardMaterial({
    color: envPalette.flapFill,
    roughness: 0.76,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const envBodyGeo = new THREE.BoxGeometry(0.31, 0.007, 0.205);
  const envBodyMesh = new THREE.Mesh(envBodyGeo, [
    envSideMaterial,
    envSideMaterial,
    envBackMaterial,
    envFrontMaterial,
    envSideMaterial,
    envSideMaterial,
  ]);
  envBodyMesh.position.y = 0.0035;
  envBodyMesh.castShadow = true;
  envBodyMesh.receiveShadow = true;
  flipGroup.add(envBodyMesh);

  const envFrontPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.308, 0.203),
    envFrontMaterial
  );
  envFrontPlane.rotation.x = Math.PI / 2;
  envFrontPlane.rotation.z = Math.PI;
  envFrontPlane.position.y = -0.0002;
  flipGroup.add(envFrontPlane);

  const flapPivot = new THREE.Group();
  flapPivot.position.set(0, 0.0078, -0.102);

  const flapShape = new THREE.Shape();
  flapShape.moveTo(-0.154, 0);
  flapShape.lineTo(0.154, 0);
  flapShape.lineTo(0, 0.118);
  flapShape.closePath();

  const flapGeo = new THREE.ExtrudeGeometry(flapShape, {
    depth: 0.0018,
    bevelEnabled: false,
  });
  flapGeo.rotateX(Math.PI / 2);

  const envFlapMesh = new THREE.Mesh(flapGeo, envSideMaterial);
  envFlapMesh.castShadow = true;
  envFlapMesh.receiveShadow = true;
  flapPivot.add(envFlapMesh);
  flipGroup.add(flapPivot);

  const waxSealGroup = new THREE.Group();
  waxSealGroup.position.set(0, 0.003, 0.108);

  const waxMaterial = new THREE.MeshPhysicalMaterial({
    color: waxPalette.swatch,
    roughness: 0.34,
    metalness: 0.05,
    clearcoat: 0.45,
    clearcoatRoughness: 0.25,
  });
  const waxBodyMesh = new THREE.Mesh(
    createWaxSealShapeGeometry(resolveEnvelopeStyle(initialTheme).waxSeal.shape),
    waxMaterial
  );
  waxBodyMesh.castShadow = true;
  waxSealGroup.add(waxBodyMesh);

  const emblemMaterial = new THREE.MeshStandardMaterial({
    color: waxPalette.emblemColor,
    roughness: 0.32,
    metalness: 0.25,
  });
  const waxRingMesh = new THREE.Mesh(
    new THREE.TorusGeometry(0.0155, 0.0018, 8, 24),
    emblemMaterial
  );
  waxRingMesh.rotation.x = Math.PI / 2;
  waxRingMesh.position.y = 0.0076;
  waxSealGroup.add(waxRingMesh);

  const waxEmblemMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0085, 0.0085, 0.0022, 16),
    emblemMaterial
  );
  waxEmblemMesh.position.y = 0.0074;
  waxSealGroup.add(waxEmblemMesh);

  flapPivot.add(waxSealGroup);

  const envelopeRig: WritingRoomRig["envelopeRig"] = {
    root: envRoot,
    flipGroup,
    flapPivot,
    bodyMesh: envBodyMesh,
    bodyFrontMesh: envFrontPlane,
    flapMesh: envFlapMesh,
    waxSealGroup,
    waxBodyMesh,
    waxRingMesh,
    waxEmblemMesh,
    waxMaterial,
    emblemMaterial,
    bodyMaterial: envBackMaterial,
    frontMaterial: envFrontMaterial,
    flapMaterial: envSideMaterial,
  };
  applyEnvelopeMaterialColors(envelopeRig, initialTheme);
  tagInteractive(envRoot, "envelope", interactiveMeshes);
  deskGroup.add(envRoot);

  // -------------------------------------------------------------------------
  // C. UPGRADED ARTISAN BLACK-LACQUERED & CHAMPAGNE-GOLD FOUNTAIN PEN
  // -------------------------------------------------------------------------
  const penGroup = new THREE.Group();
  penGroup.position.set(0.25, BLOTTER_SURFACE_Y, 0.24);
  penGroup.rotation.y = -0.52;
  addContactShadow(penGroup, shadowTexture, 0.21, 0.05, 0.01, 0.001, 0, 0.45);

  // Sculpted Brass Crescent Saddle Pen Rest
  const restShape = new THREE.Shape();
  restShape.moveTo(-0.016, 0);
  restShape.lineTo(0.016, 0);
  restShape.lineTo(0.014, 0.012);
  restShape.quadraticCurveTo(0, 0.003, -0.014, 0.012);
  restShape.closePath();
  const restGeo = new THREE.ExtrudeGeometry(restShape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.0018,
    bevelSize: 0.0015,
    bevelSegments: 2,
  });
  restGeo.translate(0, 0, -0.016);
  restGeo.rotateY(Math.PI / 2);
  const penCradle = new THREE.Mesh(restGeo, antiqueBrassMat);
  penCradle.position.set(-0.01, 0.001, 0);
  penCradle.castShadow = true;
  penGroup.add(penCradle);

  // High-gloss black piano lacquer material
  const lacquerMat = new THREE.MeshPhysicalMaterial({
    color: "#151317",
    roughness: 0.14,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.35,
  });

  // Pen barrel lathe profile (oriented along +X after -Math.PI/2 Z rotation)
  const penBodyProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.0046, 0.005),
    new THREE.Vector2(0.0064, 0.025),
    new THREE.Vector2(0.0078, 0.075),
    new THREE.Vector2(0.0079, 0.106), // center band seat
    new THREE.Vector2(0.0062, 0.112), // tapered grip section
    new THREE.Vector2(0.0053, 0.132),
    new THREE.Vector2(0.0058, 0.135),
    new THREE.Vector2(0.0044, 0.137),
  ];
  const penBarrel = new THREE.Mesh(
    new THREE.LatheGeometry(penBodyProfile, 22),
    lacquerMat
  );
  penBarrel.rotation.z = -Math.PI / 2;
  penBarrel.position.set(-0.076, 0.0152, 0);
  penBarrel.castShadow = true;
  penGroup.add(penBarrel);

  // Blind cap brass finial button
  const blindCapFinial = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0048, 0.0052, 0.006, 16),
    brassMat
  );
  blindCapFinial.rotation.z = Math.PI / 2;
  blindCapFinial.position.set(-0.073, 0.0152, 0);
  penGroup.add(blindCapFinial);

  // Triple champagne-gold center trim rings
  for (const [rx, rad, len] of [
    [0.026, 0.0081, 0.0024],
    [0.031, 0.0083, 0.0045],
    [0.036, 0.0081, 0.0024],
    [0.059, 0.0061, 0.0028],
  ] as const) {
    const ring = new THREE.Mesh(
      new THREE.CylinderGeometry(rad, rad, len, 18),
      brassMat
    );
    ring.rotation.z = Math.PI / 2;
    ring.position.set(rx, 0.0152, 0);
    penGroup.add(ring);
  }

  // Sculpted champagne-gold pocket clip along rear upper barrel
  const clipBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.044, 0.002, 0.0026),
    brassMat
  );
  clipBar.position.set(-0.045, 0.0242, 0);
  penGroup.add(clipBar);

  const clipBall = new THREE.Mesh(
    new THREE.SphereGeometry(0.0024, 10, 8),
    brassMat
  );
  clipBall.position.set(-0.023, 0.023, 0);
  penGroup.add(clipBall);

  // Black ebonite ink feed underneath nib
  const penFeed = new THREE.Mesh(
    new THREE.ConeGeometry(0.0038, 0.02, 10),
    new THREE.MeshStandardMaterial({ color: "#1d1b1e", roughness: 0.72 })
  );
  penFeed.rotation.z = -Math.PI / 2;
  penFeed.scale.set(1, 1, 0.65);
  penFeed.position.set(0.068, 0.0138, 0);
  penGroup.add(penFeed);

  // Engraved spade-profile champagne-gold fountain pen nib
  const nibShape = new THREE.Shape();
  nibShape.moveTo(0, -0.0044);
  nibShape.lineTo(0.011, -0.0052);
  nibShape.quadraticCurveTo(0.021, -0.0022, 0.0255, 0);
  nibShape.quadraticCurveTo(0.021, 0.0022, 0.011, 0.0052);
  nibShape.lineTo(0, 0.0044);
  nibShape.closePath();

  const nibGeo = new THREE.ExtrudeGeometry(nibShape, {
    depth: 0.0014,
    bevelEnabled: true,
    bevelThickness: 0.0004,
    bevelSize: 0.0004,
    bevelSegments: 2,
  });
  nibGeo.rotateX(Math.PI / 2);

  const nibMaterial = new THREE.MeshStandardMaterial({
    map: nibTexture,
    color: "#edd29b",
    roughness: 0.18,
    metalness: 0.92,
    envMapIntensity: 1.35,
  });
  const penNib = new THREE.Mesh(nibGeo, nibMaterial);
  penNib.position.set(0.059, 0.0168, 0);
  penNib.castShadow = true;
  penGroup.add(penNib);

  tagInteractive(penGroup, "pen", interactiveMeshes);
  deskGroup.add(penGroup);

  // -------------------------------------------------------------------------
  // D. TURNED WAX SEAL STAMP TOOL
  // -------------------------------------------------------------------------
  const waxStampGroup = new THREE.Group();
  waxStampGroup.position.set(0.62, BLOTTER_SURFACE_Y, 0.22);
  addContactShadow(waxStampGroup, shadowTexture, 0.075, 0.075, 0, 0.001, 0, 0.45);

  const handleProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.015, 0),
    new THREE.Vector2(0.009, 0.015),
    new THREE.Vector2(0.012, 0.045),
    new THREE.Vector2(0.019, 0.072),
    new THREE.Vector2(0.012, 0.09),
    new THREE.Vector2(0, 0.095),
  ];
  const stampWood = new THREE.Mesh(
    new THREE.LatheGeometry(handleProfile, 20),
    walnutMat
  );
  stampWood.position.y = 0.014;
  stampWood.castShadow = true;
  waxStampGroup.add(stampWood);

  const stampDie = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.022, 0.014, 22),
    brassMat
  );
  stampDie.position.y = 0.007;
  stampDie.castShadow = true;
  waxStampGroup.add(stampDie);

  tagInteractive(waxStampGroup, "wax-stamp", interactiveMeshes);
  deskGroup.add(waxStampGroup);

  // -------------------------------------------------------------------------
  // E. SILK RIBBON SPOOL & TRAILING RIBBON
  // -------------------------------------------------------------------------
  const ribbonGroup = new THREE.Group();
  ribbonGroup.position.set(-0.52, BLOTTER_SURFACE_Y, 0.19);
  ribbonGroup.rotation.y = 0.32;
  addContactShadow(ribbonGroup, shadowTexture, 0.12, 0.12, 0.02, 0.001, 0.01, 0.44);

  const spoolTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.036, 0.005, 22),
    walnutMat
  );
  spoolTop.position.y = 0.046;
  ribbonGroup.add(spoolTop);
  const spoolBot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.036, 0.005, 22),
    walnutMat
  );
  spoolBot.position.y = 0.0025;
  ribbonGroup.add(spoolBot);

  const satinMat = new THREE.MeshPhysicalMaterial({
    color: "#dfadb7",
    roughness: 0.36,
    metalness: 0.05,
    sheen: 0.9,
    sheenColor: new THREE.Color("#fff0f3"),
    side: THREE.DoubleSide,
  });
  const spoolSilk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.028, 0.039, 22),
    satinMat
  );
  spoolSilk.position.y = 0.024;
  spoolSilk.castShadow = true;
  ribbonGroup.add(spoolSilk);

  const ribbonTailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.025, 0.02, 0),
    new THREE.Vector3(0.068, 0.006, 0.028),
    new THREE.Vector3(0.11, 0.003, 0.008),
    new THREE.Vector3(0.145, 0.002, 0.036),
  ]);
  const ribbonTail = new THREE.Mesh(
    new THREE.TubeGeometry(ribbonTailCurve, 14, 0.0055, 6, false),
    satinMat
  );
  ribbonTail.scale.y = 0.35;
  ribbonGroup.add(ribbonTail);

  tagInteractive(ribbonGroup, "ribbon", interactiveMeshes);
  deskGroup.add(ribbonGroup);

  // -------------------------------------------------------------------------
  // F. VINTAGE POSTAL STAMP, INK CASE & FACETED GLASS INKWELL
  // -------------------------------------------------------------------------
  const postalStampGroup = new THREE.Group();
  postalStampGroup.position.set(-0.54, BLOTTER_SURFACE_Y, -0.14);
  postalStampGroup.rotation.y = -0.18;
  addContactShadow(postalStampGroup, shadowTexture, 0.16, 0.11, 0.025, 0.001, 0, 0.45);

  const stampPad = new THREE.Mesh(
    new THREE.BoxGeometry(0.075, 0.012, 0.056),
    brassMat
  );
  stampPad.position.y = 0.006;
  stampPad.castShadow = true;
  postalStampGroup.add(stampPad);

  const stampVelvet = new THREE.Mesh(
    new THREE.BoxGeometry(0.066, 0.004, 0.046),
    new THREE.MeshStandardMaterial({ color: "#7c2b41", roughness: 0.92 })
  );
  stampVelvet.position.y = 0.013;
  postalStampGroup.add(stampVelvet);

  const handStamp = new THREE.Group();
  handStamp.position.set(0.065, 0, 0.01);
  const stampBlock = new THREE.Mesh(
    new THREE.BoxGeometry(0.044, 0.012, 0.032),
    walnutMat
  );
  stampBlock.position.y = 0.006;
  handStamp.add(stampBlock);
  const stampKnob = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.008, 0.042, 14),
    walnutMat
  );
  stampKnob.position.y = 0.032;
  handStamp.add(stampKnob);
  postalStampGroup.add(handStamp);

  // Faceted glass inkwell with brass cap
  const inkwellGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.017, 0.021, 0.028, 8),
    new THREE.MeshPhysicalMaterial({
      color: "#222430",
      roughness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    })
  );
  inkwellGlass.position.set(-0.065, 0.014, -0.006);
  inkwellGlass.castShadow = true;
  postalStampGroup.add(inkwellGlass);

  const inkwellCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.011, 0.012, 0.011, 14),
    brassMat
  );
  inkwellCap.position.set(-0.065, 0.032, -0.006);
  postalStampGroup.add(inkwellCap);

  tagInteractive(postalStampGroup, "postal-stamp", interactiveMeshes);
  deskGroup.add(postalStampGroup);

  scene.add(deskGroup);

  return {
    roomGroup,
    gardenGroup,
    deskGroup,
    wallMaterial,
    trimMaterial,
    glassMaterial,
    skyBackdropMaterial,
    sunBeamMaterial,
    rainGlassMaterial,
    rainGlassTexture,
    lampShadeMaterial,
    lampBulbMaterial,
    candleFlameMesh,
    particlesMesh,
    particleSeeds,
    flowerGroup,
    envelopeRig,
    letterRig: {
      root: letterRoot,
      sheetMesh: letterMesh,
      material: letterMaterial,
    },
    penGroup,
    waxStampGroup,
    ribbonGroup,
    postalStampGroup,
    interactiveMeshes,
    disposableTextures,
  };
}
