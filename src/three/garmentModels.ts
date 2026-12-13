import * as THREE from 'three';
import { Category } from '../types/store';
import { ProceduralTextureSet } from './studioEngine';

export interface GarmentHotspot {
  id: string;
  label: string;
  detail: string;
  localPosition: [number, number, number];
}

export interface Garment3DAssembly {
  root: THREE.Group;
  garmentGroup: THREE.Group;
  primaryMaterials: THREE.MeshPhysicalMaterial[];
  hotspots: GarmentHotspot[];
  updateColor: (hex: string, materialHint?: string) => void;
}

function createBrushedBronzeMaterial(textures: ProceduralTextureSet): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0xc49a65,
    bumpMap: textures.brushedBronzeBump,
    bumpScale: 0.004,
    metalness: 0.92,
    roughness: 0.22,
    clearcoat: 0.35,
    clearcoatRoughness: 0.25,
  });
}

function buildAtelierPedestal(
  textures: ProceduralTextureSet,
  radius = 0.92,
  includeStandPole = true,
  standHeight = 1.45
): THREE.Group {
  const group = new THREE.Group();

  // Soft contact shadow grounded at y = 0.002
  const shadowGeo = new THREE.PlaneGeometry(radius * 3.3, radius * 3.3);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.002;
  group.add(shadowMesh);

  // Tiered beveled honed-travertine plinth (bottom at y = 0)
  const plinthPoints = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(radius, 0),
    new THREE.Vector2(radius, 0.052),
    new THREE.Vector2(radius * 0.96, 0.082),
    new THREE.Vector2(radius * 0.9, 0.082),
    new THREE.Vector2(radius * 0.88, 0.142),
    new THREE.Vector2(0, 0.142),
  ];
  const plinthGeo = new THREE.LatheGeometry(plinthPoints, 64);
  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.travertineAlbedo,
    bumpMap: textures.travertineBump,
    bumpScale: 0.006,
    roughness: 0.68,
    metalness: 0.04,
  });
  const plinth = new THREE.Mesh(plinthGeo, plinthMat);
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  group.add(plinth);

  const bronzeMat = createBrushedBronzeMaterial(textures);

  // Dual brushed antique bronze architectural inlay rings
  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.905, 0.01, 16, 72),
    bronzeMat
  );
  outerRing.rotation.x = Math.PI / 2;
  outerRing.position.y = 0.088;
  group.add(outerRing);

  const innerRing = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.84, 0.005, 12, 72),
    bronzeMat
  );
  innerRing.rotation.x = Math.PI / 2;
  innerRing.position.y = 0.143;
  group.add(innerRing);

  if (includeStandPole) {
    // Weighted brushed bronze base plate + fluted display column + walnut finial
    const plateGeo = new THREE.CylinderGeometry(0.14, 0.18, 0.032, 36);
    const plate = new THREE.Mesh(plateGeo, bronzeMat);
    plate.position.y = 0.158;
    plate.castShadow = true;
    group.add(plate);

    const poleGeo = new THREE.CylinderGeometry(0.021, 0.026, standHeight, 24);
    const poleMat = new THREE.MeshPhysicalMaterial({
      color: 0x261a13,
      metalness: 0.62,
      roughness: 0.34,
    });
    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.y = 0.16 + standHeight / 2;
    pole.castShadow = true;
    group.add(pole);

    const collarCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.048, 0.055, 28),
      bronzeMat
    );
    collarCap.position.y = 0.16 + standHeight;
    group.add(collarCap);

    // Sculpted walnut mannequin neck finial
    const finialMat = new THREE.MeshPhysicalMaterial({
      color: 0x3b2619,
      roughness: 0.42,
      metalness: 0.05,
      clearcoat: 0.25,
    });
    const neckBlock = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.118, 0.14, 32),
      finialMat
    );
    neckBlock.position.y = 0.22 + standHeight;
    neckBlock.castShadow = true;
    group.add(neckBlock);

    const brassDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.098, 0.098, 0.014, 32),
      bronzeMat
    );
    brassDisc.position.y = 0.295 + standHeight;
    group.add(brassDisc);
  }

  return group;
}

function createGarmentMaterial(
  colorHex: string,
  textures: ProceduralTextureSet,
  options: { isLeather?: boolean; isSuede?: boolean } = {}
): THREE.MeshPhysicalMaterial {
  if (options.isLeather) {
    return new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(colorHex),
      bumpMap: textures.leatherBump,
      bumpScale: 0.016,
      roughness: 0.3,
      metalness: 0.06,
      clearcoat: 0.42,
      clearcoatRoughness: 0.3,
    });
  }
  if (options.isSuede) {
    return new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(colorHex),
      bumpMap: textures.leatherBump,
      bumpScale: 0.025,
      roughness: 0.88,
      metalness: 0.02,
      sheen: 0.92,
      sheenRoughness: 0.68,
      sheenColor: new THREE.Color(colorHex).lerp(new THREE.Color('#ffffff'), 0.28),
    });
  }
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(colorHex),
    map: textures.fabricAlbedo,
    bumpMap: textures.fabricBump,
    bumpScale: 0.015,
    roughnessMap: textures.fabricRoughness,
    roughness: 0.78,
    metalness: 0.02,
    sheen: 0.52,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color(colorHex).lerp(new THREE.Color('#fff8ef'), 0.3),
  });
}

