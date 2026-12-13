import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';

export type StudioLightingPreset = 'gallery' | 'warm' | 'nocturne';

let rectAreaUniformsReady = false;

export function canInitializeWebGL(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    const testCanvas = document.createElement('canvas');
    const gl =
      testCanvas.getContext('webgl2') ||
      testCanvas.getContext('webgl') ||
      testCanvas.getContext('experimental-webgl');
    if (!gl) return false;
    if ('getExtension' in gl && typeof gl.getExtension === 'function') {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
    return true;
  } catch {
    return false;
  }
}

export function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return true;
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function createStudioRenderer(
  isSoftwareGl: boolean,
  options: { alpha?: boolean } = {}
): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    alpha: Boolean(options.alpha),
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  return renderer;
}

/**
 * Generates an architectural studio environment map combining RoomEnvironment
 * with bespoke warm/neutral gallery softbox cards for crisp specular reflections
 * on brushed bronze hardware, full-grain leather, and horn buttons.
 */
export function attachStudioEnvironment(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene
): THREE.Texture {
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  pmremGenerator.compileEquirectangularShader();

  const envScene = new RoomEnvironment();

  // Warm overhead gallery light strip
  const skylightMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.25, 2.0) });
  const skylight = new THREE.Mesh(new THREE.PlaneGeometry(8, 2.2), skylightMat);
  skylight.position.set(0, 5.2, 0.5);
  skylight.rotation.x = Math.PI / 2;
  envScene.add(skylight);

  // Left warm studio softbox card
  const leftSoftMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.0, 1.75) });
  const leftSoft = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 5.5), leftSoftMat);
  leftSoft.position.set(-5.2, 2.6, 2.4);
  leftSoft.lookAt(0, 1.2, 0);
  envScene.add(leftSoft);

  // Right cool-neutral bounce card for sculpted fabric edge separation
  const rightBounceMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.5, 1.65) });
  const rightBounce = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 5.0), rightBounceMat);
  rightBounce.position.set(5.4, 2.2, -1.8);
  rightBounce.lookAt(0, 1.2, 0);
  envScene.add(rightBounce);

  // Warm travertine/bronze floor bounce strip
  const floorBounceMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 0.42, 0.3) });
  const floorBounce = new THREE.Mesh(new THREE.CircleGeometry(4.5, 24), floorBounceMat);
  floorBounce.position.set(0, -0.5, 0);
  floorBounce.rotation.x = -Math.PI / 2;
  envScene.add(floorBounce);

  const envTex = pmremGenerator.fromScene(envScene, 0.035).texture;
  scene.environment = envTex;

  envScene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry?.dispose();
      if (Array.isArray(obj.material)) {
        obj.material.forEach((m) => m.dispose());
      } else {
        obj.material?.dispose();
      }
    }
  });
  pmremGenerator.dispose();
  return envTex;
}

export interface StudioLightRig {
  group: THREE.Group;
  keyLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  rimLight: THREE.DirectionalLight;
  kickerLight: THREE.SpotLight;
  softboxes: THREE.RectAreaLight[];
  applyPreset: (preset: StudioLightingPreset) => void;
}

