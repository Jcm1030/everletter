"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { resolveEnvelopeStyle } from "@/lib/experiences/artifact";
import type { ExperienceTheme } from "@/lib/experiences/types";
import {
  CAMERA_PRESETS,
  clampDeskObjectTransform,
  DESK_MOVABLE_OBJECT_IDS,
  resolveDeskObjectTransforms,
  ROOM_ENVIRONMENT_SPECS,
  WRITING_ROOM_ENVIRONMENT_IDS,
  type DeskInteractiveObjectId,
  type DeskMovableObjectId,
  type DeskObjectTransform,
  type WritingRoomCameraView,
  type WritingRoomEnvironment,
} from "@/lib/experiences/writing-room";
import {
  applyEnvelopeMaterialColors,
  BLOTTER_SURFACE_Y,
  buildWritingRoomSceneRig,
  rebuildWaxSealShapeGeometry,
  type WritingRoomRig,
} from "@/components/studio/three/room-models";
import {
  createSkyBackdropTexture,
  paintEnvelopeCanvas,
  paintLetterSheetCanvas,
} from "@/components/studio/three/room-textures";

// Pre-allocated math helpers (zero GC inside animation loop)
const _pointerNdc = new THREE.Vector2();
const _hitPoint = new THREE.Vector3();
const _deskPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -BLOTTER_SURFACE_Y);
const _particleDummy = new THREE.Object3D();

export interface WritingRoomCanvasProps {
  environment: WritingRoomEnvironment;
  cameraView: WritingRoomCameraView;
  selectedObject: DeskInteractiveObjectId | null;
  envelopeSide: "back" | "front";
  envelopeFlapOpen: boolean;
  reducedMotion: boolean;
  theme: ExperienceTheme;
  salutation: string;
  body: string;
  closing: string;
  sender: string;
  recipientLabel: string;
  occasionLabel: string;
  onSelectObject: (id: DeskInteractiveObjectId | null) => void;
  onMoveObject: (id: DeskMovableObjectId, next: DeskObjectTransform) => void;
  onWebGLUnavailable: () => void;
}

function detectSoftwareWebGL(): { available: boolean; isSoftwareGl: boolean } {
  if (typeof document === "undefined" || typeof window === "undefined") {
    return { available: false, isSoftwareGl: true };
  }
  try {
    const probeCanvas = document.createElement("canvas");
    const gl =
      probeCanvas.getContext("webgl2") ?? probeCanvas.getContext("webgl");
    if (!gl) {
      return { available: false, isSoftwareGl: true };
    }
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || "");
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    const isSoftwareGl =
      /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return { available: true, isSoftwareGl };
  } catch {
    return { available: false, isSoftwareGl: true };
  }
}

