import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Pause,
  Play,
  RotateCcw,
  Sun,
  X,
} from 'lucide-react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Category } from '../types/store';
import {
  createCategoryGarment3D,
  Garment3DAssembly,
  GarmentHotspot,
} from '../three/garmentModels';
import {
  attachStudioEnvironment,
  canInitializeWebGL,
  createProceduralTextureSet,
  createStudioLightingRig,
  createStudioRenderer,
  detectSoftwareWebGL,
  disposeObject3D,
  scheduleSoftwareFrame,
  StudioLightingPreset,
  StudioLightRig,
} from '../three/studioEngine';

interface Product3DViewerProps {
  category: Category;
  colorHex: string;
  colorName: string;
  materialHint: string;
  fallbackImage: string;
  fallbackAlt: string;
}

type CameraAngleKey = 'front' | 'profile' | 'detail';

const _camTargetPos = new THREE.Vector3();
const _orbitTargetGoal = new THREE.Vector3();
const _projVec = new THREE.Vector3();

function getCameraPresetForCategory(
  category: Category,
  angle: CameraAngleKey = 'front'
): {
  pos: [number, number, number];
  target: [number, number, number];
} {
  if (category === 'Boots') {
    if (angle === 'profile') return { pos: [1.85, 0.92, 1.35], target: [0, 0.42, 0] };
    if (angle === 'detail') return { pos: [0.85, 0.65, 1.25], target: [0, 0.36, 0.08] };
    return { pos: [1.28, 1.04, 2.08], target: [0, 0.42, 0] };
  }
  if (category === 'Pants') {
    if (angle === 'profile') return { pos: [2.05, 1.15, 1.75], target: [0, 0.96, 0] };
    if (angle === 'detail') return { pos: [0.35, 1.56, 1.48], target: [0, 1.42, 0.08] };
    return { pos: [0.55, 1.25, 2.75], target: [0, 0.96, 0] };
  }
  if (angle === 'profile') {
    return { pos: [2.12, 1.44, 1.72], target: [0, 1.22, 0] };
  }
  if (angle === 'detail') {
    return { pos: [0.35, 1.56, 1.48], target: [0.04, 1.42, 0.14] };
  }
  return { pos: [0.62, 1.48, 2.72], target: [0, 1.2, 0] };
}