export function createStudioLightingRig(
  scene: THREE.Scene,
  isSoftwareGl: boolean,
  initialPreset: StudioLightingPreset = 'gallery'
): StudioLightRig {
  const group = new THREE.Group();

  const hemiLight = new THREE.HemisphereLight(0xf6f0e8, 0x3b2a1f, 0.72);
  hemiLight.position.set(0, 8, 0);
  group.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff4e6, 2.15);
  keyLight.position.set(3.8, 5.6, 4.4);
  keyLight.castShadow = !isSoftwareGl;
  if (!isSoftwareGl) {
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 18;
    const d = 3.4;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0003;
    keyLight.shadow.normalBias = 0.016;
    keyLight.shadow.radius = 3.2;
  }
  group.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xe4e9f2, 0.68);
  fillLight.position.set(-4.2, 2.8, 3.2);
  group.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xf0d5b4, 1.32);
  rimLight.position.set(-2.4, 4.4, -4.6);
  group.add(rimLight);

  // Overhead architectural spot kicker for crisp lapel, collar, and bronze highlights
  const kickerLight = new THREE.SpotLight(0xffe9cc, 6.5, 14, Math.PI / 4.2, 0.65, 1.4);
  kickerLight.position.set(0.6, 5.2, -1.8);
  kickerLight.target.position.set(0, 1.0, 0);
  group.add(kickerLight);
  group.add(kickerLight.target);

  const softboxes: THREE.RectAreaLight[] = [];
  if (!isSoftwareGl) {
    if (!rectAreaUniformsReady) {
      RectAreaLightUniformsLib.init();
      rectAreaUniformsReady = true;
    }
    const leftPanel = new THREE.RectAreaLight(0xfff7ec, 2.4, 3.0, 3.8);
    leftPanel.position.set(-3.4, 2.6, 2.4);
    leftPanel.lookAt(0, 1.1, 0);
    group.add(leftPanel);
    softboxes.push(leftPanel);

    const topPanel = new THREE.RectAreaLight(0xf9f5ef, 1.8, 3.4, 2.2);
    topPanel.position.set(0.2, 4.6, 0.8);
    topPanel.lookAt(0, 0.9, 0);
    group.add(topPanel);
    softboxes.push(topPanel);
  }

  scene.add(group);

  const applyPreset = (preset: StudioLightingPreset) => {
    if (preset === 'gallery') {
      hemiLight.color.setHex(0xf6f0e8);
      hemiLight.groundColor.setHex(0x3b2a1f);
      hemiLight.intensity = 0.72;
      keyLight.color.setHex(0xfff4e6);
      keyLight.intensity = 2.15;
      keyLight.position.set(3.8, 5.6, 4.4);
      fillLight.color.setHex(0xe4e9f2);
      fillLight.intensity = 0.68;
      rimLight.color.setHex(0xf0d5b4);
      rimLight.intensity = 1.32;
      kickerLight.color.setHex(0xfff1de);
      kickerLight.intensity = 5.5;
      softboxes.forEach((sb, idx) => {
        sb.color.setHex(idx === 0 ? 0xfff7ec : 0xf9f5ef);
        sb.intensity = idx === 0 ? 2.4 : 1.8;
      });
    } else if (preset === 'warm') {
      hemiLight.color.setHex(0xfbe5c8);
      hemiLight.groundColor.setHex(0x2a1b12);
      hemiLight.intensity = 0.64;
      keyLight.color.setHex(0xffd7a3);
      keyLight.intensity = 2.35;
      keyLight.position.set(4.5, 4.4, 3.5);
      fillLight.color.setHex(0xe8d4bd);
      fillLight.intensity = 0.46;
      rimLight.color.setHex(0xffc985);
      rimLight.intensity = 1.55;
      kickerLight.color.setHex(0xffcf94);
      kickerLight.intensity = 7.5;
      softboxes.forEach((sb, idx) => {
        sb.color.setHex(0xffdfb8);
        sb.intensity = idx === 0 ? 2.6 : 1.4;
      });
    } else {
      hemiLight.color.setHex(0xb8c6d9);
      hemiLight.groundColor.setHex(0x14100e);
      hemiLight.intensity = 0.44;
      keyLight.color.setHex(0xfff0dc);
      keyLight.intensity = 1.95;
      keyLight.position.set(3.2, 5.8, 2.8);
      fillLight.color.setHex(0x8ea4c2);
      fillLight.intensity = 0.38;
      rimLight.color.setHex(0xe7b980);
      rimLight.intensity = 2.2;
      kickerLight.color.setHex(0xecc28a);
      kickerLight.intensity = 9.0;
      softboxes.forEach((sb, idx) => {
        sb.color.setHex(idx === 0 ? 0xf6dfc2 : 0xd0ddef);
        sb.intensity = idx === 0 ? 1.9 : 1.2;
      });
    }
  };

  applyPreset(initialPreset);

  return { group, keyLight, hemiLight, rimLight, kickerLight, softboxes, applyPreset };
}