function buildJacketAssembly(
  colorHex: string,
  materialHint: string,
  textures: ProceduralTextureSet
): Garment3DAssembly {
  const root = new THREE.Group();
  const pedestal = buildAtelierPedestal(textures, 0.88, true, 1.56);
  root.add(pedestal);

  const garmentGroup = new THREE.Group();
  garmentGroup.position.y = 0.82;
  root.add(garmentGroup);

  const hintLower = materialHint.toLowerCase();
  const isLeather = hintLower.includes('leather') || hintLower.includes('shearling');
  const isSuede = hintLower.includes('suede');
  const primaryMat = createGarmentMaterial(colorHex, textures, { isLeather, isSuede });
  const liningMat = new THREE.MeshPhysicalMaterial({
    color: 0x221914,
    roughness: 0.42,
    metalness: 0.08,
    sheen: 0.4,
    sheenColor: new THREE.Color(0x8d6a4f),
  });
  const hardwareMat = createBrushedBronzeMaterial(textures);
  const hornButtonMat = new THREE.MeshPhysicalMaterial({
    color: 0x2b1d15,
    roughness: 0.22,
    metalness: 0.08,
    clearcoat: 0.72,
    clearcoatRoughness: 0.18,
  });

  // 1. Sculpted tailored torso shell with natural waist suppression & flare
  const torsoProfile = [
    new THREE.Vector2(0.02, 0.0),
    new THREE.Vector2(0.36, 0.02),
    new THREE.Vector2(0.335, 0.26),
    new THREE.Vector2(0.292, 0.49),
    new THREE.Vector2(0.362, 0.73),
    new THREE.Vector2(0.345, 0.94),
    new THREE.Vector2(0.165, 1.03),
    new THREE.Vector2(0.0, 1.03),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoProfile, 48);
  const torso = new THREE.Mesh(torsoGeo, primaryMat);
  torso.scale.set(1.06, 1.0, 0.65);
  torso.castShadow = true;
  torso.receiveShadow = true;
  garmentGroup.add(torso);

  // Subtle inner satin lining V-insert visible at collar opening
  const liningV = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.08, 0.36, 24),
    liningMat
  );
  liningV.scale.set(0.95, 1.0, 0.68);
  liningV.position.set(0, 0.86, 0.085);
  garmentGroup.add(liningV);

  // 2. Shoulder yoke pad bar for crisp architectural tailoring
  const shoulderGeo = new THREE.CapsuleGeometry(0.105, 0.57, 10, 28);
  const shoulders = new THREE.Mesh(shoulderGeo, primaryMat);
  shoulders.rotation.z = Math.PI / 2;
  shoulders.position.set(0, 0.89, -0.01);
  shoulders.scale.set(1, 1, 0.88);
  shoulders.castShadow = true;
  garmentGroup.add(shoulders);

  // 3. Raised collar stand + folded undercollar
  const collarStand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.166, 0.196, 0.135, 36, 1, true, Math.PI * 0.16, Math.PI * 1.68),
    liningMat
  );
  collarStand.position.set(0, 1.02, -0.012);
  collarStand.rotation.y = Math.PI;
  garmentGroup.add(collarStand);

  const collarLeaf = new THREE.Mesh(
    new THREE.TorusGeometry(0.178, 0.026, 12, 36, Math.PI * 1.38),
    primaryMat
  );
  collarLeaf.rotation.x = Math.PI / 2 + 0.16;
  collarLeaf.rotation.z = -Math.PI * 0.19;
  collarLeaf.position.set(0, 1.05, -0.01);
  collarLeaf.castShadow = true;
  garmentGroup.add(collarLeaf);

  // 4. Sculpted beveled peak lapels (ExtrudeGeometry)
  const createLapelMesh = (side: -1 | 1) => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0.51);
    shape.lineTo(0.145 * side, 0.46);
    shape.lineTo(0.18 * side, 0.27);
    shape.lineTo(0.095 * side, 0.23);
    shape.lineTo(0.135 * side, 0.16);
    shape.lineTo(0.015 * side, -0.06);
    shape.lineTo(0, -0.06);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.026,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 3,
    });
    const mesh = new THREE.Mesh(geo, primaryMat);
    mesh.position.set(0.016 * side, 0.5, 0.22);
    mesh.rotation.y = -0.2 * side;
    mesh.rotation.x = -0.08;
    mesh.castShadow = true;
    return mesh;
  };
  garmentGroup.add(createLapelMesh(-1));
  garmentGroup.add(createLapelMesh(1));

  // Front overlap edge seam ridge
  const centerOverlap = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.56, 0.018),
    primaryMat
  );
  centerOverlap.position.set(0.02, 0.28, 0.225);
  centerOverlap.castShadow = true;
  garmentGroup.add(centerOverlap);

  // 5. Anatomical curved sleeves + cuff vent + kissing horn buttons
  const createSleeve = (side: -1 | 1) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.33 * side, 0.89, -0.01),
      new THREE.Vector3(0.455 * side, 0.62, 0.03),
      new THREE.Vector3(0.485 * side, 0.34, 0.08),
      new THREE.Vector3(0.44 * side, 0.1, 0.125),
    ]);
    const sleeveGeo = new THREE.TubeGeometry(curve, 28, 0.092, 22, false);
    const sleeve = new THREE.Mesh(sleeveGeo, primaryMat);
    sleeve.castShadow = true;
    sleeve.receiveShadow = true;
    garmentGroup.add(sleeve);

    const cuffCap = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.084, 0.022, 22), liningMat);
    cuffCap.position.set(0.44 * side, 0.1, 0.125);
    cuffCap.rotation.z = 0.18 * side;
    garmentGroup.add(cuffCap);

    for (let b = 0; b < 4; b++) {
      const btn = new THREE.Mesh(
        new THREE.CylinderGeometry(0.011, 0.011, 0.008, 14),
        b === 0 ? hardwareMat : hornButtonMat
      );
      btn.rotation.z = Math.PI / 2;
      btn.position.set(0.518 * side, 0.13 + b * 0.029, 0.115);
      garmentGroup.add(btn);
    }
  };
  createSleeve(-1);
  createSleeve(1);

  // 6. Double-breasted horn & antique-bronze rimmed front buttons
  const buttonRows = [0.43, 0.28, 0.13];
  buttonRows.forEach((yPos) => {
    [-0.068, 0.088].forEach((xPos) => {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.0035, 10, 22), hardwareMat);
      rim.position.set(xPos, yPos, 0.236);
      garmentGroup.add(rim);

      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.011, 20), hornButtonMat);
      core.rotation.x = Math.PI / 2;
      core.position.set(xPos, yPos, 0.232);
      core.castShadow = true;
      garmentGroup.add(core);
    });
  });

  // 7. Breast welt pocket + twin lower flap pockets
  const breastWelt = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.024, 0.018), primaryMat);
  breastWelt.position.set(0.18, 0.66, 0.215);
  breastWelt.rotation.y = 0.26;
  breastWelt.rotation.z = 0.09;
  breastWelt.castShadow = true;
  garmentGroup.add(breastWelt);

  [-1, 1].forEach((side) => {
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.044, 0.022), primaryMat);
    flap.position.set(0.2 * side, 0.26, 0.208);
    flap.rotation.y = 0.26 * side;
    flap.castShadow = true;
    garmentGroup.add(flap);
  });

  return {
    root,
    garmentGroup,
    primaryMaterials: [primaryMat],
    hotspots: [
      {
        id: 'lapel',
        label: 'Peak Lapel & Collar Roll',
        detail: 'Hand-pressed structured peak lapel over satin undercollar',
        localPosition: [0.14, 1.56, 0.25],
      },
      {
        id: 'buttons',
        label: 'Horn & Bronze Hardware',
        detail: 'Double-breasted natural horn buttons with brushed bronze rims',
        localPosition: [0.09, 1.12, 0.25],
      },
      {
        id: 'cuff',
        label: 'Articulated Sleeve & Cuff',
        detail: 'Four-button functional surgeon cuff with silk interior lining',
        localPosition: [0.51, 0.98, 0.13],
      },
    ],
    updateColor: (hex, hint = materialHint) => {
      primaryMat.color.set(hex);
      const lower = hint.toLowerCase();
      if (!lower.includes('leather') && !lower.includes('suede')) {
        primaryMat.sheenColor.set(hex).lerp(new THREE.Color('#fff8ef'), 0.28);
      }
      primaryMat.needsUpdate = true;
    },
  };
}

