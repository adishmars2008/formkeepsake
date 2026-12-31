import * as THREE from 'three';
import { ProductFinish, ProductType } from '../types/studio';
import {
  createLinenBumpTexture,
  createMatPaperTexture,
  createWoodGrainTexture,
} from './proceduralTextures';

export interface BuiltProductModel {
  group: THREE.Group;
  applyFinish: (finish: ProductFinish) => void;
  setPrintTexture: (texture: THREE.CanvasTexture) => void;
  dispose: () => void;
}

/**
 * Gallery Photoframe — 8×10 in composite 8-part assembly:
 * - 4 mitered solid wood/metal rails with outer depth
 * - Cotton acid-free bevel mat board
 * - Live CanvasTexture print plane
 * - Low-glare acrylic/glass pane
 * - Solid MDF back board + rear easel stand
 */
function buildPhotoframeModel(
  printTexture: THREE.CanvasTexture,
  maxAnisotropy: number,
): BuiltProductModel {
  const group = new THREE.Group();
  group.name = 'GalleryPhotoframe';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const ownTextures: THREE.Texture[] = [];

  const innerW = 1.62;
  const innerH = 2.025; // exact 4:5 (8×10) ratio
  const matMargin = 0.16;
  const railW = 0.115;
  const railD = 0.16;

  const openingW = innerW + matMargin * 2;
  const openingH = innerH + matMargin * 2;
  const outerW = openingW + railW * 2;
  const outerH = openingH + railW * 2;

  const frameMat = new THREE.MeshPhysicalMaterial({
    color: 0xc5a27b,
    roughness: 0.72,
    metalness: 0.02,
    clearcoat: 0.08,
    clearcoatRoughness: 0.55,
  });
  materials.push(frameMat);

  const woodTex = createWoodGrainTexture('#c5a27b', '#7b5b3c', maxAnisotropy);
  ownTextures.push(woodTex);
  frameMat.map = woodTex;

  // Frame rails (top, bottom, left, right)
  const topRailGeo = new THREE.BoxGeometry(outerW, railW, railD);
  const sideRailGeo = new THREE.BoxGeometry(railW, openingH, railD);
  geometries.push(topRailGeo, sideRailGeo);

  const topRail = new THREE.Mesh(topRailGeo, frameMat);
  topRail.position.set(0, openingH / 2 + railW / 2, 0);
  topRail.castShadow = true;
  topRail.receiveShadow = true;

  const bottomRail = new THREE.Mesh(topRailGeo, frameMat);
  bottomRail.position.set(0, -(openingH / 2 + railW / 2), 0);
  bottomRail.castShadow = true;
  bottomRail.receiveShadow = true;

  const leftRail = new THREE.Mesh(sideRailGeo, frameMat);
  leftRail.position.set(-(openingW / 2 + railW / 2), 0, 0);
  leftRail.castShadow = true;
  leftRail.receiveShadow = true;

  const rightRail = new THREE.Mesh(sideRailGeo, frameMat);
  rightRail.position.set(openingW / 2 + railW / 2, 0, 0);
  rightRail.castShadow = true;
  rightRail.receiveShadow = true;

  // Subtle inner metallic/shadow fillet lip
  const lipMat = new THREE.MeshStandardMaterial({
    color: 0x26262a,
    roughness: 0.45,
    metalness: 0.35,
  });
  materials.push(lipMat);
  const lipHGeo = new THREE.BoxGeometry(openingW, 0.015, 0.02);
  const lipVGeo = new THREE.BoxGeometry(0.015, openingH, 0.02);
  geometries.push(lipHGeo, lipVGeo);
  const lipTop = new THREE.Mesh(lipHGeo, lipMat);
  lipTop.position.set(0, openingH / 2 - 0.007, 0.055);
  const lipBottom = new THREE.Mesh(lipHGeo, lipMat);
  lipBottom.position.set(0, -openingH / 2 + 0.007, 0.055);
  const lipLeft = new THREE.Mesh(lipVGeo, lipMat);
  lipLeft.position.set(-openingW / 2 + 0.007, 0, 0.055);
  const lipRight = new THREE.Mesh(lipVGeo, lipMat);
  lipRight.position.set(openingW / 2 - 0.007, 0, 0.055);

  // Acid-free cotton mat board (4 strips around the print opening)
  const matTex = createMatPaperTexture('#f5f3ee');
  ownTextures.push(matTex);
  const matBoardMat = new THREE.MeshStandardMaterial({
    map: matTex,
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.0,
  });
  materials.push(matBoardMat);

  const matThickness = 0.024;
  const matTopGeo = new THREE.BoxGeometry(openingW, matMargin, matThickness);
  const matSideGeo = new THREE.BoxGeometry(matMargin, innerH, matThickness);
  geometries.push(matTopGeo, matSideGeo);

  const matTop = new THREE.Mesh(matTopGeo, matBoardMat);
  matTop.position.set(0, innerH / 2 + matMargin / 2, 0.015);
  const matBottom = new THREE.Mesh(matTopGeo, matBoardMat);
  matBottom.position.set(0, -(innerH / 2 + matMargin / 2), 0.015);
  const matLeft = new THREE.Mesh(matSideGeo, matBoardMat);
  matLeft.position.set(-(innerW / 2 + matMargin / 2), 0, 0.015);
  const matRight = new THREE.Mesh(matSideGeo, matBoardMat);
  matRight.position.set(innerW / 2 + matMargin / 2, 0, 0.015);

  // Custom Print Plane
  const printGeo = new THREE.PlaneGeometry(innerW + 0.015, innerH + 0.015);
  geometries.push(printGeo);
  const printMat = new THREE.MeshStandardMaterial({
    map: printTexture,
    roughness: 0.78,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  materials.push(printMat);
  const printMesh = new THREE.Mesh(printGeo, printMat);
  printMesh.position.set(0, 0, 0.002);
  printMesh.receiveShadow = true;

  // Low-glare acrylic pane
  const glassGeo = new THREE.PlaneGeometry(openingW - 0.006, openingH - 0.006);
  geometries.push(glassGeo);
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.08,
    metalness: 0.0,
    transparent: true,
    opacity: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    depthWrite: false,
  });
  materials.push(glassMat);
  const glassMesh = new THREE.Mesh(glassGeo, glassMat);
  glassMesh.position.set(0, 0, 0.056);
  glassMesh.renderOrder = 3;

  // Solid rear backing board
  const backGeo = new THREE.BoxGeometry(openingW + 0.01, openingH + 0.01, 0.036);
  geometries.push(backGeo);
  const backMat = new THREE.MeshStandardMaterial({
    color: 0x2f2d2a,
    roughness: 0.88,
    metalness: 0.02,
  });
  materials.push(backMat);
  const backBoard = new THREE.Mesh(backGeo, backMat);
  backBoard.position.set(0, 0, -0.055);
  backBoard.castShadow = true;

  // Rear easel stand leg (so 360 inspection looks finished from behind!)
  const easelGeo = new THREE.BoxGeometry(0.42, 1.38, 0.035);
  geometries.push(easelGeo);
  const easelMat = new THREE.MeshStandardMaterial({
    color: 0x242321,
    roughness: 0.85,
    metalness: 0.04,
  });
  materials.push(easelMat);
  const easelLeg = new THREE.Mesh(easelGeo, easelMat);
  easelLeg.position.set(0, -0.46, -0.34);
  easelLeg.rotation.x = 0.42;
  easelLeg.castShadow = true;

  // Assemble tilt pivot so frame sits naturally at gallery lean
  const frameTilt = new THREE.Group();
  frameTilt.add(
    topRail,
    bottomRail,
    leftRail,
    rightRail,
    lipTop,
    lipBottom,
    lipLeft,
    lipRight,
    matTop,
    matBottom,
    matLeft,
    matRight,
    printMesh,
    glassMesh,
    backBoard,
    easelLeg,
  );
  // Slight gallery easel tilt backwards
  frameTilt.rotation.x = -0.09;
  frameTilt.position.y = outerH / 2;

  // Compute exact bottom-center grounding offset
  group.add(frameTilt);
  group.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(group);
  frameTilt.position.y -= box.min.y;

  const applyFinish = (finish: ProductFinish) => {
    frameMat.roughness = finish.roughness;
    frameMat.metalness = finish.metalness;
    if (finish.id === 'brass') {
      frameMat.map = null;
      frameMat.color.set(finish.swatch);
      frameMat.clearcoat = 0.25;
    } else if (finish.id === 'obsidian') {
      frameMat.map = null;
      frameMat.color.set(finish.swatch);
      frameMat.clearcoat = 0.12;
    } else {
      const grainHex = finish.id === 'walnut' ? '#2c1f17' : '#856546';
      const newTex = createWoodGrainTexture(finish.swatch, grainHex, maxAnisotropy);
      ownTextures.push(newTex);
      frameMat.map = newTex;
      frameMat.color.set('#ffffff');
    }
    frameMat.needsUpdate = true;

    if (finish.secondaryColor) {
      matBoardMat.color.set(finish.secondaryColor);
      matBoardMat.needsUpdate = true;
    }
  };

  const setPrintTexture = (texture: THREE.CanvasTexture) => {
    printMat.map = texture;
    printMat.needsUpdate = true;
  };

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    ownTextures.forEach((t) => t.dispose());
  };

  return { group, applyFinish, setPrintTexture, dispose };
}