export interface ProceduralTextureSet {
  fabricAlbedo: THREE.CanvasTexture;
  fabricBump: THREE.CanvasTexture;
  fabricRoughness: THREE.CanvasTexture;
  leatherBump: THREE.CanvasTexture;
  travertineAlbedo: THREE.CanvasTexture;
  travertineBump: THREE.CanvasTexture;
  brushedBronzeBump: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  particleSprite: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextureSet(
  renderer: THREE.WebGLRenderer
): ProceduralTextureSet {
  const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy() || 1, 8);

  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // 1. High-definition diagonal twill / herringbone fabric albedo (256x256)
  const twillCanvas = document.createElement('canvas');
  twillCanvas.width = 256;
  twillCanvas.height = 256;
  const twillCtx = twillCanvas.getContext('2d')!;
  twillCtx.fillStyle = '#f7f7f7';
  twillCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    for (let x = 0; x < 256; x += 2) {
      const herringDir = Math.floor(x / 16) % 2 === 0 ? x + y : -x + y;
      const diag = (((herringDir % 8) + 8) % 8) / 8;
      const micro = (rand() - 0.5) * 6;
      const shade = Math.min(255, Math.max(210, Math.round(237 + Math.sin(diag * Math.PI * 2) * 12 + micro)));
      twillCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
      twillCtx.fillRect(x, y, 2, 2);
    }
  }
  const fabricAlbedo = new THREE.CanvasTexture(twillCanvas);
  fabricAlbedo.colorSpace = THREE.SRGBColorSpace;
  fabricAlbedo.wrapS = THREE.RepeatWrapping;
  fabricAlbedo.wrapT = THREE.RepeatWrapping;
  fabricAlbedo.repeat.set(9, 9);
  fabricAlbedo.anisotropy = maxAniso;

  // 2. Micro-weave fabric bump map + subtle roughness variation (256x256)
  const twillBumpCanvas = document.createElement('canvas');
  twillBumpCanvas.width = 256;
  twillBumpCanvas.height = 256;
  const tbCtx = twillBumpCanvas.getContext('2d')!;
  const twillRoughCanvas = document.createElement('canvas');
  twillRoughCanvas.width = 256;
  twillRoughCanvas.height = 256;
  const trCtx = twillRoughCanvas.getContext('2d')!;

  for (let y = 0; y < 256; y += 2) {
    for (let x = 0; x < 256; x += 2) {
      const herringDir = Math.floor(x / 16) % 2 === 0 ? x + y : -x + y;
      const diag = (((herringDir % 6) + 6) % 6) / 6;
      const v = Math.round(122 + Math.cos(diag * Math.PI * 2) * 38);
      tbCtx.fillStyle = `rgb(${v},${v},${v})`;
      tbCtx.fillRect(x, y, 2, 2);

      const rv = Math.round(192 + Math.sin(diag * Math.PI * 2) * 26);
      trCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      trCtx.fillRect(x, y, 2, 2);
    }
  }
  const fabricBump = new THREE.CanvasTexture(twillBumpCanvas);
  fabricBump.colorSpace = THREE.NoColorSpace;
  fabricBump.wrapS = THREE.RepeatWrapping;
  fabricBump.wrapT = THREE.RepeatWrapping;
  fabricBump.repeat.set(11, 11);
  fabricBump.anisotropy = maxAniso;

  const fabricRoughness = new THREE.CanvasTexture(twillRoughCanvas);
  fabricRoughness.colorSpace = THREE.NoColorSpace;
  fabricRoughness.wrapS = THREE.RepeatWrapping;
  fabricRoughness.wrapT = THREE.RepeatWrapping;
  fabricRoughness.repeat.set(11, 11);
  fabricRoughness.anisotropy = maxAniso;

  // 3. Fine Pebble Calfskin Grain Bump Map (256x256)
  const leatherCanvas = document.createElement('canvas');
  leatherCanvas.width = 256;
  leatherCanvas.height = 256;
  const lCtx = leatherCanvas.getContext('2d')!;
  lCtx.fillStyle = '#787878';
  lCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) {
    const cx = rand() * 256;
    const cy = rand() * 256;
    const r = 1.2 + rand() * 2.4;
    const lum = Math.round(136 + rand() * 82);
    const g = lCtx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, `rgb(${lum},${lum},${lum})`);
    g.addColorStop(0.7, `rgb(${Math.round(lum * 0.78)},${Math.round(lum * 0.78)},${Math.round(lum * 0.78)})`);
    g.addColorStop(1, 'rgba(95,95,95,0)');
    lCtx.fillStyle = g;
    lCtx.beginPath();
    lCtx.arc(cx, cy, r, 0, Math.PI * 2);
    lCtx.fill();
  }
  const leatherBump = new THREE.CanvasTexture(leatherCanvas);
  leatherBump.colorSpace = THREE.NoColorSpace;
  leatherBump.wrapS = THREE.RepeatWrapping;
  leatherBump.wrapT = THREE.RepeatWrapping;
  leatherBump.repeat.set(7, 7);
  leatherBump.anisotropy = maxAniso;

  // 4. Honed Warm Travertine Limestone Albedo + Mineral Pore Bump (512x512)
  const stoneCanvas = document.createElement('canvas');
  stoneCanvas.width = 512;
  stoneCanvas.height = 512;
  const sCtx = stoneCanvas.getContext('2d')!;
  const stoneBumpCanvas = document.createElement('canvas');
  stoneBumpCanvas.width = 512;
  stoneBumpCanvas.height = 512;
  const sbCtx = stoneBumpCanvas.getContext('2d')!;

  sCtx.fillStyle = '#EAE1D5';
  sCtx.fillRect(0, 0, 512, 512);
  sbCtx.fillStyle = '#909090';
  sbCtx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 2) {
    const wave =
      Math.sin(y * 0.045) * 7 +
      Math.cos(y * 0.13) * 4 +
      Math.sin(y * 0.31) * 2;
    const baseR = Math.round(231 + wave);
    const baseG = Math.round(221 + wave * 0.88);
    const baseB = Math.round(207 + wave * 0.76);
    sCtx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
    sCtx.fillRect(0, y, 512, 2);

    const bv = Math.round(142 + wave * 2.2);
    sbCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    sbCtx.fillRect(0, y, 512, 2);
  }
  for (let i = 0; i < 650; i++) {
    const px = rand() * 512;
    const py = rand() * 512;
    const w = 5 + rand() * 28;
    const h = 1 + rand() * 2.5;
    const isDarkPore = rand() > 0.45;
    sCtx.fillStyle = isDarkPore ? 'rgba(182, 168, 150, 0.36)' : 'rgba(253, 249, 244, 0.44)';
    sCtx.fillRect(px, py, w, h);

    sbCtx.fillStyle = isDarkPore ? 'rgba(92, 92, 92, 0.45)' : 'rgba(180, 180, 180, 0.35)';
    sbCtx.fillRect(px, py, w, h);
  }
  const travertineAlbedo = new THREE.CanvasTexture(stoneCanvas);
  travertineAlbedo.colorSpace = THREE.SRGBColorSpace;
  travertineAlbedo.wrapS = THREE.RepeatWrapping;
  travertineAlbedo.wrapT = THREE.RepeatWrapping;
  travertineAlbedo.repeat.set(2, 2);
  travertineAlbedo.anisotropy = maxAniso;

  const travertineBump = new THREE.CanvasTexture(stoneBumpCanvas);
  travertineBump.colorSpace = THREE.NoColorSpace;
  travertineBump.wrapS = THREE.RepeatWrapping;
  travertineBump.wrapT = THREE.RepeatWrapping;
  travertineBump.repeat.set(2, 2);
  travertineBump.anisotropy = maxAniso;

  // 5. Brushed Antique Bronze Linear Grain Bump (256x256)
  const bronzeCanvas = document.createElement('canvas');
  bronzeCanvas.width = 256;
  bronzeCanvas.height = 256;
  const bCtx = bronzeCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const lum = Math.round(112 + rand() * 34);
    bCtx.fillStyle = `rgb(${lum},${lum},${lum})`;
    bCtx.fillRect(0, y, 256, 1);
  }
  const brushedBronzeBump = new THREE.CanvasTexture(bronzeCanvas);
  brushedBronzeBump.colorSpace = THREE.NoColorSpace;
  brushedBronzeBump.wrapS = THREE.RepeatWrapping;
  brushedBronzeBump.wrapT = THREE.RepeatWrapping;
  brushedBronzeBump.repeat.set(3, 3);
  brushedBronzeBump.anisotropy = maxAniso;

  // 6. Soft Multi-Stop Radial Contact Shadow (256x256)
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 256;
  shadowCanvas.height = 256;
  const shCtx = shadowCanvas.getContext('2d')!;
  const shGrad = shCtx.createRadialGradient(128, 128, 8, 128, 128, 124);
  shGrad.addColorStop(0, 'rgba(20, 15, 12, 0.65)');
  shGrad.addColorStop(0.35, 'rgba(20, 15, 12, 0.34)');
  shGrad.addColorStop(0.7, 'rgba(20, 15, 12, 0.1)');
  shGrad.addColorStop(1, 'rgba(20, 15, 12, 0)');
  shCtx.fillStyle = shGrad;
  shCtx.fillRect(0, 0, 256, 256);
  const contactShadow = new THREE.CanvasTexture(shadowCanvas);

  // 7. Subtle Warm Particle Bokeh Sprite (64x64)
  const ptCanvas = document.createElement('canvas');
  ptCanvas.width = 64;
  ptCanvas.height = 64;
  const ptCtx = ptCanvas.getContext('2d')!;
  const ptGrad = ptCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
  ptGrad.addColorStop(0, 'rgba(255, 246, 228, 1)');
  ptGrad.addColorStop(0.35, 'rgba(222, 182, 132, 0.58)');
  ptGrad.addColorStop(0.7, 'rgba(183, 140, 91, 0.16)');
  ptGrad.addColorStop(1, 'rgba(183, 140, 91, 0)');
  ptCtx.fillStyle = ptGrad;
  ptCtx.fillRect(0, 0, 64, 64);
  const particleSprite = new THREE.CanvasTexture(ptCanvas);
  particleSprite.colorSpace = THREE.SRGBColorSpace;

  return {
    fabricAlbedo,
    fabricBump,
    fabricRoughness,
    leatherBump,
    travertineAlbedo,
    travertineBump,
    brushedBronzeBump,
    contactShadow,
    particleSprite,
    dispose: () => {
      fabricAlbedo.dispose();
      fabricBump.dispose();
      fabricRoughness.dispose();
      leatherBump.dispose();
      travertineAlbedo.dispose();
      travertineBump.dispose();
      brushedBronzeBump.dispose();
      contactShadow.dispose();
      particleSprite.dispose();
    },
  };
}

export function scheduleSoftwareFrame(
  renderer: THREE.WebGLRenderer,
  cb: () => void,
  registerTimer: (id: number) => void
) {
  const gl = renderer.getContext() as WebGL2RenderingContext;
  if (!gl || typeof gl.fenceSync !== 'function') {
    const id = window.setTimeout(cb, 80);
    registerTimer(id);
    return;
  }
  const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  const poll = () => {
    const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
    if (state === gl.UNSIGNALED) {
      const id = window.setTimeout(poll, 5);
      registerTimer(id);
    } else {
      if (sync) gl.deleteSync(sync);
      const id = window.setTimeout(cb, 80);
      registerTimer(id);
    }
  };
  const id = window.setTimeout(poll, 5);
  registerTimer(id);
}

export function disposeObject3D(root: THREE.Object3D) {
  root.traverse((child) => {
    if (child instanceof THREE.Mesh || child instanceof THREE.Points || child instanceof THREE.Line) {
      child.geometry?.dispose();
      if (Array.isArray(child.material)) {
        child.material.forEach((m) => m.dispose());
      } else if (child.material) {
        child.material.dispose();
      }
    }
  });
}
