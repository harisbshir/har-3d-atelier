import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { buildHeroAtelierShowcase } from '../three/garmentModels';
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

interface Hero3DAtelierProps {
  interactive: boolean;
  accentColorHex?: string;
  lightingPreset?: StudioLightingPreset;
}

export const Hero3DAtelier: React.FC<Hero3DAtelierProps> = ({
  interactive,
  accentColorHex = '#3F2A1D',
  lightingPreset = 'warm',
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const interactiveRef = useRef(interactive);
  const pointerNormRef = useRef({ x: 0, y: 0 });
  const jacketUpdateRef = useRef<((hex: string) => void) | null>(null);
  const lightRigRef = useRef<StudioLightRig | null>(null);
  const requestRenderRef = useRef<() => void>(() => {});
  const controlsRef = useRef<OrbitControls | null>(null);

  const [webglSupported, setWebglSupported] = useState(() => canInitializeWebGL());
  const [contextLost, setContextLost] = useState(false);

  interactiveRef.current = interactive;

  useEffect(() => {
    const container = mountRef.current;
    if (!container || !canInitializeWebGL()) {
      setWebglSupported(false);
      return;
    }

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = createStudioRenderer(isSoftwareGl, { alpha: true });
    renderer.setClearColor(0x000000, 0);
    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.touchAction = interactiveRef.current ? 'none' : 'pan-y';
    container.innerHTML = '';
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    const envTexture = attachStudioEnvironment(renderer, scene);
    const textures = createProceduralTextureSet(renderer);
    const lightRig = createStudioLightingRig(scene, isSoftwareGl, lightingPreset);
    lightRigRef.current = lightRig;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);
    const isNarrow = width / height < 0.9;
    const camera = new THREE.PerspectiveCamera(isNarrow ? 42 : 35, width / height, 0.1, 45);
    camera.position.set(0.12, 1.56, isNarrow ? 5.9 : 4.95);
    renderer.setSize(width, height, false);

    const controls = new OrbitControls(camera, canvas);
    controls.enabled = interactiveRef.current;
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.05;
    controls.minPolarAngle = Math.PI * 0.24;
    controls.maxPolarAngle = Math.PI * 0.51;
    controls.target.set(0, 1.18, 0);
    controls.update();
    controlsRef.current = controls;

    const showcase = buildHeroAtelierShowcase(textures);
    showcase.root.position.set(interactiveRef.current ? 0 : 0.72, 0, 0);
    scene.add(showcase.root);
    jacketUpdateRef.current = (hex: string) => showcase.jacketAssembly.updateColor(hex);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let timerId = 0;
    let disposed = false;
    let inViewport = true;
    let lastTime = performance.now();
    let smoothYaw = 0;
    let smoothPitch = 0;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const tick = () => {
      if (disposed || !inViewport) return;
      const now = performance.now();
      const delta = Math.min((now - lastTime) / 1000, 0.08);
      lastTime = now;

      const targetPosX = interactiveRef.current ? 0 : 0.72;
      showcase.root.position.x = THREE.MathUtils.damp(
        showcase.root.position.x,
        targetPosX,
        5,
        delta
      );

      if (!reducedMotion) {
        const targetYaw = pointerNormRef.current.x * 0.22;
        const targetPitch = pointerNormRef.current.y * 0.08;
        smoothYaw = THREE.MathUtils.damp(smoothYaw, targetYaw, 4.2, delta);
        smoothPitch = THREE.MathUtils.damp(smoothPitch, targetPitch, 4.2, delta);

        showcase.orbitGroup.rotation.y = smoothYaw + Math.sin(now * 0.00032) * 0.13;
        showcase.orbitGroup.rotation.x = smoothPitch;

        // Individual subtle architectural poise & counter-rotation
        showcase.jacketAssembly.root.rotation.y += delta * 0.16;
        showcase.shirtAssembly.root.rotation.y += delta * 0.12;
        showcase.pantsAssembly.root.rotation.y -= delta * 0.12;
        showcase.bootsAssembly.root.rotation.y -= delta * 0.15;

        showcase.haloRing.rotation.z = Math.sin(now * 0.00045) * 0.08;
        showcase.haloRing.position.y = 1.38 + Math.sin(now * 0.0008) * 0.035;
        showcase.particles.rotation.y += delta * 0.035;
      }

      controls.update();
      renderer.render(scene, camera);

      if (reducedMotion) return;

      if (isSoftwareGl) {
        scheduleSoftwareFrame(renderer, tick, (id) => {
          timerId = id;
        });
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        if (visible && !inViewport) {
          inViewport = true;
          lastTime = performance.now();
          tick();
        } else if (!visible) {
          inViewport = false;
          cancelAnimationFrame(frameId);
          clearTimeout(timerId);
        }
      },
      { threshold: 0.02 }
    );
    observer.observe(container);

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerNormRef.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNormRef.current.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
      lastTime = performance.now();
      tick();
    };
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    const resizeObserver = new ResizeObserver((entries) => {
      if (disposed) return;
      for (const entry of entries) {
        const w = Math.max(Math.round(entry.contentRect.width), 300);
        const h = Math.max(Math.round(entry.contentRect.height), 300);
        const narrow = w / h < 0.9;
        camera.fov = narrow ? 42 : 35;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
        if (!inViewport || reducedMotion) {
          renderer.render(scene, camera);
        }
      }
    });
    resizeObserver.observe(container);

    tick();

    requestRenderRef.current = () => {
      if (!disposed) {
        renderer.render(scene, camera);
      }
    };

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(timerId);
      observer.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      resizeObserver.disconnect();
      controls.dispose();
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      disposeObject3D(scene);
      envTexture.dispose();
      textures.dispose();
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
      controlsRef.current = null;
      jacketUpdateRef.current = null;
      lightRigRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.enabled = interactive;
      if (mountRef.current?.firstElementChild instanceof HTMLElement) {
        mountRef.current.firstElementChild.style.touchAction = interactive ? 'none' : 'pan-y';
      }
    }
  }, [interactive]);

  useEffect(() => {
    if (jacketUpdateRef.current && accentColorHex) {
      jacketUpdateRef.current(accentColorHex);
      requestRenderRef.current();
    }
  }, [accentColorHex]);

  useEffect(() => {
    if (lightRigRef.current) {
      lightRigRef.current.applyPreset(lightingPreset);
      requestRenderRef.current();
    }
  }, [lightingPreset]);

  if (!webglSupported || contextLost) {
    return null;
  }

  return (
    <div
      ref={mountRef}
      className={`w-full h-full ${
        interactive ? 'cursor-grab active:cursor-grabbing pointer-events-auto' : 'pointer-events-none'
      }`}
      aria-hidden="true"
    />
  );
};