/**
 * Ceramic Wrap Mug — 11oz stoneware composite assembly:
 * - LatheGeometry solid ceramic body (outer base, wall, rounded lip, inner cavity)
 * - TubeGeometry ergonomic C-handle
 * - Live panoramic sublimation wrap sleeve (aligned facing camera opposite handle)
 */
function buildMugModel(
  printTexture: THREE.CanvasTexture,
  _maxAnisotropy: number,
): BuiltProductModel {
  const group = new THREE.Group();
  group.name = 'CeramicWrapMug';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const radius = 0.66;
  const height = 1.56;
  const innerR = 0.59;

  // Lathe profile for authentic thick-walled stoneware mug
  const profile: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.02),
    new THREE.Vector2(0.56, 0.02),
    new THREE.Vector2(0.59, 0.0), // subtle foot ring
    new THREE.Vector2(0.625, 0.0),
    new THREE.Vector2(0.645, 0.05),
    new THREE.Vector2(radius, 0.14),
    new THREE.Vector2(radius, height - 0.07),
    new THREE.Vector2(radius - 0.012, height - 0.02),
    new THREE.Vector2((radius + innerR) / 2, height), // smooth rounded drinking lip
    new THREE.Vector2(innerR + 0.012, height - 0.02),
    new THREE.Vector2(innerR, height - 0.07),
    new THREE.Vector2(innerR, 0.16),
    new THREE.Vector2(innerR - 0.05, 0.11),
    new THREE.Vector2(0.0, 0.1),
  ];

  const bodyGeo = new THREE.LatheGeometry(profile, 64);
  geometries.push(bodyGeo);

  const ceramicMat = new THREE.MeshPhysicalMaterial({
    color: 0xf2f0ea,
    roughness: 0.18,
    metalness: 0.02,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
  });
  materials.push(ceramicMat);

  const bodyMesh = new THREE.Mesh(bodyGeo, ceramicMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  group.add(bodyMesh);

  // Colored rim / handle glaze material (changes with finish selector)
  const accentMat = new THREE.MeshPhysicalMaterial({
    color: 0xf2f0ea,
    roughness: 0.18,
    metalness: 0.02,
    clearcoat: 0.9,
    clearcoatRoughness: 0.1,
  });
  materials.push(accentMat);

  // Subtle rim glaze torus at lip
  const rimGeo = new THREE.TorusGeometry((radius + innerR) / 2, 0.036, 18, 64);
  geometries.push(rimGeo);
  const rimMesh = new THREE.Mesh(rimGeo, accentMat);
  rimMesh.rotation.x = Math.PI / 2;
  rimMesh.position.y = height - 0.028;
  group.add(rimMesh);

  // Ergonomic C-Handle on +X side
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(radius - 0.03, height * 0.78, 0),
    new THREE.Vector3(radius + 0.36, height * 0.8, 0),
    new THREE.Vector3(radius + 0.45, height * 0.56, 0),
    new THREE.Vector3(radius + 0.34, height * 0.27, 0),
    new THREE.Vector3(radius - 0.03, height * 0.22, 0),
  ]);
  const handleGeo = new THREE.TubeGeometry(handleCurve, 32, 0.075, 18, false);
  geometries.push(handleGeo);
  const handleMesh = new THREE.Mesh(handleGeo, accentMat);
  handleMesh.castShadow = true;
  handleMesh.receiveShadow = true;
  group.add(handleMesh);

  // Sublimation wrap print sleeve (open cylinder spanning ~280 degrees opposite the handle)
  const wrapHeight = height * 0.78;
  const thetaLength = Math.PI * 1.56; // leaves clean gap around handle
  const wrapGeo = new THREE.CylinderGeometry(
    radius + 0.004,
    radius + 0.004,
    wrapHeight,
    72,
    1,
    true,
    Math.PI * 0.5 + (Math.PI * 2 - thetaLength) / 2,
    thetaLength,
  );
  geometries.push(wrapGeo);

  const printMat = new THREE.MeshPhysicalMaterial({
    map: printTexture,
    roughness: 0.2,
    metalness: 0.0,
    clearcoat: 0.75,
    clearcoatRoughness: 0.14,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  materials.push(printMat);

  const wrapMesh = new THREE.Mesh(wrapGeo, printMat);
  wrapMesh.position.y = height * 0.5;
  wrapMesh.receiveShadow = true;
  group.add(wrapMesh);

  // Subtle shift so visual center including handle sits cleanly centered
  bodyMesh.position.x = -0.14;
  rimMesh.position.x = -0.14;
  handleMesh.position.x = -0.14;
  wrapMesh.position.x = -0.14;

  // Rotate so front of the printed design faces the camera (+Z) with handle on the right
  group.rotation.y = -0.25;

  const applyFinish = (finish: ProductFinish) => {
    accentMat.color.set(finish.secondaryColor ?? finish.swatch);
    accentMat.roughness = finish.roughness;
    accentMat.needsUpdate = true;

    // Slight warm tint on porcelain body for slate/ink options
    ceramicMat.color.set(finish.id === 'slate' || finish.id === 'ink' ? '#ECEAE4' : '#F4F2EC');
    ceramicMat.needsUpdate = true;
  };

  const setPrintTexture = (texture: THREE.CanvasTexture) => {
    printMat.map = texture;
    printMat.needsUpdate = true;
  };

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
  };

  return { group, applyFinish, setPrintTexture, dispose };
}

