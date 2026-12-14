import * as THREE from "three";
import {
  getFrameStyleMeta,
  type AppreciationPublicPortrait,
} from "@/lib/support/appreciation-types";
import {
  createGardenLawnTexture,
  createGardenSkyTexture,
  createGardenStoneTexture,
  createWallPlaqueTexture,
  paintPortraitCanvas,
} from "@/components/appreciation/three/garden-textures";

export interface PortraitFrameMeshEntry {
  id: string;
  group: THREE.Group;
  basePosition: THREE.Vector3;
  baseRotationY: number;
  phaseOffset: number;
  portraitTexture: THREE.CanvasTexture;
  portraitCanvas: HTMLCanvasElement;
  hitMesh: THREE.Mesh;
}

export interface AppreciationGardenRig {
  portraitsGroup: THREE.Group;
  portraitEntries: PortraitFrameMeshEntry[];
  interactiveMeshes: THREE.Mesh[];
  particlesMesh: THREE.InstancedMesh;
  particleSeeds: Float32Array;
  firefliesMesh: THREE.InstancedMesh;
  fireflySeeds: Float32Array;
  foliageGroups: THREE.Group[];
  disposableTextures: THREE.Texture[];
}

function createRoseCluster(
  petalHex: string,
  leafHex = "#5d7258",
  scale = 1
): THREE.Group {
  const group = new THREE.Group();
  const leafMat = new THREE.MeshStandardMaterial({
    color: leafHex,
    roughness: 0.72,
    metalness: 0.04,
  });
  const petalMat = new THREE.MeshStandardMaterial({
    color: petalHex,
    roughness: 0.55,
    metalness: 0.04,
  });
  const centerMat = new THREE.MeshStandardMaterial({
    color: "#f2d6a2",
    roughness: 0.45,
  });

  const leafGeo = new THREE.SphereGeometry(0.09 * scale, 10, 8);
  leafGeo.scale(1.4, 0.35, 0.75);
  for (let i = 0; i < 4; i += 1) {
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    const angle = (i * Math.PI) / 2 + 0.35;
    leaf.position.set(
      Math.cos(angle) * 0.1 * scale,
      -0.02 * scale,
      Math.sin(angle) * 0.1 * scale
    );
    leaf.rotation.y = -angle;
    group.add(leaf);
  }

  const petalGeo = new THREE.SphereGeometry(0.065 * scale, 10, 10);
  petalGeo.scale(1, 0.8, 0.6);
  for (let i = 0; i < 5; i += 1) {
    const petal = new THREE.Mesh(petalGeo, petalMat);
    const a = (i * Math.PI * 2) / 5;
    petal.position.set(
      Math.cos(a) * 0.045 * scale,
      0.02 * scale,
      Math.sin(a) * 0.045 * scale
    );
    petal.rotation.y = a;
    group.add(petal);
  }

  const center = new THREE.Mesh(
    new THREE.SphereGeometry(0.032 * scale, 10, 10),
    centerMat
  );
  center.position.y = 0.035 * scale;
  group.add(center);

  return group;
}