function buildShirtAssembly(
  colorHex: string,
  _materialHint: string,
  textures: ProceduralTextureSet
): Garment3DAssembly {
  const root = new THREE.Group();
  const pedestal = buildAtelierPedestal(textures, 0.84, true, 1.52);
  root.add(pedestal);

  const garmentGroup = new THREE.Group();
  garmentGroup.position.y = 0.86;
  root.add(garmentGroup);

  const primaryMat = createGarmentMaterial(colorHex, textures);
  primaryMat.roughness = 0.66;
  primaryMat.sheen = 0.58;

  const pearlMat = new THREE.MeshPhysicalMaterial({
    color: 0xf7f2ea,
    roughness: 0.14,
    metalness: 0.06,
    clearcoat: 1.0,
    iridescence: 0.72,
    iridescenceIOR: 1.35,
  });

  // 1. Tailored draped shirt silhouette
  const shirtProfile = [
    new THREE.Vector2(0.02, 0.0),
    new THREE.Vector2(0.315, 0.03),
    new THREE.Vector2(0.285, 0.34),
    new THREE.Vector2(0.338, 0.68),
    new THREE.Vector2(0.318, 0.91),
    new THREE.Vector2(0.148, 0.98),
    new THREE.Vector2(0, 0.98),
  ];
  const shirtGeo = new THREE.LatheGeometry(shirtProfile, 44);
  const shirtBody = new THREE.Mesh(shirtGeo, primaryMat);
  shirtBody.scale.set(1.04, 1.0, 0.61);
  shirtBody.castShadow = true;
  shirtBody.receiveShadow = true;
  garmentGroup.add(shirtBody);

  // 2. Shoulder yoke + rear yoke ridge
  const shoulderMesh = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.088, 0.53, 10, 24),
    primaryMat
  );
  shoulderMesh.rotation.z = Math.PI / 2;
  shoulderMesh.position.set(0, 0.86, -0.01);
  shoulderMesh.scale.set(1, 1, 0.84);
  shoulderMesh.castShadow = true;
  garmentGroup.add(shoulderMesh);

  // 3. Spread collar stand + crisp folded points
  const collarRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.146, 0.172, 0.088, 32, 1, true),
    primaryMat
  );
  collarRing.position.set(0, 0.975, -0.008);
  garmentGroup.add(collarRing);

  [-1, 1].forEach((side) => {
    const pointShape = new THREE.Shape();
    pointShape.moveTo(0, 0.145);
    pointShape.lineTo(0.125 * side, 0.112);
    pointShape.lineTo(0.104 * side, 0);
    pointShape.lineTo(0.012 * side, 0.032);
    pointShape.closePath();

    const pointMesh = new THREE.Mesh(
      new THREE.ExtrudeGeometry(pointShape, {
        depth: 0.014,
        bevelEnabled: true,
        bevelThickness: 0.005,
        bevelSize: 0.005,
        bevelSegments: 2,
      }),
      primaryMat
    );
    pointMesh.position.set(0.012 * side, 0.875, 0.17);
    pointMesh.rotation.y = -0.28 * side;
    pointMesh.rotation.x = -0.14;
    pointMesh.castShadow = true;
    garmentGroup.add(pointMesh);
  });

  // 4. Center French placket + 6 mother-of-pearl buttons
  const placket = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.83, 0.022), primaryMat);
  placket.position.set(0, 0.48, 0.206);
  placket.castShadow = true;
  garmentGroup.add(placket);

  [0.83, 0.7, 0.57, 0.44, 0.31, 0.18].forEach((yPos) => {
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.01, 18), pearlMat);
    btn.rotation.x = Math.PI / 2;
    btn.position.set(0, yPos, 0.22);
    garmentGroup.add(btn);
  });

  // 5. Sleeves & buttoned barrel cuffs
  const addSleeve = (side: -1 | 1) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.3 * side, 0.85, -0.01),
      new THREE.Vector3(0.415 * side, 0.58, 0.02),
      new THREE.Vector3(0.445 * side, 0.31, 0.06),
      new THREE.Vector3(0.41 * side, 0.09, 0.09),
    ]);
    const sleeve = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 24, 0.078, 18, false),
      primaryMat
    );
    sleeve.castShadow = true;
    garmentGroup.add(sleeve);

    const cuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.073, 0.073, 0.08, 22),
      primaryMat
    );
    cuff.position.set(0.41 * side, 0.08, 0.09);
    cuff.rotation.z = 0.14 * side;
    cuff.castShadow = true;
    garmentGroup.add(cuff);

    const cuffBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.008, 14), pearlMat);
    cuffBtn.rotation.z = Math.PI / 2;
    cuffBtn.position.set(0.482 * side, 0.08, 0.095);
    garmentGroup.add(cuffBtn);
  };
  addSleeve(-1);
  addSleeve(1);

  // 6. Mitred chest patch pocket
  const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.14, 0.014), primaryMat);
  pocket.position.set(0.165, 0.63, 0.196);
  pocket.rotation.y = 0.22;
  pocket.castShadow = true;
  garmentGroup.add(pocket);

  return {
    root,
    garmentGroup,
    primaryMaterials: [primaryMat],
    hotspots: [
      {
        id: 'collar',
        label: 'Spread Collar Architecture',
        detail: 'Two-piece fused collar band with crisp tailored points',
        localPosition: [0.1, 1.82, 0.2],
      },
      {
        id: 'placket',
        label: 'Mother-of-Pearl Placket',
        detail: 'Iridescent trochus shell buttons along a single-needle French placket',
        localPosition: [0.02, 1.44, 0.23],
      },
      {
        id: 'cuff',
        label: 'Barrel Cuff & Gauntlet',
        detail: 'Structured single-button barrel cuff with clean mitered edge',
        localPosition: [0.46, 0.96, 0.11],
      },
    ],
    updateColor: (hex) => {
      primaryMat.color.set(hex);
      primaryMat.sheenColor.set(hex).lerp(new THREE.Color('#ffffff'), 0.35);
      primaryMat.needsUpdate = true;
    },
  };
}