/**
 * Linen Throw Pillow — 18×18 in sculpted puffy cushion assembly:
 * - High-segment custom-deformed cushion BufferGeometry (soft loft, subtle corner pinch, crisp seam edge)
 * - Perimeter welt piping cord (TubeGeometry)
 * - Woven linen bump texture & physical sheen on both front and back
 */
function buildPillowModel(
  printTexture: THREE.CanvasTexture,
  maxAnisotropy: number,
): BuiltProductModel {
  const group = new THREE.Group();
  group.name = 'LinenThrowPillow';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const ownTextures: THREE.Texture[] = [];

  const size = 2.05;
  const maxDepth = 0.62;
  const segs = 40;

  const linenBump = createLinenBumpTexture(maxAnisotropy);
  ownTextures.push(linenBump);

  // Build front and back puffy shells so front gets crisp exact 0..1 UVs
  function createPillowShell(isFront: boolean): THREE.BufferGeometry {
    const geo = new THREE.PlaneGeometry(size, size, segs, segs);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const nx = x / (size / 2); // -1..1
      const ny = y / (size / 2); // -1..1

      // Smooth cosine pillow profile that tapers cleanly to 0 at edges
      const domeX = Math.cos(Math.min(1, Math.abs(nx)) * Math.PI * 0.5);
      const domeY = Math.cos(Math.min(1, Math.abs(ny)) * Math.PI * 0.5);
      const profile = Math.pow(Math.max(0, domeX * domeY), 0.58);

      // Gentle plush puff along edges + slight organic corner pinch
      const edgeDist = Math.max(Math.abs(nx), Math.abs(ny));
      const pinch = 1.0 - 0.045 * Math.pow(Math.abs(nx * ny), 1.6);
      const wave = Math.sin(nx * 5.2) * Math.cos(ny * 4.7) * 0.014 * (1 - edgeDist);

      const z = (profile * (maxDepth / 2) + wave) * (isFront ? 1 : -1);
      pos.setXYZ(i, x * pinch, y * pinch, z);
    }
    if (!isFront) {
      geo.rotateY(Math.PI);
    }
    geo.computeVertexNormals();
    return geo;
  }

  const frontGeo = createPillowShell(true);
  const backGeo = createPillowShell(false);
  geometries.push(frontGeo, backGeo);

  const frontMat = new THREE.MeshPhysicalMaterial({
    map: printTexture,
    bumpMap: linenBump,
    bumpScale: 0.018,
    roughness: 0.92,
    metalness: 0.0,
    sheen: 0.35,
    sheenRoughness: 0.85,
    sheenColor: new THREE.Color(0xffffff),
  });
  const backMat = new THREE.MeshPhysicalMaterial({
    color: 0xe4ded3,
    bumpMap: linenBump,
    bumpScale: 0.022,
    roughness: 0.94,
    metalness: 0.0,
    sheen: 0.3,
    sheenRoughness: 0.85,
    sheenColor: new THREE.Color(0xffffff),
  });
  materials.push(frontMat, backMat);

  const frontMesh = new THREE.Mesh(frontGeo, frontMat);
  frontMesh.castShadow = true;
  frontMesh.receiveShadow = true;

  const backMesh = new THREE.Mesh(backGeo, backMat);
  backMesh.castShadow = true;
  backMesh.receiveShadow = true;

  // Perimeter welt piping cord
  const half = (size / 2) * 0.955;
  const corner = size / 2;
  const pipingPts = [
    new THREE.Vector3(-half, -half, 0),
    new THREE.Vector3(0, -corner * 0.995, 0),
    new THREE.Vector3(half, -half, 0),
    new THREE.Vector3(corner * 0.995, 0, 0),
    new THREE.Vector3(half, half, 0),
    new THREE.Vector3(0, corner * 0.995, 0),
    new THREE.Vector3(-half, half, 0),
    new THREE.Vector3(-corner * 0.995, 0, 0),
  ];
  const pipingCurve = new THREE.CatmullRomCurve3(pipingPts, true, 'catmullrom', 0.25);
  const pipingGeo = new THREE.TubeGeometry(pipingCurve, 96, 0.028, 12, true);
  geometries.push(pipingGeo);

  const pipingMat = new THREE.MeshStandardMaterial({
    color: 0xc9c1b3,
    bumpMap: linenBump,
    bumpScale: 0.015,
    roughness: 0.9,
    metalness: 0.0,
  });
  materials.push(pipingMat);

  const pipingMesh = new THREE.Mesh(pipingGeo, pipingMat);
  pipingMesh.castShadow = true;

  // Subtle plush lean backwards like a styled sofa cushion
  const cushion = new THREE.Group();
  cushion.add(frontMesh, backMesh, pipingMesh);
  cushion.rotation.x = -0.14;
  group.add(cushion);

  group.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(group);
  cushion.position.y -= box.min.y;

  const applyFinish = (finish: ProductFinish) => {
    pipingMat.color.set(finish.swatch);
    pipingMat.needsUpdate = true;
    if (finish.secondaryColor) {
      backMat.color.set(finish.secondaryColor);
      backMat.needsUpdate = true;
    }
  };

  const setPrintTexture = (texture: THREE.CanvasTexture) => {
    frontMat.map = texture;
    frontMat.needsUpdate = true;
  };

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    ownTextures.forEach((t) => t.dispose());
  };

  return { group, applyFinish, setPrintTexture, dispose };
}

export function createProductModel(
  productType: ProductType,
  printTexture: THREE.CanvasTexture,
  maxAnisotropy: number,
): BuiltProductModel {
  switch (productType) {
    case 'frame':
      return buildPhotoframeModel(printTexture, maxAnisotropy);
    case 'mug':
      return buildMugModel(printTexture, maxAnisotropy);
    case 'pillow':
      return buildPillowModel(printTexture, maxAnisotropy);
  }
}