function buildGardenWallAndPergola(
  scene: THREE.Scene,
  stoneTex: THREE.CanvasTexture,
  plaqueTex: THREE.CanvasTexture,
  foliageGroups: THREE.Group[]
) {
  const limestoneMat = new THREE.MeshStandardMaterial({
    color: "#f6efe5",
    map: stoneTex,
    roughness: 0.85,
    metalness: 0.02,
  });
  const warmTrimMat = new THREE.MeshStandardMaterial({
    color: "#e6d8c5",
    roughness: 0.72,
    metalness: 0.06,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: "#c8a26b",
    roughness: 0.28,
    metalness: 0.82,
  });

  const wallRoot = new THREE.Group();
  wallRoot.position.set(0, 0, -3.2);
  scene.add(wallRoot);

  // Main curved-feel tripartite appreciation wall
  const centerWall = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 3.1, 0.36),
    limestoneMat
  );
  centerWall.position.set(0, 1.55, 0);
  centerWall.receiveShadow = true;
  centerWall.castShadow = true;
  wallRoot.add(centerWall);

  // Angled side garden wings framing the sanctuary
  const leftWing = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 2.75, 0.32),
    limestoneMat
  );
  leftWing.position.set(-4.55, 1.375, 0.65);
  leftWing.rotation.y = 0.48;
  leftWing.receiveShadow = true;
  leftWing.castShadow = true;
  wallRoot.add(leftWing);

  const rightWing = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 2.75, 0.32),
    limestoneMat
  );
  rightWing.position.set(4.55, 1.375, 0.65);
  rightWing.rotation.y = -0.48;
  rightWing.receiveShadow = true;
  rightWing.castShadow = true;
  wallRoot.add(rightWing);

  // Wall base plinth & cornice molding
  const cornice = new THREE.Mesh(
    new THREE.BoxGeometry(7.46, 0.16, 0.48),
    warmTrimMat
  );
  cornice.position.set(0, 3.12, 0.04);
  cornice.castShadow = true;
  wallRoot.add(cornice);

  const goldFiligreeLine = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 0.035, 0.4),
    goldTrimMat
  );
  goldFiligreeLine.position.set(0, 2.94, 0.02);
  wallRoot.add(goldFiligreeLine);

  // Fluted classical pilasters
  const pillarGeo = new THREE.BoxGeometry(0.28, 3.05, 0.44);
  for (const px of [-3.4, -1.75, 1.75, 3.4]) {
    const pilaster = new THREE.Mesh(pillarGeo, warmTrimMat);
    pilaster.position.set(px, 1.525, 0.03);
    pilaster.castShadow = true;
    pilaster.receiveShadow = true;
    wallRoot.add(pilaster);
  }

  // Carved Title Plaque centered at crest of wall
  const plaqueMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2.15, 0.56, 0.08),
    new THREE.MeshStandardMaterial({
      map: plaqueTex,
      roughness: 0.42,
      metalness: 0.08,
    })
  );
  plaqueMesh.position.set(0, 2.68, 0.21);
  wallRoot.add(plaqueMesh);

  // Pergola timber beams above
  const beamMat = new THREE.MeshStandardMaterial({
    color: "#efe5d7",
    roughness: 0.78,
  });
  for (let bx = -3.2; bx <= 3.2; bx += 0.8) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, 1.65), beamMat);
    beam.position.set(bx, 3.24, 0.65);
    beam.castShadow = true;
    wallRoot.add(beam);
  }

  // Rose clusters along the cornice & flanking urns
  const roseColors = ["#efb7c4", "#cf7286", "#fcf2eb", "#e79fb1"];
  for (let i = 0; i < 14; i += 1) {
    const x = -3.1 + i * 0.48;
    const rose = createRoseCluster(
      roseColors[i % roseColors.length],
      "#6f836a",
      0.85 + (i % 3) * 0.12
    );
    rose.position.set(x, 2.98 + Math.sin(i) * 0.06, 0.26);
    rose.rotation.x = 0.7;
    wallRoot.add(rose);
    foliageGroups.push(rose);
  }

  // Flanking stone urns & warm lanterns on pedestals
  const urnGeo = new THREE.CylinderGeometry(0.28, 0.16, 0.46, 16);
  const pedestalGeo = new THREE.BoxGeometry(0.54, 0.6, 0.54);
  for (const side of [-1, 1]) {
    const pedestal = new THREE.Mesh(pedestalGeo, warmTrimMat);
    pedestal.position.set(side * 3.8, 0.3, 0.85);
    pedestal.castShadow = true;
    pedestal.receiveShadow = true;
    wallRoot.add(pedestal);

    const urn = new THREE.Mesh(urnGeo, limestoneMat);
    urn.position.set(side * 3.8, 0.82, 0.85);
    urn.castShadow = true;
    wallRoot.add(urn);

    for (let j = 0; j < 4; j += 1) {
      const bloom = createRoseCluster(
        roseColors[(j + (side > 0 ? 1 : 0)) % roseColors.length],
        "#5d7258",
        1.1
      );
      bloom.position.set(
        side * 3.8 + Math.cos(j * 1.57) * 0.14,
        1.08 + (j % 2) * 0.08,
        0.85 + Math.sin(j * 1.57) * 0.14
      );
      wallRoot.add(bloom);
      foliageGroups.push(bloom);
    }
  }
}