function buildPantsAssembly(
  colorHex: string,
  _materialHint: string,
  textures: ProceduralTextureSet
): Garment3DAssembly {
  const root = new THREE.Group();
  const pedestal = buildAtelierPedestal(textures, 0.85, false);
  root.add(pedestal);

  const garmentGroup = new THREE.Group();
  garmentGroup.position.y = 0.16;
  root.add(garmentGroup);

  const primaryMat = createGarmentMaterial(colorHex, textures);
  const bronzeMat = createBrushedBronzeMaterial(textures);
  const beltMat = new THREE.MeshPhysicalMaterial({
    color: 0x241913,
    bumpMap: textures.leatherBump,
    bumpScale: 0.014,
    roughness: 0.34,
    metalness: 0.05,
    clearcoat: 0.25,
  });

  // 1. Tailored waistband & upper hip block
  const waistband = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.34, 0.14, 40),
    primaryMat
  );
  waistband.scale.set(1.04, 1.0, 0.68);
  waistband.position.y = 1.48;
  waistband.castShadow = true;
  garmentGroup.add(waistband);

  // 2. Sculpted saddle-leather belt + chamfered bronze buckle + belt loops
  const beltStrap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.326, 0.326, 0.055, 40),
    beltMat
  );
  beltStrap.scale.set(1.04, 1.0, 0.69);
  beltStrap.position.y = 1.5;
  garmentGroup.add(beltStrap);

  const buckle = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.0085, 12, 28), bronzeMat);
  buckle.position.set(0, 1.5, 0.234);
  buckle.scale.set(1.22, 0.86, 0.72);
  garmentGroup.add(buckle);

  [-0.18, -0.07, 0.07, 0.18].forEach((xPos) => {
    const loop = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.08, 0.016), primaryMat);
    loop.position.set(xPos, 1.5, 0.222 - Math.abs(xPos) * 0.14);
    loop.rotation.y = xPos * 1.1;
    garmentGroup.add(loop);
  });

  // 3. Hip seat bridge
  const seat = new THREE.Mesh(
    new THREE.CylinderGeometry(0.335, 0.35, 0.24, 40),
    primaryMat
  );
  seat.scale.set(1.04, 1.0, 0.68);
  seat.position.y = 1.32;
  seat.castShadow = true;
  garmentGroup.add(seat);

  // 4. Tailored left & right pleated legs with pressed crease & turn-up cuffs
  const createLeg = (side: -1 | 1) => {
    const legProfile = [
      new THREE.Vector2(0.115, 0.0),
      new THREE.Vector2(0.125, 0.08),
      new THREE.Vector2(0.135, 0.45),
      new THREE.Vector2(0.155, 0.88),
      new THREE.Vector2(0.175, 1.24),
    ];
    const legGeo = new THREE.LatheGeometry(legProfile, 32);
    const leg = new THREE.Mesh(legGeo, primaryMat);
    leg.scale.set(0.95, 1.0, 0.88);
    leg.position.set(0.165 * side, 0.04, 0);
    leg.rotation.z = -0.025 * side;
    leg.castShadow = true;
    leg.receiveShadow = true;
    garmentGroup.add(leg);

    // Double front pleat folds
    const primaryPleat = new THREE.Mesh(new THREE.BoxGeometry(0.014, 1.15, 0.03), primaryMat);
    primaryPleat.position.set(0.165 * side, 0.65, 0.122);
    primaryPleat.rotation.z = -0.025 * side;
    garmentGroup.add(primaryPleat);

    const sidePleat = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.38, 0.024), primaryMat);
    sidePleat.position.set(0.22 * side, 1.12, 0.11);
    sidePleat.rotation.z = -0.025 * side;
    garmentGroup.add(sidePleat);

    // Tailored 4.5cm turn-up cuff
    const cuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.127, 0.125, 0.068, 32),
      primaryMat
    );
    cuff.scale.set(0.96, 1.0, 0.9);
    cuff.position.set(0.18 * side, 0.055, 0);
    cuff.castShadow = true;
    garmentGroup.add(cuff);
  };
  createLeg(-1);
  createLeg(1);

  return {
    root,
    garmentGroup,
    primaryMaterials: [primaryMat],
    hotspots: [
      {
        id: 'waistband',
        label: 'Saddle Belt & Bronze Buckle',
        detail: 'Extended tab waistband paired with brushed antique bronze hardware',
        localPosition: [0.02, 1.66, 0.24],
      },
      {
        id: 'pleats',
        label: 'Double Front Pleats',
        detail: 'Deep tailored pleats flowing into a crisp center-pressed drape',
        localPosition: [0.17, 1.18, 0.15],
      },
      {
        id: 'cuff',
        label: 'Weighted Turn-Up Cuff',
        detail: '4.5 cm architectural trouser hem anchoring clean vertical drape',
        localPosition: [0.18, 0.24, 0.12],
      },
    ],
    updateColor: (hex) => {
      primaryMat.color.set(hex);
      primaryMat.sheenColor.set(hex).lerp(new THREE.Color('#ffffff'), 0.25);
      primaryMat.needsUpdate = true;
    },
  };
}