export const Product3DViewer: React.FC<Product3DViewerProps> = ({
  category,
  colorHex,
  colorName,
  materialHint,
  fallbackImage,
  fallbackAlt,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const assemblyRef = useRef<Garment3DAssembly | null>(null);
  const lightRigRef = useRef<StudioLightRig | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const floorMatRef = useRef<THREE.MeshPhysicalMaterial | null>(null);
  const resetAnimRef = useRef<{ active: boolean; angle: CameraAngleKey }>({
    active: false,
    angle: 'front',
  });
  const autoSpinRef = useRef(true);
  const showHotspotsRef = useRef(true);
  const hotspotElsRef = useRef<Record<string, HTMLButtonElement | null>>({});
  const requestRenderRef = useRef<() => void>(() => {});
  const categoryRef = useRef(category);
  const colorRef = useRef(colorHex);
  const materialRef = useRef(materialHint);

  const [webglReady, setWebglReady] = useState<boolean>(() => canInitializeWebGL());
  const [contextLost, setContextLost] = useState(false);
  const [lightingPreset, setLightingPreset] = useState<StudioLightingPreset>('gallery');
  const [cameraAngle, setCameraAngle] = useState<CameraAngleKey>('front');
  const [autoSpin, setAutoSpin] = useState(true);
  const [showHotspots, setShowHotspots] = useState(true);
  const [hotspots, setHotspots] = useState<GarmentHotspot[]>([]);
  const [activeHotspot, setActiveHotspot] = useState<GarmentHotspot | null>(null);
  const [dockCollapsed, setDockCollapsed] = useState(false);

  categoryRef.current = category;
  colorRef.current = colorHex;
  materialRef.current = materialHint;
  autoSpinRef.current = autoSpin;
  showHotspotsRef.current = showHotspots;

  useEffect(() => {
    const container = mountRef.current;
    if (!container || !canInitializeWebGL()) {
      setWebglReady(false);
      return;
    }

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = createStudioRenderer(isSoftwareGl, { alpha: false });
    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.touchAction = 'none';
    container.innerHTML = '';
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf4efe8);
    scene.fog = new THREE.Fog(0xf4efe8, 7.5, 16);
    sceneRef.current = scene;

    const envTexture = attachStudioEnvironment(renderer, scene);
    const textures = createProceduralTextureSet(renderer);
    const lightRig = createStudioLightingRig(scene, isSoftwareGl, 'gallery');
    lightRigRef.current = lightRig;

    // Seamless reflective gallery cyclorama floor with subtle honed-stone finish
    const floorGeo = new THREE.CircleGeometry(7.0, 64);
    const floorMat = new THREE.MeshPhysicalMaterial({
      color: 0xefe9e0,
      map: textures.travertineAlbedo,
      roughness: 0.56,
      metalness: 0.04,
      clearcoat: 0.28,
      clearcoatRoughness: 0.35,
    });
    floorMatRef.current = floorMat;
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // Subtle architectural brushed-bronze studio turntable floor ring
    const studioRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.38, 0.008, 12, 96),
      new THREE.MeshPhysicalMaterial({
        color: 0xb78c5b,
        metalness: 0.88,
        roughness: 0.25,
      })
    );
    studioRing.rotation.x = Math.PI / 2;
    studioRing.position.y = 0.003;
    scene.add(studioRing);

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 40);
    const preset = getCameraPresetForCategory(categoryRef.current, 'front');
    camera.position.set(...preset.pos);

    renderer.setSize(width, height, false);

    const controls = new OrbitControls(camera, canvas);
    controls.enablePan = false;
    controls.enableZoom = true;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 1.25;
    controls.maxDistance = 4.6;
    controls.minPolarAngle = Math.PI * 0.14;
    controls.maxPolarAngle = Math.PI * 0.51;
    controls.target.set(...preset.target);
    controls.update();

    const assembly = createCategoryGarment3D(
      categoryRef.current,
      colorRef.current,
      materialRef.current,
      textures
    );
    scene.add(assembly.root);
    assemblyRef.current = assembly;
    setHotspots(assembly.hotspots);
    setActiveHotspot(null);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let timerId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;
    let lastTickTime = performance.now();

    const updateProjectedHotspots = () => {
      if (!assemblyRef.current || !showHotspotsRef.current) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (!w || !h) return;

      assemblyRef.current.root.updateMatrixWorld();
      for (const hs of assemblyRef.current.hotspots) {
        const el = hotspotElsRef.current[hs.id];
        if (!el) continue;
        _projVec.set(...hs.localPosition);
        _projVec.applyMatrix4(assemblyRef.current.root.matrixWorld);
        _projVec.project(camera);

        if (_projVec.z > 1) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }
        const sx = (_projVec.x * 0.5 + 0.5) * w;
        const sy = (-_projVec.y * 0.5 + 0.5) * h;
        el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%)`;
        el.style.opacity = '1';
        el.style.pointerEvents = 'auto';
      }
    };

    const scheduleRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        const now = performance.now();
        const delta = Math.min((now - lastTickTime) / 1000, 0.08);
        lastTickTime = now;

        if (autoSpinRef.current && assemblyRef.current) {
          assemblyRef.current.root.rotation.y += delta * 0.32;
        }

        if (resetAnimRef.current.active) {
          const targetPreset = getCameraPresetForCategory(
            categoryRef.current,
            resetAnimRef.current.angle
          );
          _camTargetPos.set(...targetPreset.pos);
          _orbitTargetGoal.set(...targetPreset.target);
          const alpha = 1 - Math.exp(-7.5 * delta);
          camera.position.lerp(_camTargetPos, alpha);
          controls.target.lerp(_orbitTargetGoal, alpha);
          if (
            camera.position.distanceTo(_camTargetPos) < 0.015 &&
            controls.target.distanceTo(_orbitTargetGoal) < 0.015
          ) {
            camera.position.copy(_camTargetPos);
            controls.target.copy(_orbitTargetGoal);
            resetAnimRef.current.active = false;
          }
        }

        controls.update();
        renderer.render(scene, camera);
        updateProjectedHotspots();

        const done = () => {
          renderBusy = false;
          if (disposed) return;
          if (renderDirty || autoSpinRef.current || resetAnimRef.current.active) {
            scheduleRender();
          }
        };

        if (isSoftwareGl) {
          scheduleSoftwareFrame(renderer, done, (id) => {
            timerId = id;
          });
        } else {
          done();
        }
      });
    };

    requestRenderRef.current = scheduleRender;

    const handleControlStart = () => {
      resetAnimRef.current.active = false;
      scheduleRender();
    };
    const handleControlChange = () => {
      scheduleRender();
    };
    controls.addEventListener('start', handleControlStart);
    controls.addEventListener('change', handleControlChange);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
      scheduleRender();
    };
    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);

    const resizeObserver = new ResizeObserver((entries) => {
      if (disposed) return;
      for (const entry of entries) {
        const w = Math.max(Math.round(entry.contentRect.width), 240);
        const h = Math.max(Math.round(entry.contentRect.height), 240);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
        scheduleRender();
      }
    });
    resizeObserver.observe(container);

    scheduleRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(timerId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', handleControlStart);
      controls.removeEventListener('change', handleControlChange);
      controls.dispose();
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
      disposeObject3D(scene);
      envTexture.dispose();
      textures.dispose();
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
      assemblyRef.current = null;
      lightRigRef.current = null;
      sceneRef.current = null;
      floorMatRef.current = null;
    };
  }, [category]);

  useEffect(() => {
    if (assemblyRef.current) {
      assemblyRef.current.updateColor(colorHex, materialHint);
      requestRenderRef.current();
    }
  }, [colorHex, materialHint]);

  useEffect(() => {
    if (lightRigRef.current && sceneRef.current) {
      lightRigRef.current.applyPreset(lightingPreset);
      const bgHex =
        lightingPreset === 'nocturne'
          ? 0x1b1512
          : lightingPreset === 'warm'
            ? 0xf6ede2
            : 0xf4efe8;
      sceneRef.current.background = new THREE.Color(bgHex);
      if (sceneRef.current.fog instanceof THREE.Fog) {
        sceneRef.current.fog.color.setHex(bgHex);
      }
      if (floorMatRef.current) {
        floorMatRef.current.color.setHex(
          lightingPreset === 'nocturne'
            ? 0x261d17
            : lightingPreset === 'warm'
              ? 0xf3e8da
              : 0xefe9e0
        );
      }
      requestRenderRef.current();
    }
  }, [lightingPreset]);

  useEffect(() => {
    if (autoSpin || showHotspots) {
      requestRenderRef.current();
    }
  }, [autoSpin, showHotspots]);

  const handleCameraPreset = (angle: CameraAngleKey) => {
    setCameraAngle(angle);
    resetAnimRef.current = { active: true, angle };
    requestRenderRef.current();
  };

  if (!webglReady || contextLost) {
    return (
      <div className="relative w-full h-full bg-white flex items-center justify-center p-6">
        <img
          src={fallbackImage}
          alt={fallbackAlt}
          referrerPolicy="no-referrer"
          className="w-full h-full object-contain"
        />
      </div>
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden select-none">
      {/* Isolated WebGL Mount Container */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Projected 3D Craftsmanship Pins (Zero WebGL occlusion, DOM-transform projected) */}
      {showHotspots &&
        hotspots.map((hs, idx) => {
          const isSelected = activeHotspot?.id === hs.id;
          return (
            <button
              key={hs.id}
              ref={(el) => {
                hotspotElsRef.current[hs.id] = el;
              }}
              type="button"
              onClick={() => {
                setActiveHotspot((curr) => (curr?.id === hs.id ? null : hs));
                setAutoSpin(false);
              }}
              aria-label={`Inspect ${hs.label}`}
              className={`absolute top-0 left-0 z-10 w-6 h-6 rounded-full border text-[10px] font-mono font-bold flex items-center justify-center transition-colors shadow-md cursor-pointer ${
                isSelected
                  ? 'bg-[#B78C5B] text-[#181310] border-white ring-2 ring-[#B78C5B]/50'
                  : 'bg-[#181310]/90 text-[#FAF8F5] border-[#B78C5B] hover:bg-[#3F2A1D]'
              }`}
              style={{ opacity: 0 }}
            >
              {idx + 1}
            </button>
          );
        })}

      {/* Active Hotspot Detail Card */}
      {showHotspots && activeHotspot && (
        <div className="absolute top-14 left-3.5 z-10 max-w-[230px] bg-[#181310]/95 text-[#FAF8F5] border border-[#B78C5B]/60 p-3 shadow-xl">
          <div className="flex items-start justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#D7B284]">
              Craftsmanship
            </span>
            <button
              type="button"
              onClick={() => setActiveHotspot(null)}
              aria-label="Close detail"
              className="text-[#C8B9A8] hover:text-white cursor-pointer"
            >
              <X size={12} />
            </button>
          </div>
          <p className="font-display text-sm font-semibold text-white mt-0.5">
            {activeHotspot.label}
          </p>
          <p className="text-[11px] text-[#D9CFC3] leading-snug mt-1">{activeHotspot.detail}</p>
        </div>
      )}

      {/* Top Static Label (Solid surface) */}
      <div className="absolute top-3.5 left-3.5 z-10 pointer-events-none bg-white/95 border border-[var(--har-border)] px-3 py-1.5 text-[11px] font-semibold text-[var(--har-accent-dark)]">
        {colorName} <span aria-hidden="true">·</span> Interactive 3D
      </div>

      {/* Collapsible Bottom Control Dock (Solid Surfaces, Multi-Preset Studio Controls) */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center max-w-[95%]">
        <button
          type="button"
          onClick={() => setDockCollapsed((prev) => !prev)}
          className="inline-flex items-center gap-1.5 px-3 py-1 text-[10px] font-mono uppercase tracking-[0.14em] bg-[#181310]/90 text-white border border-b-0 border-[#4A3B31] hover:bg-[#3F2A1D] transition-colors cursor-pointer"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp size={12} /> Show Controls
            </>
          ) : (
            <>
              <ChevronDown size={12} /> Hide Controls
            </>
          )}
        </button>

        {!dockCollapsed && (
          <div className="flex flex-wrap items-center justify-center gap-1.5 bg-[#181310]/94 border border-[#4A3B31] px-2.5 py-2 shadow-lg">
            {/* Lighting Presets */}
            <div className="flex items-center gap-1 pr-1.5 border-r border-white/15">
              <Sun size={12} className="text-[#C8A27A] mr-0.5 shrink-0" />
              {(
                [
                  { id: 'gallery', label: 'Gallery' },
                  { id: 'warm', label: 'Warm' },
                  { id: 'nocturne', label: 'Nocturne' },
                ] as const
              ).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setLightingPreset(preset.id)}
                  className={`px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    lightingPreset === preset.id
                      ? 'bg-[#B78C5B] text-[#181310] font-semibold'
                      : 'text-[#EAE2D6] hover:bg-white/10'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {/* Camera Angle Presets */}
            <div className="flex items-center gap-1 pr-1.5 border-r border-white/15">
              {(
                [
                  { id: 'front', label: 'Front' },
                  { id: 'profile', label: '3/4' },
                  { id: 'detail', label: 'Detail' },
                ] as const
              ).map((ang) => (
                <button
                  key={ang.id}
                  type="button"
                  onClick={() => handleCameraPreset(ang.id)}
                  className={`px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    cameraAngle === ang.id
                      ? 'bg-white/20 text-white font-semibold'
                      : 'text-[#EAE2D6] hover:bg-white/10'
                  }`}
                >
                  {ang.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowHotspots((s) => !s)}
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[#EAE2D6] hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer"
              title="Toggle 3D Craftsmanship Pins"
            >
              {showHotspots ? <Eye size={12} /> : <EyeOff size={12} />}
              Pins
            </button>

            <button
              type="button"
              onClick={() => setAutoSpin((s) => !s)}
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[#EAE2D6] hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer"
            >
              {autoSpin ? <Pause size={12} /> : <Play size={12} />}
              {autoSpin ? 'Pause' : 'Spin'}
            </button>

            <button
              type="button"
              onClick={() => handleCameraPreset('front')}
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[#EAE2D6] hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw size={12} />
              Reset
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