function buildGardenGrounds(
  scene: THREE.Scene,
  lawnTex: THREE.CanvasTexture,
  stoneTex: THREE.CanvasTexture,
  foliageGroups: THREE.Group[]
) {
  // Lush botanical ground
  const lawn = new THREE.Mesh(
    new THREE.CircleGeometry(28, 48),
    new THREE.MeshStandardMaterial({
      map: lawnTex,
      roughness: 0.94,
      metalness: 0.02,
    })
  );
  lawn.rotation.x = -Math.PI / 2;
  lawn.receiveShadow = true;
  scene.add(lawn);

  // Stone patio & walkway leading toward Appreciation Wall
  const stoneMat = new THREE.MeshStandardMaterial({
    color: "#f2e7d9",
    map: stoneTex,
    roughness: 0.84,
  });

  const terrace = new THREE.Mesh(
    new THREE.CylinderGeometry(3.7, 3.85, 0.08, 36),
    stoneMat
  );
  terrace.position.set(0, 0.04, -1.7);
  terrace.receiveShadow = true;
  scene.add(terrace);

  for (let i = 0; i < 6; i += 1) {
    const stepStone = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.49, 0.06, 16),
      stoneMat
    );
    stepStone.scale.set(1.35, 1, 0.85);
    stepStone.position.set(Math.sin(i * 0.45) * 0.25, 0.03, 0.8 + i * 0.88);
    stepStone.receiveShadow = true;
    scene.add(stepStone);
  }

  // Sculpted boxwood hedges & rose bushes framing the path
  const hedgeMat = new THREE.MeshStandardMaterial({
    color: "#6b8064",
    roughness: 0.88,
  });
  const shrubGeo = new THREE.SphereGeometry(0.42, 14, 12);
  const bushCoords: Array<[number, number, number]> = [
    [-3.1, 0.34, -0.4],
    [-3.5, 0.42, 0.4],
    [-2.8, 0.3, 1.2],
    [-3.2, 0.36, 2.3],
    [3.1, 0.34, -0.4],
    [3.5, 0.42, 0.4],
    [2.8, 0.3, 1.2],
    [3.2, 0.36, 2.3],
  ];

  bushCoords.forEach(([x, y, z], idx) => {
    const shrub = new THREE.Mesh(shrubGeo, hedgeMat);
    shrub.position.set(x, y, z);
    shrub.scale.set(1.2, 0.85, 1.15);
    shrub.castShadow = true;
    shrub.receiveShadow = true;
    scene.add(shrub);

    const accentRose = createRoseCluster(
      idx % 2 === 0 ? "#efb7c4" : "#fcf2eb",
      "#5d7258",
      0.95
    );
    accentRose.position.set(x * 0.9, y + 0.28, z + 0.18);
    scene.add(accentRose);
    foliageGroups.push(accentRose);
  });

  // Distant cypress / garden trees for serene depth
  const canopyMat = new THREE.MeshStandardMaterial({
    color: "#5c7056",
    roughness: 0.9,
  });
  const trunkMat = new THREE.MeshStandardMaterial({
    color: "#6b5446",
    roughness: 0.92,
  });
  const treeCoords: Array<[number, number, number]> = [
    [-6.8, -4.6, 1.35],
    [-5.4, -5.8, 1.1],
    [5.4, -5.8, 1.15],
    [6.8, -4.6, 1.4],
    [-7.5, 1.8, 1.2],
    [7.5, 1.8, 1.25],
  ];
  const trunkGeo = new THREE.CylinderGeometry(0.14, 0.22, 1.6, 8);
  const coneGeo = new THREE.ConeGeometry(0.95, 3.2, 12);

  for (const [tx, tz, sc] of treeCoords) {
    const tree = new THREE.Group();
    tree.position.set(tx, 0, tz);
    tree.scale.setScalar(sc);

    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.y = 0.8;
    tree.add(trunk);

    const canopy = new THREE.Mesh(coneGeo, canopyMat);
    canopy.position.y = 2.6;
    canopy.castShadow = true;
    tree.add(canopy);

    scene.add(tree);
  }
}