function buildSingleBoot(
  primaryMat: THREE.MeshPhysicalMaterial,
  gussetMat: THREE.MeshStandardMaterial,
  soleMat: THREE.MeshStandardMaterial,
  weltMat: THREE.MeshStandardMaterial,
  pullTabMat: THREE.MeshStandardMaterial,
  bronzeMat: THREE.MeshPhysicalMaterial
): THREE.Group {
  const boot = new THREE.Group();

  // 1. Sculpted outsole footprint (ExtrudeGeometry)
  const soleShape = new THREE.Shape();
  soleShape.moveTo(-0.1, -0.34);
  soleShape.quadraticCurveTo(0.0, -0.39, 0.1, -0.34);
  soleShape.lineTo(0.125, -0.04);
  soleShape.quadraticCurveTo(0.135, 0.18, 0.095, 0.34);
  soleShape.quadraticCurveTo(0.0, 0.41, -0.095, 0.34);
  soleShape.quadraticCurveTo(-0.135, 0.18, -0.125, -0.04);
  soleShape.closePath();

  const soleGeo = new THREE.ExtrudeGeometry(soleShape, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 3,
  });
  soleGeo.rotateX(Math.PI / 2);
  const sole = new THREE.Mesh(soleGeo, soleMat);
  sole.position.y = 0.058;
  sole.castShadow = true;
  sole.receiveShadow = true;
  boot.add(sole);

  // 2. Stacked leather heel block + rubber top-lift
  const heelGeo = new THREE.CylinderGeometry(0.105, 0.102, 0.072, 28);
  const heel = new THREE.Mesh(heelGeo, weltMat);
  heel.scale.set(1.0, 1.0, 1.25);
  heel.position.set(0, 0.038, -0.23);
  heel.castShadow = true;
  boot.add(heel);

  const heelLift = new THREE.Mesh(
    new THREE.CylinderGeometry(0.103, 0.103, 0.016, 28),
    soleMat
  );
  heelLift.scale.set(1.0, 1.0, 1.25);
  heelLift.position.set(0, 0.009, -0.23);
  boot.add(heelLift);

  // 3. Stitched Goodyear storm welt rim
  const welt = new THREE.Mesh(
    new THREE.ExtrudeGeometry(soleShape, {
      depth: 0.018,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.006,
      bevelSegments: 2,
    }),
    weltMat
  );
  welt.geometry.rotateX(Math.PI / 2);
  welt.position.y = 0.084;
  welt.scale.set(1.035, 1.0, 1.025);
  boot.add(welt);

  // 4. Sculpted almond vamp & toe box
  const vampGeo = new THREE.SphereGeometry(0.124, 32, 24);
  const vamp = new THREE.Mesh(vampGeo, primaryMat);
  vamp.scale.set(0.95, 0.72, 2.25);
  vamp.position.set(0, 0.145, 0.12);
  vamp.castShadow = true;
  vamp.receiveShadow = true;
  boot.add(vamp);

  // 5. Instep bridge transition
  const instep = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.125, 0.22, 28),
    primaryMat
  );
  instep.rotation.x = 0.65;
  instep.scale.set(0.92, 1.0, 0.98);
  instep.position.set(0, 0.24, -0.02);
  instep.castShadow = true;
  boot.add(instep);

  // 6. Tapered ankle shaft with rolled leather collar
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.112, 0.122, 0.44, 32),
    primaryMat
  );
  shaft.scale.set(0.88, 1.0, 1.12);
  shaft.position.set(0, 0.34, -0.15);
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  boot.add(shaft);

  const collarRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.112, 0.012, 14, 32),
    primaryMat
  );
  collarRim.rotation.x = Math.PI / 2;
  collarRim.scale.set(0.88, 1.12, 1.0);
  collarRim.position.set(0, 0.56, -0.15);
  boot.add(collarRim);

  // 7. Twin matte-ribbed Chelsea elastic side gussets
  [-1, 1].forEach((side) => {
    const gusset = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.26, 0.115), gussetMat);
    gusset.position.set(0.095 * side, 0.37, -0.145);
    boot.add(gusset);
  });

  // 8. Woven heel pull-tab + antique bronze rivet
  const pullTab = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.085, 0.016), pullTabMat);
  pullTab.position.set(0, 0.585, -0.275);
  pullTab.rotation.x = 0.18;
  boot.add(pullTab);

  const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.012, 16), bronzeMat);
  rivet.rotation.x = Math.PI / 2;
  rivet.position.set(0, 0.555, -0.28);
  boot.add(rivet);

  return boot;
}

