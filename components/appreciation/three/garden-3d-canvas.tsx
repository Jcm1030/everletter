"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type { AppreciationPublicPortrait } from "@/lib/support/appreciation-types";
import {
  buildGardenSceneRig,
  buildPortraitFrameEntry,
  type AppreciationGardenRig,
  type PortraitFrameMeshEntry,
} from "@/components/appreciation/three/garden-models";
import { paintPortraitCanvas } from "@/components/appreciation/three/garden-textures";

const _pointerNdc = new THREE.Vector2();
const _particleDummy = new THREE.Object3D();
const _forwardVec = new THREE.Vector3();

export type GardenCameraMode = "overview" | "wall";

export interface Garden3DCanvasProps {
  portraits: AppreciationPublicPortrait[];
  selectedPortraitId: string | null;
  cameraMode: GardenCameraMode;
  reducedMotion: boolean;
  onSelectPortrait: (id: string | null) => void;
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

function disposeObjectSubtree(root: THREE.Object3D) {
  root.traverse((obj) => {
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
}

export function Garden3DCanvas({
  portraits,
  selectedPortraitId,
  cameraMode,
  reducedMotion,
  onSelectPortrait,
  onWebGLUnavailable,
}: Garden3DCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const stateRef = useRef({
    portraits,
    selectedPortraitId,
    cameraMode,
    reducedMotion,
  });
  stateRef.current = {
    portraits,
    selectedPortraitId,
    cameraMode,
    reducedMotion,
  };

  const callbacksRef = useRef({
    onSelectPortrait,
    onWebGLUnavailable,
  });
  callbacksRef.current = {
    onSelectPortrait,
    onWebGLUnavailable,
  };

  const syncPortraitsRef = useRef<(() => void) | null>(null);
  const updateCameraGoalRef = useRef<(() => void) | null>(null);
  const requestRenderRef = useRef<(() => void) | null>(null);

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
    renderer.toneMappingExposure = 1.06;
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
    scene.background = new THREE.Color("#f6ece4");
    scene.fog = new THREE.FogExp2("#f6ece4", 0.032);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.05);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      44,
      initialWidth / initialHeight,
      0.1,
      60
    );
    const initialNarrowBoost =
      camera.aspect < 0.85 ? Math.min(1.6, (0.85 - camera.aspect) * 2.5) : 0;
    // Start gently angled facing the Garden pathway & Appreciation Wall
    camera.position.set(0.4, 2.05, 5.2 + initialNarrowBoost);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.48, -2.55);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minPolarAngle = 0.38;
    controls.maxPolarAngle = Math.PI / 2 - 0.05;
    controls.minAzimuthAngle = -Math.PI / 2.6;
    controls.maxAzimuthAngle = Math.PI / 2.6;
    controls.minDistance = 1.65;
    controls.maxDistance = 10.2;
    controls.update();