export function computePortraitLayoutPosition(
  index: number,
  total: number
): { position: THREE.Vector3; rotationY: number } {
  // Wall slots (rows along center wall & angled floating medallions)
  const columns = Math.min(4, Math.max(1, total));
  const row = Math.floor(index / 4);
  const colIndex = index % 4;
  const rowCount = Math.min(4, total - row * 4);
  const centeredOffset = colIndex - (rowCount - 1) / 2;

  // Alternate wall-mounted frames and slightly forward floating medallions for depth
  if (row < 2) {
    const x = centeredOffset * 1.42;
    const y = row === 0 ? 1.88 : 1.02;
    const z = row === 0 ? -2.92 : -2.86;
    return {
      position: new THREE.Vector3(x, y, z),
      rotationY: -centeredOffset * 0.04,
    };
  }

  // Overflow medallions float gracefully around the semicircular terrace arc
  const arcIndex = index - 8;
  const arcAngle = ((arcIndex % 6) - 2.5) * 0.32;
  const tier = Math.floor(arcIndex / 6);
  const radius = 2.75 + tier * 0.65;
  const x = Math.sin(arcAngle) * radius;
  const z = -2.2 + Math.cos(arcAngle) * 1.15 + tier * 0.35;
  const y = 1.25 + (arcIndex % 2) * 0.52;
  void columns;

  return {
    position: new THREE.Vector3(x, y, z),
    rotationY: -arcAngle * 0.55,
  };
}

export function buildPortraitFrameEntry(
  portrait: AppreciationPublicPortrait,
  index: number,
  total: number,
  anisotropy: number
): PortraitFrameMeshEntry {
  const frameStyle = getFrameStyleMeta(portrait.frameStyle);
  const { position, rotationY } = computePortraitLayoutPosition(index, total);

  const group = new THREE.Group();
  group.position.copy(position);
  group.rotation.y = rotationY;

  const frameMat = new THREE.MeshStandardMaterial({
    color: frameStyle.frameHex,
    roughness: 0.28,
    metalness: 0.72,
  });

  const backMat = new THREE.MeshStandardMaterial({
    color: "#fcf8f3",
    roughness: 0.65,
    metalness: 0.05,
  });

  // Outer carved frame depending on style
  if (frameStyle.shape === "oval") {
    const torus = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.04, 14, 36),
      frameMat
    );
    torus.scale.set(0.86, 1.12, 1);
    torus.castShadow = true;
    group.add(torus);
  } else {
    const outerBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.96, 0.045),
      frameMat
    );
    outerBox.castShadow = true;
    group.add(outerBox);

    if (frameStyle.shape === "arch") {
      const archCrown = new THREE.Mesh(
        new THREE.CylinderGeometry(0.38, 0.38, 0.045, 24),
        frameMat
      );
      archCrown.rotation.x = Math.PI / 2;
      archCrown.position.y = 0.42;
      group.add(archCrown);
    }
  }

  // Portrait CanvasTexture
  const portraitCanvas = document.createElement("canvas");
  portraitCanvas.width = 360;
  portraitCanvas.height = 460;
  paintPortraitCanvas(portraitCanvas, portrait);

  const portraitTexture = new THREE.CanvasTexture(portraitCanvas);
  portraitTexture.colorSpace = THREE.SRGBColorSpace;
  portraitTexture.anisotropy = anisotropy;

  const faceGeo =
    frameStyle.shape === "oval"
      ? new THREE.CircleGeometry(0.39, 32)
      : new THREE.PlaneGeometry(0.66, 0.86);

  if (frameStyle.shape === "oval") {
    faceGeo.scale(0.86, 1.12, 1);
  }

  const faceMat = new THREE.MeshStandardMaterial({
    map: portraitTexture,
    roughness: 0.45,
    metalness: 0.03,
  });

  const hitMesh = new THREE.Mesh(faceGeo, faceMat);
  hitMesh.position.z = 0.028;
  hitMesh.layers.enable(1);
  hitMesh.userData.portraitId = portrait.id;
  group.add(hitMesh);

  // Subtle top wax rosette pin on each frame
  const pin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 0.025, 16),
    new THREE.MeshStandardMaterial({
      color: portrait.isAnonymous ? "#c8a26b" : "#9b3b54",
      roughness: 0.35,
      metalness: 0.18,
    })
  );
  pin.rotation.x = Math.PI / 2;
  pin.position.set(0, frameStyle.shape === "arch" ? 0.58 : 0.47, 0.03);
  group.add(pin);

  // Back backing plate
  const backPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.9, 0.015),
    backMat
  );
  backPlate.position.z = -0.02;
  group.add(backPlate);

  return {
    id: portrait.id,
    group,
    basePosition: position.clone(),
    baseRotationY: rotationY,
    phaseOffset: index * 0.9,
    portraitTexture,
    portraitCanvas,
    hitMesh,
  };
}