function buildBootsAssembly(
  colorHex: string,
  materialHint: string,
  textures: ProceduralTextureSet
): Garment3DAssembly {
  const root = new THREE.Group();
  const pedestal = buildAtelierPedestal(textures, 0.96, false);
  root.add(pedestal);

  const garmentGroup = new THREE.Group();
  garmentGroup.position.y = 0.14;
  root.add(garmentGroup);

  const isSuede = materialHint.toLowerCase().includes('suede');
  const primaryMat = createGarmentMaterial(colorHex, textures, {
    isLeather: !isSuede,
    isSuede,
  });

  const gussetMat = new THREE.MeshStandardMaterial({
    color: 0x1e1916,
    bumpMap: textures.fabricBump,
    bumpScale: 0.022,
    roughness: 0.92,
    metalness: 0.02,
  });
  const soleMat = new THREE.MeshStandardMaterial({
    color: 0x171412,
    roughness: 0.84,
    metalness: 0.04,
  });
  const weltMat = new THREE.MeshStandardMaterial({
    color: 0x3b2618,
    roughness: 0.44,
    metalness: 0.06,
  });
  const pullTabMat = new THREE.MeshStandardMaterial({
    color: 0x261d17,
    roughness: 0.85,
  });
  const bronzeMat = createBrushedBronzeMaterial(textures);

  const leftBoot = buildSingleBoot(primaryMat, gussetMat, soleMat, weltMat, pullTabMat, bronzeMat);
  leftBoot.position.set(-0.22, 0, 0.06);
  leftBoot.rotation.y = 0.24;
  leftBoot.scale.setScalar(1.38);
  garmentGroup.add(leftBoot);

  const rightBoot = buildSingleBoot(primaryMat, gussetMat, soleMat, weltMat, pullTabMat, bronzeMat);
  rightBoot.position.set(0.24, 0, -0.06);
  rightBoot.rotation.y = -0.38;
  rightBoot.scale.setScalar(1.38);
  garmentGroup.add(rightBoot);

  return {
    root,
    garmentGroup,
    primaryMaterials: [primaryMat],
    hotspots: [
      {
        id: 'vamp',
        label: 'Sculpted Almond Last',
        detail: 'Single-piece wholecut vamp with natural hand-burnished toe profile',
        localPosition: [-0.14, 0.36, 0.34],
      },
      {
        id: 'welt',
        label: '360° Goodyear Storm Welt',
        detail: 'Resoleable stacked leather heel & stitched storm welt construction',
        localPosition: [0.31, 0.24, 0.14],
      },
      {
        id: 'gusset',
        label: 'Elastic Gusset & Bronze Rivet',
        detail: 'High-tension ribbed side gore with signature HAR bronze heel rivet',
        localPosition: [-0.34, 0.65, -0.08],
      },
    ],
    updateColor: (hex, hint = materialHint) => {
      primaryMat.color.set(hex);
      if (hint.toLowerCase().includes('suede')) {
        primaryMat.sheenColor.set(hex).lerp(new THREE.Color('#ffffff'), 0.24);
      }
      primaryMat.needsUpdate = true;
    },
  };
}