    // Warm sunlit garden lighting (strictly <= 1 shadow-casting light)
    const hemiLight = new THREE.HemisphereLight("#fff7f0", "#72826c", 1.15);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight("#fff1d6", 2.15);
    sunLight.position.set(5.2, 7.8, 4.6);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 22;
    const d = 6.5;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);

    const blossomFill = new THREE.PointLight("#ffd9e2", 1.1, 12, 1.6);
    blossomFill.position.set(-2.6, 2.5, 0.2);
    scene.add(blossomFill);

    const maxAnisotropy = Math.min(
      renderer.capabilities.getMaxAnisotropy(),
      isSoftwareGl ? 1 : 4
    );

    const rig: AppreciationGardenRig = buildGardenSceneRig({
      scene,
      anisotropy: maxAnisotropy,
      portraits: stateRef.current.portraits,
      isSoftwareGl,
    });

    let disposed = false;
    let contextLost = false;
    let isVisible = !document.hidden;
    let rafId = 0;
    let singleRenderRafId = 0;
    let timerId = 0;

    const scheduleSingleRender = () => {
      if (disposed || !isVisible || contextLost || singleRenderRafId) return;
      singleRenderRafId = window.requestAnimationFrame(() => {
        singleRenderRafId = 0;
        if (disposed || !isVisible || contextLost) return;
        controls.update();
        renderer.render(scene, camera);
      });
    };
    requestRenderRef.current = scheduleSingleRender;

    const loadPortraitPhoto = (
      portrait: AppreciationPublicPortrait,
      entry: PortraitFrameMeshEntry
    ) => {
      if (!portrait.avatarImageUrl || portrait.isAnonymous) return;
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        if (disposed) return;
        paintPortraitCanvas(entry.portraitCanvas, portrait, img);
        entry.portraitTexture.needsUpdate = true;
        scheduleSingleRender();
      };
      img.src = portrait.avatarImageUrl;
    };

    rig.portraitEntries.forEach((entry, idx) => {
      const p = stateRef.current.portraits[idx];
      if (p) loadPortraitPhoto(p, entry);
    });

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const rebuildPortraits = () => {
      rig.portraitEntries.forEach((entry) => {
        entry.portraitTexture.dispose();
        disposeObjectSubtree(entry.group);
        rig.portraitsGroup.remove(entry.group);
      });
      rig.portraitEntries.length = 0;
      rig.interactiveMeshes.length = 0;

      const list = stateRef.current.portraits;
      list.forEach((portrait, idx) => {
        const entry = buildPortraitFrameEntry(
          portrait,
          idx,
          list.length,
          maxAnisotropy
        );
        rig.portraitsGroup.add(entry.group);
        rig.portraitEntries.push(entry);
        rig.interactiveMeshes.push(entry.hitMesh);
        loadPortraitPhoto(portrait, entry);
      });
      scheduleSingleRender();
    };

    syncPortraitsRef.current = rebuildPortraits;

    // Camera transition state
    let cameraTransitionActive = false;
    const desiredCamPos = new THREE.Vector3(
      0.4,
      2.05,
      5.2 + initialNarrowBoost
    );
    const desiredTarget = new THREE.Vector3(0, 1.48, -2.55);

    const updateCameraGoal = () => {
      const { selectedPortraitId: selId, cameraMode: mode, reducedMotion: rm } =
        stateRef.current;
      const narrowBoost =
        camera.aspect < 0.85 ? Math.min(1.6, (0.85 - camera.aspect) * 2.5) : 0;

      if (selId) {
        const targetEntry = rig.portraitEntries.find((e) => e.id === selId);
        if (targetEntry) {
          _forwardVec
            .set(0, 0, 1)
            .applyAxisAngle(
              new THREE.Vector3(0, 1, 0),
              targetEntry.baseRotationY
            );
          desiredTarget.copy(targetEntry.basePosition);
          desiredCamPos
            .copy(targetEntry.basePosition)
            .addScaledVector(_forwardVec, 1.85 + narrowBoost * 0.45);
          desiredCamPos.y = Math.max(0.95, targetEntry.basePosition.y + 0.08);
          if (rm || isSoftwareGl) {
            camera.position.copy(desiredCamPos);
            controls.target.copy(desiredTarget);
            controls.update();
            cameraTransitionActive = false;
            scheduleSingleRender();
          } else {
            cameraTransitionActive = true;
            startLoop();
          }
          return;
        }
      }

      if (mode === "wall") {
        desiredCamPos.set(0, 1.62, 1.9 + narrowBoost * 1.15);
        desiredTarget.set(0, 1.5, -2.9);
      } else {
        desiredCamPos.set(0.35, 2.05, 5.2 + narrowBoost);
        desiredTarget.set(0, 1.48, -2.55);
      }

      if (rm || isSoftwareGl) {
        camera.position.copy(desiredCamPos);
        controls.target.copy(desiredTarget);
        controls.update();
        cameraTransitionActive = false;
        scheduleSingleRender();
      } else {
        cameraTransitionActive = true;
        startLoop();
      }
    };

    updateCameraGoalRef.current = updateCameraGoal;

    const handleControlsStart = () => {
      cameraTransitionActive = false;
    };
    const handleControlsChange = () => {
      if (stateRef.current.reducedMotion) {
        scheduleSingleRender();
      }
    };
    controls.addEventListener("start", handleControlsStart);
    controls.addEventListener("change", handleControlsChange);

    // Pointer picking on portrait frames
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);

    let pointerDownX = 0;
    let pointerDownY = 0;
    let lastHoverCheckMs = 0;
    let hoveredId: string | null = null;

    const updateNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointerNdc.x = ((clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
      _pointerNdc.y = -((clientY - rect.top) / Math.max(rect.height, 1)) * 2 + 1;
    };

    const pickPortraitAt = (clientX: number, clientY: number): string | null => {
      updateNdc(clientX, clientY);
      raycaster.setFromCamera(_pointerNdc, camera);
      const hits = raycaster.intersectObjects(rig.interactiveMeshes, true);
      if (!hits.length) return null;
      const pid = hits[0]?.object?.userData?.portraitId;
      return typeof pid === "string" ? pid : null;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const now = performance.now();
      if (now - lastHoverCheckMs < 60) return;
      lastHoverCheckMs = now;
      const hitId = pickPortraitAt(e.clientX, e.clientY);
      if (hitId !== hoveredId) {
        hoveredId = hitId;
        renderer.domElement.style.cursor = hitId ? "pointer" : "grab";
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const movedSq =
        (e.clientX - pointerDownX) ** 2 + (e.clientY - pointerDownY) ** 2;
      if (movedSq > 49) return;
      const hitId = pickPortraitAt(e.clientX, e.clientY);
      if (hitId) {
        callbacksRef.current.onSelectPortrait(hitId);
      }
    };

    const domEl = renderer.domElement;
    domEl.addEventListener("pointerdown", onPointerDown);
    domEl.addEventListener("pointermove", onPointerMove);
    domEl.addEventListener("pointerup", onPointerUp);

    const handleResize = () => {
      const target = mountRef.current;
      if (!target) return;
      const w = Math.max(target.clientWidth || window.innerWidth, 280);
      const h = Math.max(target.clientHeight || window.innerHeight, 280);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      updateCameraGoal();
      scheduleSingleRender();
    };
    window.addEventListener("resize", handleResize);

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      contextLost = true;
    };
    const handleContextRestored = () => {
      contextLost = false;
      scheduleSingleRender();
    };
    domEl.addEventListener("webglcontextlost", handleContextLost);
    domEl.addEventListener("webglcontextrestored", handleContextRestored);

    let lastTimeMs = performance.now();
    let elapsedSec = 0;

    const afterSoftwareDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === "function") {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const st = sync
            ? gl.getSyncParameter(sync, gl.SYNC_STATUS)
            : gl.SIGNALED;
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

    const stepFrame = (nowMs: number) => {
      rafId = 0;
      if (disposed || !isVisible || contextLost) return;

      const rawDt = (nowMs - lastTimeMs) / 1000;
      lastTimeMs = nowMs;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.06);
      elapsedSec += dt;

      const s = stateRef.current;

      if (cameraTransitionActive) {
        camera.position.x = THREE.MathUtils.damp(
          camera.position.x,
          desiredCamPos.x,
          4.6,
          dt
        );
        camera.position.y = THREE.MathUtils.damp(
          camera.position.y,
          desiredCamPos.y,
          4.6,
          dt
        );
        camera.position.z = THREE.MathUtils.damp(
          camera.position.z,
          desiredCamPos.z,
          4.6,
          dt
        );
        controls.target.x = THREE.MathUtils.damp(
          controls.target.x,
          desiredTarget.x,
          5.2,
          dt
        );
        controls.target.y = THREE.MathUtils.damp(
          controls.target.y,
          desiredTarget.y,
          5.2,
          dt
        );
        controls.target.z = THREE.MathUtils.damp(
          controls.target.z,
          desiredTarget.z,
          5.2,
          dt
        );
        if (
          camera.position.distanceToSquared(desiredCamPos) < 0.0004 &&
          controls.target.distanceToSquared(desiredTarget) < 0.0004
        ) {
          cameraTransitionActive = false;
        }
      }

      if (!s.reducedMotion) {
        // Gentle medallion bobbing & soft selection lift
        for (const entry of rig.portraitEntries) {
          const isSelected = entry.id === s.selectedPortraitId;
          const bob = Math.sin(elapsedSec * 1.15 + entry.phaseOffset) * 0.028;
          entry.group.position.y = entry.basePosition.y + bob;
          const targetZ = entry.basePosition.z + (isSelected ? 0.16 : 0);
          entry.group.position.z = THREE.MathUtils.damp(
            entry.group.position.z,
            targetZ,
            6,
            dt
          );
          const targetScale = isSelected ? 1.07 : 1;
          const nextScale = THREE.MathUtils.damp(
            entry.group.scale.x,
            targetScale,
            7,
            dt
          );
          entry.group.scale.setScalar(nextScale);
        }

        // Gentle floral wind sway
        for (let i = 0; i < rig.foliageGroups.length; i += 1) {
          rig.foliageGroups[i].rotation.z =
            Math.sin(elapsedSec * 1.05 + i * 0.7) * 0.025;
        }

        // Drifting petals
        const pCount = rig.particlesMesh.count;
        for (let i = 0; i < pCount; i += 1) {
          const sx = rig.particleSeeds[i * 3];
          const sy = rig.particleSeeds[i * 3 + 1];
          const sz = rig.particleSeeds[i * 3 + 2];
          const fallY = ((sy - elapsedSec * 0.24) % 3.6 + 3.6) % 3.6 + 0.12;
          const swayX = sx + Math.sin(elapsedSec * 0.8 + i) * 0.26;
          _particleDummy.position.set(swayX, fallY, sz);
          _particleDummy.rotation.set(
            elapsedSec * 0.9 + i,
            elapsedSec * 0.6,
            i * 0.4
          );
          _particleDummy.scale.setScalar(1);
          _particleDummy.updateMatrix();
          rig.particlesMesh.setMatrixAt(i, _particleDummy.matrix);
        }
        rig.particlesMesh.instanceMatrix.needsUpdate = true;

        // Golden garden light motes
        const fCount = rig.firefliesMesh.count;
        for (let i = 0; i < fCount; i += 1) {
          const fx = rig.fireflySeeds[i * 3];
          const fy = rig.fireflySeeds[i * 3 + 1];
          const fz = rig.fireflySeeds[i * 3 + 2];
          _particleDummy.position.set(
            fx + Math.sin(elapsedSec * 0.7 + i * 1.1) * 0.22,
            fy + Math.cos(elapsedSec * 0.9 + i * 0.8) * 0.18,
            fz
          );
          const pulse = 0.7 + Math.sin(elapsedSec * 2.4 + i) * 0.35;
          _particleDummy.scale.setScalar(pulse);
          _particleDummy.rotation.set(0, 0, 0);
          _particleDummy.updateMatrix();
          rig.firefliesMesh.setMatrixAt(i, _particleDummy.matrix);
        }
        rig.firefliesMesh.instanceMatrix.needsUpdate = true;
      }

      controls.update();
      renderer.render(scene, camera);

      // Pause continuous loop when reducedMotion is enabled and no glide is running
      if (s.reducedMotion && !cameraTransitionActive) {
        return;
      }

      if (isSoftwareGl) {
        afterSoftwareDraw(() => {
          if (!disposed && isVisible && !(stateRef.current.reducedMotion && !cameraTransitionActive)) {
            rafId = window.requestAnimationFrame(stepFrame);
          }
        });
      } else {
        rafId = window.requestAnimationFrame(stepFrame);
      }
    };

    function startLoop() {
      if (disposed || !isVisible || rafId) return;
      lastTimeMs = performance.now();
      rafId = window.requestAnimationFrame(stepFrame);
    }

    const handleVisibilityChange = () => {
      isVisible = !document.hidden;
      if (!isVisible) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
        window.cancelAnimationFrame(singleRenderRafId);
        singleRenderRafId = 0;
        window.clearTimeout(timerId);
      } else if (stateRef.current.reducedMotion && !cameraTransitionActive) {
        scheduleSingleRender();
      } else {
        startLoop();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    if (stateRef.current.reducedMotion) {
      scheduleSingleRender();
    } else {
      startLoop();
    }

    return () => {
      disposed = true;
      syncPortraitsRef.current = null;
      updateCameraGoalRef.current = null;
      requestRenderRef.current = null;
      window.cancelAnimationFrame(rafId);
      window.cancelAnimationFrame(singleRenderRafId);
      window.clearTimeout(timerId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("resize", handleResize);
      domEl.removeEventListener("pointerdown", onPointerDown);
      domEl.removeEventListener("pointermove", onPointerMove);
      domEl.removeEventListener("pointerup", onPointerUp);
      domEl.removeEventListener("webglcontextlost", handleContextLost);
      domEl.removeEventListener("webglcontextrestored", handleContextRestored);
      controls.removeEventListener("start", handleControlsStart);
      controls.removeEventListener("change", handleControlsChange);
      controls.dispose();

      rig.portraitEntries.forEach((entry) => entry.portraitTexture.dispose());
      rig.disposableTextures.forEach((tex) => tex.dispose());
      disposeObjectSubtree(scene);
      envTarget.dispose();
      renderer.dispose();
      if (domEl.parentNode === container) {
        container.removeChild(domEl);
      }
    };
  }, []);

  useEffect(() => {
    syncPortraitsRef.current?.();
  }, [portraits]);

  useEffect(() => {
    updateCameraGoalRef.current?.();
  }, [selectedPortraitId, cameraMode]);

  useEffect(() => {
    if (!reducedMotion) {
      updateCameraGoalRef.current?.();
    } else {
      requestRenderRef.current?.();
    }
  }, [reducedMotion]);

  return (
    <div
      ref={mountRef}
      data-testid="garden-3d-canvas"
      className="h-full w-full select-none"
      aria-hidden="true"
    />
  );
}