export function buildGardenSceneRig(params: {
  scene: THREE.Scene;
  anisotropy: number;
  portraits: AppreciationPublicPortrait[];
  isSoftwareGl: boolean;
}): AppreciationGardenRig {
  const { scene, anisotropy, portraits, isSoftwareGl } = params;
  const disposableTextures: THREE.Texture[] = [];

  const skyTex = createGardenSkyTexture();
  const stoneTex = createGardenStoneTexture();
  const lawnTex = createGardenLawnTexture();
  const plaqueTex = createWallPlaqueTexture();
  disposableTextures.push(skyTex, stoneTex, lawnTex, plaqueTex);

  // Sky backdrop dome
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(24, 32, 20),
    new THREE.MeshBasicMaterial({
      map: skyTex,
      side: THREE.BackSide,
      fog: false,
    })
  );
  scene.add(skyDome);

  const foliageGroups: THREE.Group[] = [];
  buildGardenGrounds(scene, lawnTex, stoneTex, foliageGroups);
  buildGardenWallAndPergola(scene, stoneTex, plaqueTex, foliageGroups);

  // Portrait Wall & Medallions Container
  const portraitsGroup = new THREE.Group();
  scene.add(portraitsGroup);

  const portraitEntries: PortraitFrameMeshEntry[] = [];
  const interactiveMeshes: THREE.Mesh[] = [];

  portraits.forEach((portrait, index) => {
    const entry = buildPortraitFrameEntry(
      portrait,
      index,
      portraits.length,
      anisotropy
    );
    portraitsGroup.add(entry.group);
    portraitEntries.push(entry);
    interactiveMeshes.push(entry.hitMesh);
  });

  // Drifting blush petals (InstancedMesh, zero allocations in render loop)
  const petalCount = isSoftwareGl ? 24 : 58;
  const petalGeo = new THREE.SphereGeometry(0.032, 6, 5);
  petalGeo.scale(1.3, 0.18, 0.9);
  const petalMat = new THREE.MeshBasicMaterial({
    color: "#f4b8c6",
    transparent: true,
    opacity: 0.72,
  });
  const particlesMesh = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
  const particleSeeds = new Float32Array(petalCount * 3);
  for (let i = 0; i < petalCount; i += 1) {
    particleSeeds[i * 3] = (((i * 73) % 100) / 100 - 0.5) * 9.5;
    particleSeeds[i * 3 + 1] = 0.6 + (((i * 41) % 100) / 100) * 3.4;
    particleSeeds[i * 3 + 2] = -3.0 + (((i * 97) % 100) / 100) * 6.8;
  }
  scene.add(particlesMesh);

  // Warm golden garden motes / fireflies
  const fireflyCount = isSoftwareGl ? 14 : 34;
  const fireflyGeo = new THREE.SphereGeometry(0.018, 6, 6);
  const fireflyMat = new THREE.MeshBasicMaterial({
    color: "#ffe7a3",
    transparent: true,
    opacity: 0.78,
  });
  const firefliesMesh = new THREE.InstancedMesh(
    fireflyGeo,
    fireflyMat,
    fireflyCount
  );
  const fireflySeeds = new Float32Array(fireflyCount * 3);
  for (let i = 0; i < fireflyCount; i += 1) {
    fireflySeeds[i * 3] = (((i * 53) % 100) / 100 - 0.5) * 7.8;
    fireflySeeds[i * 3 + 1] = 0.45 + (((i * 29) % 100) / 100) * 2.5;
    fireflySeeds[i * 3 + 2] = -2.8 + (((i * 83) % 100) / 100) * 5.4;
  }
  scene.add(firefliesMesh);

  return {
    portraitsGroup,
    portraitEntries,
    interactiveMeshes,
    particlesMesh,
    particleSeeds,
    firefliesMesh,
    fireflySeeds,
    foliageGroups,
    disposableTextures,
  };
}