export function createCategoryGarment3D(
  category: Category,
  colorHex: string,
  materialHint: string,
  textures: ProceduralTextureSet
): Garment3DAssembly {
  switch (category) {
    case 'Shirts':
      return buildShirtAssembly(colorHex, materialHint, textures);
    case 'Pants':
      return buildPantsAssembly(colorHex, materialHint, textures);
    case 'Boots':
      return buildBootsAssembly(colorHex, materialHint, textures);
    case 'Jackets':
    default:
      return buildJacketAssembly(colorHex, materialHint, textures);
  }
}

export function buildHeroAtelierShowcase(textures: ProceduralTextureSet): {
  root: THREE.Group;
  orbitGroup: THREE.Group;
  jacketAssembly: Garment3DAssembly;
  shirtAssembly: Garment3DAssembly;
  pantsAssembly: Garment3DAssembly;
  bootsAssembly: Garment3DAssembly;
  haloRing: THREE.Mesh;
  particles: THREE.Points;
} {
  const root = new THREE.Group();
  const orbitGroup = new THREE.Group();
  root.add(orbitGroup);

  const bronzeMat = createBrushedBronzeMaterial(textures);
  const travertineMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.travertineAlbedo,
    bumpMap: textures.travertineBump,
    bumpScale: 0.005,
    roughness: 0.6,
    metalness: 0.05,
  });

  // Reflective honed-travertine architectural stage disc
  const stageFloor = new THREE.Mesh(
    new THREE.CylinderGeometry(2.65, 2.75, 0.06, 72),
    new THREE.MeshPhysicalMaterial({
      color: 0x261d17,
      map: textures.travertineAlbedo,
      roughness: 0.34,
      metalness: 0.12,
      clearcoat: 0.45,
      clearcoatRoughness: 0.25,
    })
  );
  stageFloor.position.set(0, -0.03, 0);
  stageFloor.receiveShadow = true;
  orbitGroup.add(stageFloor);

  const stageBronzeTrim = new THREE.Mesh(
    new THREE.TorusGeometry(2.68, 0.014, 14, 96),
    bronzeMat
  );
  stageBronzeTrim.rotation.x = Math.PI / 2;
  stageBronzeTrim.position.set(0, 0.002, 0);
  orbitGroup.add(stageBronzeTrim);

  // Monumental brushed-bronze & travertine Har architectural portal
  const portalZ = -0.58;
  [-1.52, 1.52].forEach((xPos) => {
    const basePlinth = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.24), travertineMat);
    basePlinth.position.set(xPos, 0.11, portalZ);
    basePlinth.castShadow = true;
    basePlinth.receiveShadow = true;
    orbitGroup.add(basePlinth);

    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.065, 2.75, 0.065), bronzeMat);
    pillar.position.set(xPos, 1.44, portalZ);
    pillar.castShadow = true;
    orbitGroup.add(pillar);

    // Subtle warm recessed architectural light strip on inner edge
    const lightStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.012, 2.48, 0.012),
      new THREE.MeshBasicMaterial({ color: 0xf6d3a1 })
    );
    lightStrip.position.set(xPos + (xPos < 0 ? 0.034 : -0.034), 1.44, portalZ + 0.02);
    orbitGroup.add(lightStrip);
  });

  const topCrossbar = new THREE.Mesh(new THREE.BoxGeometry(3.14, 0.065, 0.065), bronzeMat);
  topCrossbar.position.set(0, 2.8, portalZ);
  orbitGroup.add(topCrossbar);

  // Signature HAR H-notch top tick
  const centerNotch = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.44, 0.056), bronzeMat);
  centerNotch.position.set(0, 2.57, portalZ);
  orbitGroup.add(centerNotch);

  // Floating subtle bronze architectural halo ring framing the silhouette
  const haloRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.18, 0.007, 12, 96),
    bronzeMat
  );
  haloRing.position.set(0, 1.38, -0.25);
  orbitGroup.add(haloRing);

  // 1. Central Hero Signature Overcoat on travertine pedestal
  const jacketAssembly = createCategoryGarment3D(
    'Jackets',
    '#3D2B22',
    '100% Virgin Melton Wool',
    textures
  );
  jacketAssembly.root.position.set(-0.18, 0, 0.14);
  jacketAssembly.root.rotation.y = 0.24;
  jacketAssembly.root.scale.setScalar(0.96);
  orbitGroup.add(jacketAssembly.root);

  // 2. Foreground Right Heritage Chelsea Boots on stepped plinth
  const bootsAssembly = createCategoryGarment3D(
    'Boots',
    '#6B4930',
    'Italian Suede',
    textures
  );
  bootsAssembly.root.position.set(0.84, 0, 0.56);
  bootsAssembly.root.rotation.y = -0.42;
  bootsAssembly.root.scale.setScalar(0.68);
  orbitGroup.add(bootsAssembly.root);

  // 3. Rear-Left Sage Poplin Shirt form
  const shirtAssembly = createCategoryGarment3D(
    'Shirts',
    '#6E7A61',
    '100% Organic Cotton Poplin',
    textures
  );
  shirtAssembly.root.position.set(-1.12, 0, -0.18);
  shirtAssembly.root.rotation.y = 0.45;
  shirtAssembly.root.scale.setScalar(0.74);
  orbitGroup.add(shirtAssembly.root);

  // 4. Rear-Right Pleated Wool Trousers form
  const pantsAssembly = createCategoryGarment3D(
    'Pants',
    '#C4A378',
    '100% Virgin Wool Twill',
    textures
  );
  pantsAssembly.root.position.set(1.06, 0, -0.16);
  pantsAssembly.root.rotation.y = -0.35;
  pantsAssembly.root.scale.setScalar(0.74);
  orbitGroup.add(pantsAssembly.root);

  // Subtle ambient warm atelier dust motes
  const particleCount = 110;
  const positions = new Float32Array(particleCount * 3);
  let seed = 409;
  const nextRand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < particleCount; i++) {
    positions[i * 3] = (nextRand() - 0.5) * 6.0;
    positions[i * 3 + 1] = 0.15 + nextRand() * 3.1;
    positions[i * 3 + 2] = (nextRand() - 0.5) * 4.2;
  }
  const ptGeo = new THREE.BufferGeometry();
  ptGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const ptMat = new THREE.PointsMaterial({
    size: 0.055,
    map: textures.particleSprite,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const particles = new THREE.Points(ptGeo, ptMat);
  orbitGroup.add(particles);

  return {
    root,
    orbitGroup,
    jacketAssembly,
    shirtAssembly,
    pantsAssembly,
    bootsAssembly,
    haloRing,
    particles,
  };
}