export function WritingRoomCanvas({
  environment,
  cameraView,
  selectedObject,
  envelopeSide,
  envelopeFlapOpen,
  reducedMotion,
  theme,
  salutation,
  body,
  closing,
  sender,
  recipientLabel,
  occasionLabel,
  onSelectObject,
  onMoveObject,
  onWebGLUnavailable,
}: WritingRoomCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  // Latest props synced to refs so WebGL renderer stays mounted smoothly
  const stateRef = useRef({
    environment,
    cameraView,
    selectedObject,
    envelopeSide,
    envelopeFlapOpen,
    reducedMotion,
    theme,
    salutation,
    body,
    closing,
    sender,
    recipientLabel,
    occasionLabel,
  });
  stateRef.current = {
    environment,
    cameraView,
    selectedObject,
    envelopeSide,
    envelopeFlapOpen,
    reducedMotion,
    theme,
    salutation,
    body,
    closing,
    sender,
    recipientLabel,
    occasionLabel,
  };

  const callbacksRef = useRef({
    onSelectObject,
    onMoveObject,
    onWebGLUnavailable,
  });
  callbacksRef.current = {
    onSelectObject,
    onMoveObject,
    onWebGLUnavailable,
  };

  // Trigger handles populated during setup
  const syncSceneVisualsRef = useRef<(() => void) | null>(null);
  const startCameraGlideRef = useRef<((view: WritingRoomCameraView) => void) | null>(null);
  const requestRenderRef = useRef<(() => void) | null>(null);

  // 1. Mount & manage WebGLRenderer lifecycle once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const probe = detectSoftwareWebGL();
    if (!probe.available) {
      callbacksRef.current.onWebGLUnavailable();
      return;
    }

    const isSoftwareGl = probe.isSoftwareGl;
    const initialWidth = Math.max(container.clientWidth || window.innerWidth, 320);
    const initialHeight = Math.max(container.clientHeight || window.innerHeight, 320);
    const initialEnv = ROOM_ENVIRONMENT_SPECS[stateRef.current.environment];

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: "high-performance",
      });
    } catch {
      callbacksRef.current.onWebGLUnavailable();
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = initialEnv.exposure;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.75)
    );
    renderer.setSize(initialWidth, initialHeight);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.touchAction = "none";

    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(initialEnv.fogColor);
    scene.fog = new THREE.FogExp2(initialEnv.fogColor, initialEnv.fogDensity);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const preset = CAMERA_PRESETS[stateRef.current.cameraView] ?? CAMERA_PRESETS.desk;
    const camera = new THREE.PerspectiveCamera(
      preset.fov,
      initialWidth / initialHeight,
      0.08,
      36
    );
    camera.position.set(...preset.position);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...preset.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minPolarAngle = 0.28;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.minAzimuthAngle = -Math.PI / 3;
    controls.maxAzimuthAngle = Math.PI / 3;
    controls.minDistance = 0.36;
    controls.maxDistance = 4.4;
    controls.update();

    // Three-Point Studio + Garden Window Lighting Rig (<= 2 shadow casters)
    const hemiLight = new THREE.HemisphereLight(
      initialEnv.hemiSky,
      initialEnv.hemiGround,
      initialEnv.hemiIntensity
    );
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(
      initialEnv.sunColor,
      initialEnv.sunIntensity
    );
    sunLight.position.set(...initialEnv.sunPosition);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 0.5;
    sunLight.shadow.camera.far = 14;
    const d = 3.2;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);

    const lampLight = new THREE.PointLight(
      initialEnv.lampColor,
      initialEnv.lampIntensity,
      3.2,
      1.6
    );
    lampLight.position.set(-0.92, 1.07, -0.38);
    scene.add(lampLight);

    const candleLight = new THREE.PointLight(
      "#ffbd6e",
      initialEnv.candleIntensity,
      2.0,
      2
    );
    candleLight.position.set(0.96, 0.94, -0.38);
    scene.add(candleLight);

    // Offscreen live textures
    const maxAnisotropy = Math.min(
      renderer.capabilities.getMaxAnisotropy(),
      isSoftwareGl ? 1 : 4
    );

    const letterCanvas = document.createElement("canvas");
    letterCanvas.width = 512;
    letterCanvas.height = 680;
    paintLetterSheetCanvas(letterCanvas, {
      theme: stateRef.current.theme,
      salutation: stateRef.current.salutation,
      body: stateRef.current.body,
      closing: stateRef.current.closing,
      sender: stateRef.current.sender,
      occasionLabel: stateRef.current.occasionLabel,
    });
    const letterTexture = new THREE.CanvasTexture(letterCanvas);
    letterTexture.colorSpace = THREE.SRGBColorSpace;
    letterTexture.anisotropy = maxAnisotropy;

    const envBackCanvas = document.createElement("canvas");
    envBackCanvas.width = 512;
    envBackCanvas.height = 340;
    paintEnvelopeCanvas(envBackCanvas, {
      theme: stateRef.current.theme,
      recipientLabel: stateRef.current.recipientLabel,
      senderLabel: stateRef.current.sender,
      occasionLabel: stateRef.current.occasionLabel,
      side: "back",
    });
    const envelopeBackTexture = new THREE.CanvasTexture(envBackCanvas);
    envelopeBackTexture.colorSpace = THREE.SRGBColorSpace;
    envelopeBackTexture.anisotropy = maxAnisotropy;

    const envFrontCanvas = document.createElement("canvas");
    envFrontCanvas.width = 512;
    envFrontCanvas.height = 340;
    paintEnvelopeCanvas(envFrontCanvas, {
      theme: stateRef.current.theme,
      recipientLabel: stateRef.current.recipientLabel,
      senderLabel: stateRef.current.sender,
      occasionLabel: stateRef.current.occasionLabel,
      side: "front",
    });
    const envelopeFrontTexture = new THREE.CanvasTexture(envFrontCanvas);
    envelopeFrontTexture.colorSpace = THREE.SRGBColorSpace;
    envelopeFrontTexture.anisotropy = maxAnisotropy;

    let skyTexture = createSkyBackdropTexture(initialEnv);
    let disposed = false;

    const rig: WritingRoomRig = buildWritingRoomSceneRig({
      scene,
      anisotropy: maxAnisotropy,
      initialEnv,
      initialTheme: stateRef.current.theme,
      letterTexture,
      envelopeBackTexture,
      envelopeFrontTexture,
      skyTexture,
      isSoftwareGl,
    });

    // Preload all 4 high-resolution outdoor garden scenery images
    const textureLoader = new THREE.TextureLoader();
    const sceneryTextures: Partial<Record<WritingRoomEnvironment, THREE.Texture>> = {};
    for (const envId of WRITING_ROOM_ENVIRONMENT_IDS) {
      const url = ROOM_ENVIRONMENT_SPECS[envId].sceneryImage;
      textureLoader.load(
        url,
        (loadedTex) => {
          if (disposed) {
            loadedTex.dispose();
            return;
          }
          loadedTex.colorSpace = THREE.SRGBColorSpace;
          loadedTex.anisotropy = maxAnisotropy;
          loadedTex.minFilter = THREE.LinearMipmapLinearFilter;
          sceneryTextures[envId] = loadedTex;
          if (stateRef.current.environment === envId) {
            rig.skyBackdropMaterial.map = loadedTex;
            rig.skyBackdropMaterial.needsUpdate = true;
          }
        },
        undefined,
        () => {
          // Keep procedural gradient fallback silently if offline/test asset fails to decode
        }
      );
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let lastSealShape = resolveEnvelopeStyle(stateRef.current.theme).waxSeal.shape;
    let lastEnvironmentId = stateRef.current.environment;

    const syncSceneVisuals = () => {
      const s = stateRef.current;

      // 1. Live letter texture
      paintLetterSheetCanvas(letterCanvas, {
        theme: s.theme,
        salutation: s.salutation,
        body: s.body,
        closing: s.closing,
        sender: s.sender,
        occasionLabel: s.occasionLabel,
      });
      letterTexture.needsUpdate = true;

      // 2. Live envelope front & back textures + seal shape/color
      paintEnvelopeCanvas(envBackCanvas, {
        theme: s.theme,
        recipientLabel: s.recipientLabel,
        senderLabel: s.sender,
        occasionLabel: s.occasionLabel,
        side: "back",
      });
      envelopeBackTexture.needsUpdate = true;

      paintEnvelopeCanvas(envFrontCanvas, {
        theme: s.theme,
        recipientLabel: s.recipientLabel,
        senderLabel: s.sender,
        occasionLabel: s.occasionLabel,
        side: "front",
      });
      envelopeFrontTexture.needsUpdate = true;

      applyEnvelopeMaterialColors(rig.envelopeRig, s.theme);
      const nextShape = resolveEnvelopeStyle(s.theme).waxSeal.shape;
      if (nextShape !== lastSealShape) {
        lastSealShape = nextShape;
        rebuildWaxSealShapeGeometry(rig.envelopeRig, nextShape);
      }

      // 3. Desk object positions & rotations
      const transforms = resolveDeskObjectTransforms(s.theme);
      const mapGroups: Record<DeskMovableObjectId, THREE.Object3D> = {
        envelope: rig.envelopeRig.root,
        pen: rig.penGroup,
        "wax-stamp": rig.waxStampGroup,
        ribbon: rig.ribbonGroup,
        "postal-stamp": rig.postalStampGroup,
      };
      for (const id of DESK_MOVABLE_OBJECT_IDS) {
        const g = mapGroups[id];
        const t = transforms[id];
        g.position.x = t.x;
        g.position.z = t.z;
        g.rotation.y = t.rotationY;
      }

      // 4. Outdoor window scenery + room lighting mood
      if (s.environment !== lastEnvironmentId) {
        lastEnvironmentId = s.environment;
        const envSpec = ROOM_ENVIRONMENT_SPECS[s.environment];
        scene.background = new THREE.Color(envSpec.fogColor);
        scene.fog = new THREE.FogExp2(envSpec.fogColor, envSpec.fogDensity);
        renderer.toneMappingExposure = envSpec.exposure;

        hemiLight.color.set(envSpec.hemiSky);
        hemiLight.groundColor.set(envSpec.hemiGround);
        hemiLight.intensity = envSpec.hemiIntensity;

        sunLight.color.set(envSpec.sunColor);
        sunLight.intensity = envSpec.sunIntensity;
        sunLight.position.set(...envSpec.sunPosition);

        lampLight.color.set(envSpec.lampColor);
        lampLight.intensity = envSpec.lampIntensity;
        candleLight.intensity = envSpec.candleIntensity;

        rig.wallMaterial.color.set(envSpec.wallTint);
        rig.trimMaterial.color.set(envSpec.trimTint);
        rig.lampShadeMaterial.emissive.set(envSpec.lampColor);
        rig.lampShadeMaterial.emissiveIntensity = envSpec.isNight ? 0.68 : 0.24;
        rig.lampBulbMaterial.emissive.set(envSpec.lampColor);
        rig.lampBulbMaterial.emissiveIntensity = envSpec.isNight ? 2.0 : 0.85;

        rig.sunBeamMaterial.color.set(envSpec.skyGlow);
        rig.sunBeamMaterial.opacity =
          s.environment === "rainy-afternoon"
            ? 0.04
            : s.environment === "moonlit-garden"
              ? 0.16
              : 0.24;

        rig.rainGlassMaterial.opacity =
          s.environment === "rainy-afternoon" ? 0.55 : 0;
        rig.glassMaterial.opacity =
          s.environment === "rainy-afternoon"
            ? 0.2
            : isSoftwareGl
              ? 0.14
              : 0.12;
        rig.glassMaterial.roughness =
          s.environment === "rainy-afternoon" ? 0.18 : 0.08;

        const cachedScenery = sceneryTextures[s.environment];
        if (cachedScenery) {
          rig.skyBackdropMaterial.map = cachedScenery;
          rig.skyBackdropMaterial.needsUpdate = true;
        } else {
          const oldSky = skyTexture;
          skyTexture = createSkyBackdropTexture(envSpec);
          rig.skyBackdropMaterial.map = skyTexture;
          rig.skyBackdropMaterial.needsUpdate = true;
          oldSky.dispose();
        }
      }
      if (s.reducedMotion) {
        rig.envelopeRig.flipGroup.rotation.z =
          s.envelopeSide === "front" ? Math.PI : 0;
        rig.envelopeRig.root.position.y =
          s.envelopeSide === "front"
            ? BLOTTER_SURFACE_Y + 0.014
            : BLOTTER_SURFACE_Y + 0.004;
        rig.envelopeRig.flapPivot.rotation.x =
          s.envelopeFlapOpen && s.envelopeSide === "back"
            ? -Math.PI * 0.68
            : 0;
        rig.letterRig.root.position.y =
          s.selectedObject === "letter" || s.cameraView === "letter"
            ? BLOTTER_SURFACE_Y + 0.011
            : BLOTTER_SURFACE_Y + 0.003;
      }

      requestRenderRef.current?.();
    };
    syncSceneVisualsRef.current = syncSceneVisuals;
    syncSceneVisuals();

    // Smooth camera preset gliding
    let cameraTransitionActive = false;
    const desiredCamPos = new THREE.Vector3(...preset.position);
    const desiredTarget = new THREE.Vector3(...preset.target);
    let desiredFov = preset.fov;

    startCameraGlideRef.current = (view: WritingRoomCameraView) => {
      const nextPreset = CAMERA_PRESETS[view] ?? CAMERA_PRESETS.desk;
      desiredCamPos.set(...nextPreset.position);
      desiredTarget.set(...nextPreset.target);
      desiredFov = nextPreset.fov;
      if (stateRef.current.reducedMotion || isSoftwareGl) {
        camera.position.copy(desiredCamPos);
        controls.target.copy(desiredTarget);
        camera.fov = desiredFov;
        camera.updateProjectionMatrix();
        controls.update();
        cameraTransitionActive = false;
        requestRenderRef.current?.();
      } else {
        cameraTransitionActive = true;
        requestRenderRef.current?.();
      }
    };

    const handleControlsStart = () => {
      cameraTransitionActive = false;
    };
    controls.addEventListener("start", handleControlsStart);

    // =========================================================================
    // POINTER / TOUCH RAYCASTING & DESK OBJECT DRAG REPOSITIONING
    // =========================================================================
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);

    let activePointerId: number | null = null;
    let pointerDownX = 0;
    let pointerDownY = 0;
    let draggedObjectId: DeskMovableObjectId | null = null;
    let isDraggingOnDesk = false;
    let dragOffsetX = 0;
    let dragOffsetZ = 0;
    let currentHoverId: DeskInteractiveObjectId | null = null;
    let lastHoverCheckMs = 0;

    const updateNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointerNdc.x = ((clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
      _pointerNdc.y = -((clientY - rect.top) / Math.max(rect.height, 1)) * 2 + 1;
    };

    const pickObjectAt = (clientX: number, clientY: number): DeskInteractiveObjectId | null => {
      updateNdc(clientX, clientY);
      raycaster.setFromCamera(_pointerNdc, camera);
      const hits = raycaster.intersectObjects(rig.interactiveMeshes, true);
      if (!hits.length) return null;
      const id = hits[0]?.object?.userData?.interactiveId as
        | DeskInteractiveObjectId
        | undefined;
      return id ?? null;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      activePointerId = e.pointerId;
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
      isDraggingOnDesk = false;
      draggedObjectId = null;

      const hitId = pickObjectAt(e.clientX, e.clientY);
      // Allow dragging movable keepsakes if already selected (or hold-drag keepsakes other than letter)
      if (
        hitId &&
        hitId !== "letter" &&
        stateRef.current.selectedObject === hitId
      ) {
        const movableId = hitId as DeskMovableObjectId;
        updateNdc(e.clientX, e.clientY);
        raycaster.setFromCamera(_pointerNdc, camera);
        if (raycaster.ray.intersectPlane(_deskPlane, _hitPoint)) {
          const currentTransform = resolveDeskObjectTransforms(stateRef.current.theme)[movableId];
          draggedObjectId = movableId;
          dragOffsetX = currentTransform.x - _hitPoint.x;
          dragOffsetZ = currentTransform.z - _hitPoint.z;
          controls.enabled = false;
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (activePointerId === e.pointerId && draggedObjectId) {
        const distSq =
          (e.clientX - pointerDownX) ** 2 + (e.clientY - pointerDownY) ** 2;
        if (distSq > 25) {
          isDraggingOnDesk = true;
        }
        if (isDraggingOnDesk) {
          updateNdc(e.clientX, e.clientY);
          raycaster.setFromCamera(_pointerNdc, camera);
          if (raycaster.ray.intersectPlane(_deskPlane, _hitPoint)) {
            const prev = resolveDeskObjectTransforms(stateRef.current.theme)[
              draggedObjectId
            ];
            const next = clampDeskObjectTransform(
              {
                x: _hitPoint.x + dragOffsetX,
                z: _hitPoint.z + dragOffsetZ,
                rotationY: prev.rotationY,
              },
              prev
            );
            callbacksRef.current.onMoveObject(draggedObjectId, next);
          }
        }
        return;
      }

      if (e.pointerType === "mouse") {
        const now = performance.now();
        if (now - lastHoverCheckMs < 60) return;
        lastHoverCheckMs = now;
        const hovered = pickObjectAt(e.clientX, e.clientY);
        if (hovered !== currentHoverId) {
          currentHoverId = hovered;
          renderer.domElement.style.cursor = hovered ? "pointer" : "grab";
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (activePointerId !== e.pointerId) return;
      controls.enabled = true;
      const movedSq =
        (e.clientX - pointerDownX) ** 2 + (e.clientY - pointerDownY) ** 2;
      const wasClick = !isDraggingOnDesk && movedSq <= 49;

      activePointerId = null;
      draggedObjectId = null;
      isDraggingOnDesk = false;

      if (wasClick) {
        const hitId = pickObjectAt(e.clientX, e.clientY);
        callbacksRef.current.onSelectObject(hitId);
      }
    };

    const domEl = renderer.domElement;
    domEl.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);

    // Resize Observer
    const handleResize = () => {
      const target = mountRef.current;
      if (!target) return;
      const w = Math.max(target.clientWidth || window.innerWidth, 280);
      const h = Math.max(target.clientHeight || window.innerHeight, 280);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRenderRef.current?.();
    };
    window.addEventListener("resize", handleResize);

    // WebGL Context Loss Safety
    let contextLost = false;
    const handleContextLost = (event: Event) => {
      event.preventDefault();
      contextLost = true;
    };
    const handleContextRestored = () => {
      contextLost = false;
      requestRenderRef.current?.();
    };
    domEl.addEventListener("webglcontextlost", handleContextLost);
    domEl.addEventListener("webglcontextrestored", handleContextRestored);

    // Animation Loop + Pause on Background Tab & Reduced Motion
    let rafId = 0;
    let timerId = 0;
    let lastTimeMs = performance.now();
    let elapsedSec = 0;
    let isVisible = !document.hidden;
    let isRenderingFrame = false;

    const afterSoftwareDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === "function") {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const st = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
          if (st === gl.UNSIGNALED) {
            timerId = window.setTimeout(poll, 8);
          } else {
            if (sync) gl.deleteSync(sync);
            timerId = window.setTimeout(cb, 80);
          }
        };
        timerId = window.setTimeout(poll, 8);
      } else {
        timerId = window.setTimeout(cb, 90);
      }
    };

    const scheduleSingleRender = () => {
      if (disposed || !isVisible || contextLost || rafId !== 0) return;
      lastTimeMs = performance.now();
      rafId = window.requestAnimationFrame(stepFrame);
    };
    requestRenderRef.current = scheduleSingleRender;

    const handleControlsChange = () => {
      if (!isRenderingFrame && stateRef.current.reducedMotion) {
        scheduleSingleRender();
      }
    };
    controls.addEventListener("change", handleControlsChange);

    const stepFrame = (nowMs: number) => {
      rafId = 0;
      if (disposed || !isVisible || contextLost) return;

      const rawDt = (nowMs - lastTimeMs) / 1000;
      lastTimeMs = nowMs;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.06);
      elapsedSec += dt;

      const s = stateRef.current;
      const envSpec = ROOM_ENVIRONMENT_SPECS[s.environment];

      // Smooth damped camera preset transitions
      if (cameraTransitionActive) {
        camera.position.x = THREE.MathUtils.damp(
          camera.position.x,
          desiredCamPos.x,
          5.5,
          dt
        );
        camera.position.y = THREE.MathUtils.damp(
          camera.position.y,
          desiredCamPos.y,
          5.5,
          dt
        );
        camera.position.z = THREE.MathUtils.damp(
          camera.position.z,
          desiredCamPos.z,
          5.5,
          dt
        );
        controls.target.x = THREE.MathUtils.damp(
          controls.target.x,
          desiredTarget.x,
          6.0,
          dt
        );
        controls.target.y = THREE.MathUtils.damp(
          controls.target.y,
          desiredTarget.y,
          6.0,
          dt
        );
        controls.target.z = THREE.MathUtils.damp(
          controls.target.z,
          desiredTarget.z,
          6.0,
          dt
        );
        if (Math.abs(camera.fov - desiredFov) > 0.05) {
          camera.fov = THREE.MathUtils.damp(camera.fov, desiredFov, 5.5, dt);
          camera.updateProjectionMatrix();
        }
        if (
          camera.position.distanceToSquared(desiredCamPos) < 0.0001 &&
          controls.target.distanceToSquared(desiredTarget) < 0.0001
        ) {
          cameraTransitionActive = false;
        }
      }

      // Envelope flap opening + front/back inspection flip
      const targetFlipZ = s.envelopeSide === "front" ? Math.PI : 0;
      const targetFlipY =
        s.envelopeSide === "front" ? BLOTTER_SURFACE_Y + 0.014 : BLOTTER_SURFACE_Y + 0.004;
      rig.envelopeRig.flipGroup.rotation.z = THREE.MathUtils.damp(
        rig.envelopeRig.flipGroup.rotation.z,
        targetFlipZ,
        s.reducedMotion ? 30 : 7,
        dt
      );
      rig.envelopeRig.root.position.y = THREE.MathUtils.damp(
        rig.envelopeRig.root.position.y,
        targetFlipY,
        s.reducedMotion ? 30 : 7,
        dt
      );

      const targetFlapRotX =
        s.envelopeFlapOpen && s.envelopeSide === "back" ? -Math.PI * 0.68 : 0;
      rig.envelopeRig.flapPivot.rotation.x = THREE.MathUtils.damp(
        rig.envelopeRig.flapPivot.rotation.x,
        targetFlapRotX,
        s.reducedMotion ? 30 : 7.5,
        dt
      );

      // Gentle highlight lift for selected stationery item
      const targetLetterY =
        s.selectedObject === "letter" || s.cameraView === "letter"
          ? BLOTTER_SURFACE_Y + 0.011
          : BLOTTER_SURFACE_Y + 0.003;
      rig.letterRig.root.position.y = THREE.MathUtils.damp(
        rig.letterRig.root.position.y,
        targetLetterY,
        8,
        dt
      );

      if (!s.reducedMotion) {
        // Gentle floral window breeze sway
        rig.flowerGroup.rotation.z = Math.sin(elapsedSec * 1.1) * 0.018;

        // Warm candle flicker
        const flicker =
          1 + Math.sin(elapsedSec * 9.5) * 0.08 + Math.sin(elapsedSec * 15.2) * 0.04;
        rig.candleFlameMesh.scale.set(1, flicker, 1);
        candleLight.intensity = envSpec.candleIntensity * flicker;

        // Subtle animated rain streaks on window glass + sunbeam shimmer
        if (s.environment === "rainy-afternoon") {
          rig.rainGlassTexture.offset.y = (elapsedSec * 0.48) % 1;
          rig.rainGlassTexture.offset.x = (elapsedSec * 0.04) % 1;
        } else {
          const baseBeam = s.environment === "moonlit-garden" ? 0.16 : 0.24;
          rig.sunBeamMaterial.opacity =
            baseBeam + Math.sin(elapsedSec * 0.65) * 0.035;
        }

        // Garden weather / atmospheric particles
        const count = rig.particlesMesh.count;
        const particleMat = rig.particlesMesh.material as THREE.MeshBasicMaterial;
        if (envSpec.particleMode === "rain") {
          particleMat.color.set("#d8e6f3");
          particleMat.opacity = 0.52;
        } else if (envSpec.particleMode === "fireflies") {
          particleMat.color.set("#ffe69a");
          particleMat.opacity = 0.85;
        } else if (envSpec.particleMode === "petals") {
          particleMat.color.set("#f7c2cf");
          particleMat.opacity = 0.65;
        } else {
          particleMat.color.set("#fff4cf");
          particleMat.opacity = 0.5;
        }

        for (let i = 0; i < count; i += 1) {
          const sx = rig.particleSeeds[i * 3];
          const sy = rig.particleSeeds[i * 3 + 1];
          const sz = rig.particleSeeds[i * 3 + 2];

          if (envSpec.particleMode === "rain") {
            const dropY = 3.1 - ((sy + elapsedSec * 2.4) % 2.4);
            _particleDummy.position.set(sx, dropY, sz);
            _particleDummy.scale.set(0.45, 1.8, 0.45);
            _particleDummy.rotation.set(0, 0, -0.08);
          } else {
            const driftX = sx + Math.sin(elapsedSec * 0.7 + i) * 0.16;
            const driftY = sy + Math.cos(elapsedSec * 0.9 + i * 0.7) * 0.12;
            _particleDummy.position.set(driftX, driftY, sz);
            const pScale = envSpec.particleMode === "petals" ? 1.45 : 0.75;
            _particleDummy.scale.set(pScale, pScale * 0.25, pScale);
            _particleDummy.rotation.set(elapsedSec + i, elapsedSec * 0.6, 0);
          }
          _particleDummy.updateMatrix();
          rig.particlesMesh.setMatrixAt(i, _particleDummy.matrix);
        }
        rig.particlesMesh.instanceMatrix.needsUpdate = true;
      }

      isRenderingFrame = true;
      controls.update();
      isRenderingFrame = false;
      renderer.render(scene, camera);

      if (s.reducedMotion && !cameraTransitionActive) {
        return;
      }

      if (isSoftwareGl) {
        afterSoftwareDraw(() => {
          if (!disposed && isVisible && rafId === 0) {
            rafId = window.requestAnimationFrame(stepFrame);
          }
        });
      } else {
        rafId = window.requestAnimationFrame(stepFrame);
      }
    };

    const startLoop = () => {
      if (disposed || !isVisible || rafId !== 0) return;
      lastTimeMs = performance.now();
      rafId = window.requestAnimationFrame(stepFrame);
    };

    const handleVisibilityChange = () => {
      isVisible = !document.hidden;
      if (!isVisible) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
        window.clearTimeout(timerId);
      } else {
        startLoop();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    startLoop();

    return () => {
      disposed = true;
      syncSceneVisualsRef.current = null;
      startCameraGlideRef.current = null;
      requestRenderRef.current = null;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("resize", handleResize);
      domEl.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      domEl.removeEventListener("webglcontextlost", handleContextLost);
      domEl.removeEventListener("webglcontextrestored", handleContextRestored);
      controls.removeEventListener("start", handleControlsStart);
      controls.removeEventListener("change", handleControlsChange);
      controls.dispose();

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material?.dispose();
          }
        }
      });
      letterTexture.dispose();
      envelopeBackTexture.dispose();
      envelopeFrontTexture.dispose();
      skyTexture.dispose();
      Object.values(sceneryTextures).forEach((tex) => tex?.dispose());
      rig.disposableTextures.forEach((tex) => tex.dispose());
      rig.rainGlassTexture.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (domEl.parentNode === container) {
        container.removeChild(domEl);
      }
    };
  }, []);

  // 2. React to live customization & copy edits without recreating WebGL context
  useEffect(() => {
    syncSceneVisualsRef.current?.();
  }, [
    environment,
    theme,
    salutation,
    body,
    closing,
    sender,
    recipientLabel,
    occasionLabel,
    envelopeSide,
    envelopeFlapOpen,
    selectedObject,
    reducedMotion,
  ]);

  // 3. React to camera view preset changes
  useEffect(() => {
    startCameraGlideRef.current?.(cameraView);
  }, [cameraView]);

  return (
    <div
      ref={mountRef}
      data-testid="writing-room-3d-canvas"
      className="h-full w-full select-none"
      aria-hidden="true"
    />
  );
}
