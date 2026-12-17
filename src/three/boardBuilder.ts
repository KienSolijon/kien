import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  BOARD_SPAN,
  LADDERS,
  SNAKES,
  tileToWorld3D,
} from '../game/boardData';
import type { BoardLink, GameMode, MapTheme } from '../game/types';
import { MAP_THEME_PRESETS } from './mapThemes';
import {
  createBoardAtlasTexture,
  createOceanTexture,
  createSkyDomeTexture,
  createSnakeScaleTexture,
  createWoodTexture,
} from './proceduralTextures';

export interface AnimatedSnake {
  fromTile: number;
  toTile: number;
  curve: THREE.CatmullRomCurve3;
  group: THREE.Group;
  head: THREE.Group;
  jaw: THREE.Group;
  tongue: THREE.Group;
  eyeMat: THREE.MeshStandardMaterial;
  bodyMat: THREE.MeshStandardMaterial;
  baseHeadPos: THREE.Vector3;
  baseHeadQuat: THREE.Quaternion;
  phase: number;
  strikeProgress: number; // -1 idle, 0..1 active lunge/eat
  swallowT: number; // -1 idle, 0..1 bulge traveling head->tail
}

export interface LadderPath {
  fromTile: number;
  toTile: number;
  start: THREE.Vector3;
  end: THREE.Vector3;
  rungCount: number;
}

const _lerpColor = new THREE.Color();
const _rockColor = new THREE.Color();

interface CrossfadeUniforms {
  uPrevMap: { value: THREE.Texture };
  uThemeMix: { value: number };
}

function attachTextureCrossfade(
  mat: THREE.MeshBasicMaterial | THREE.MeshStandardMaterial,
  initialTex: THREE.Texture,
  cacheKey: string
): CrossfadeUniforms {
  const uniforms: CrossfadeUniforms = {
    uPrevMap: { value: initialTex },
    uThemeMix: { value: 1.0 },
  };
  mat.userData.crossfade = uniforms;
  mat.customProgramCacheKey = () => cacheKey;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uPrevMap = uniforms.uPrevMap;
    shader.uniforms.uThemeMix = uniforms.uThemeMix;
    shader.fragmentShader =
      'uniform sampler2D uPrevMap;\nuniform float uThemeMix;\n' +
      shader.fragmentShader.replace(
        'vec4 sampledDiffuseColor = texture2D( map, vMapUv );',
        'vec4 sampledDiffuseColor = uThemeMix >= 0.999 ? texture2D( map, vMapUv ) : mix( texture2D( uPrevMap, vMapUv ), texture2D( map, vMapUv ), uThemeMix );'
      );
  };
  return uniforms;
}

function buildRimTrim(mapTheme: MapTheme): { group: THREE.Group; dispose: () => void } {
  const group = new THREE.Group();
  const localDisposables: Array<{ dispose: () => void }> = [];
  const rimEdge = BOARD_SPAN / 2 + 0.34;

  if (mapTheme === 'snow') {
    const snowDriftGeo = new THREE.SphereGeometry(0.32, 10, 7);
    const snowDriftMat = new THREE.MeshStandardMaterial({
      color: '#F8FAFC',
      roughness: 0.38,
      metalness: 0.03,
    });
    const driftSpecs: Array<[number, number, number, number, number]> = [];
    for (let i = -4; i <= 4; i++) {
      const offset = i * 1.95;
      const w = i % 2 === 0 ? 2.55 : 2.15;
      const d = i % 2 === 0 ? 0.85 : 0.72;
      driftSpecs.push([offset, 0.02, -rimEdge, w, d]);
      driftSpecs.push([offset, 0.02, rimEdge, w, d]);
      driftSpecs.push([-rimEdge, 0.02, offset, d, w]);
      driftSpecs.push([rimEdge, 0.02, offset, d, w]);
    }
    const driftInst = new THREE.InstancedMesh(snowDriftGeo, snowDriftMat, driftSpecs.length);
    const dDummy = new THREE.Object3D();
    driftSpecs.forEach(([x, y, z, sx, sz], idx) => {
      dDummy.position.set(x, y, z);
      dDummy.scale.set(sx, 0.38, sz);
      dDummy.rotation.set(0, 0, 0);
      dDummy.updateMatrix();
      driftInst.setMatrixAt(idx, dDummy.matrix);
    });
    driftInst.instanceMatrix.needsUpdate = true;
    driftInst.computeBoundingSphere();
    group.add(driftInst);
    localDisposables.push(snowDriftGeo, snowDriftMat);
  } else if (mapTheme === 'spring' || mapTheme === 'fall') {
    const accentGeo =
      mapTheme === 'spring' ? new THREE.DodecahedronGeometry(0.11, 0) : new THREE.BoxGeometry(0.26, 0.035, 0.14);
    const accentMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      roughness: 0.58,
      metalness: 0.04,
    });
    const palette =
      mapTheme === 'spring'
        ? [0xf472b6, 0xfbcfe8, 0xf9a8d4, 0xfdf2f8]
        : [0xea580c, 0xd97706, 0xdc2626, 0xb45309];
    const spots: Array<[number, number, number]> = [];
    for (let i = -3; i <= 3; i++) {
      const o = i * 2.25 + (i % 2 === 0 ? 0.35 : -0.2);
      spots.push(
        [o, 0.01, -rimEdge + (i % 2) * 0.08],
        [o - 0.25, 0.01, rimEdge - (i % 2) * 0.08],
        [-rimEdge + (i % 2) * 0.08, 0.01, o],
        [rimEdge - (i % 2) * 0.08, 0.01, o + 0.25]
      );
    }
    const accentInst = new THREE.InstancedMesh(accentGeo, accentMat, spots.length);
    const aDummy = new THREE.Object3D();
    const aCol = new THREE.Color();
    spots.forEach(([x, y, z], idx) => {
      aDummy.position.set(x, y, z);
      aDummy.rotation.set(0, idx * 1.15, 0);
      const sc = 0.8 + (idx % 3) * 0.22;
      aDummy.scale.set(sc, mapTheme === 'spring' ? 0.38 : 1, sc);
      aDummy.updateMatrix();
      accentInst.setMatrixAt(idx, aDummy.matrix);
      accentInst.setColorAt(idx, aCol.setHex(palette[idx % palette.length]));
    });
    accentInst.instanceMatrix.needsUpdate = true;
    if (accentInst.instanceColor) accentInst.instanceColor.needsUpdate = true;
    accentInst.computeBoundingSphere();
    group.add(accentInst);
    localDisposables.push(accentGeo, accentMat);
  } else if (mapTheme === 'rain' || mapTheme === 'storm') {
    const puddleGeo = new THREE.CylinderGeometry(0.26, 0.28, 0.02, 12);
    const puddleMat = new THREE.MeshStandardMaterial({
      color: mapTheme === 'storm' ? '#0C4A6E' : '#0284C7',
      emissive: mapTheme === 'storm' ? '#0284C7' : '#0369A1',
      emissiveIntensity: mapTheme === 'storm' ? 0.28 : 0.14,
      roughness: 0.08,
      metalness: 0.45,
      transparent: true,
      opacity: 0.56,
    });
    const spots: Array<[number, number, number, number, number]> = [];
    for (let i = -2; i <= 2; i++) {
      const o = i * 3.1 + (i % 2) * 0.45;
      spots.push([o, 0.0, -rimEdge, 2.2, 0.68]);
      spots.push([o - 0.35, 0.0, rimEdge, 2.0, 0.65]);
      spots.push([-rimEdge, 0.0, o, 0.68, 2.2]);
      spots.push([rimEdge, 0.0, o + 0.35, 0.65, 2.0]);
    }
    const puddleInst = new THREE.InstancedMesh(puddleGeo, puddleMat, spots.length);
    const bDummy = new THREE.Object3D();
    spots.forEach(([x, y, z, sx, sz], idx) => {
      bDummy.position.set(x, y, z);
      bDummy.rotation.set(0, 0, 0);
      bDummy.scale.set(sx, 1, sz);
      bDummy.updateMatrix();
      puddleInst.setMatrixAt(idx, bDummy.matrix);
    });
    puddleInst.instanceMatrix.needsUpdate = true;
    puddleInst.computeBoundingSphere();
    group.add(puddleInst);
    localDisposables.push(puddleGeo, puddleMat);
  } else {
    const shellGeo = new THREE.CylinderGeometry(0.12, 0.16, 0.045, 6);
    const shellMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      roughness: 0.48,
      metalness: 0.06,
    });
    const shellPalette = [0xfef3c7, 0xfde68a, 0xfecdd3, 0xbae6fd];
    const spots: Array<[number, number, number]> = [];
    for (let i = -2; i <= 2; i++) {
      const o = i * 3.2 + (i % 2) * 0.4;
      spots.push([o, 0.01, -rimEdge], [o - 0.3, 0.01, rimEdge], [-rimEdge, 0.01, o], [rimEdge, 0.01, o + 0.3]);
    }
    const shellInst = new THREE.InstancedMesh(shellGeo, shellMat, spots.length);
    const sDummy = new THREE.Object3D();
    const sCol = new THREE.Color();
    spots.forEach(([x, y, z], idx) => {
      sDummy.position.set(x, y, z);
      sDummy.rotation.set(0, idx * 0.7, 0);
      sDummy.updateMatrix();
      shellInst.setMatrixAt(idx, sDummy.matrix);
      shellInst.setColorAt(idx, sCol.setHex(shellPalette[idx % shellPalette.length]));
    });
    shellInst.instanceMatrix.needsUpdate = true;
    if (shellInst.instanceColor) shellInst.instanceColor.needsUpdate = true;
    shellInst.computeBoundingSphere();
    group.add(shellInst);
    localDisposables.push(shellGeo, shellMat);
  }

  return {
    group,
    dispose: () => {
      for (const d of localDisposables) d.dispose();
    },
  };
}

export interface BoardVisuals {
  root: THREE.Group;
  wildHaloInst: THREE.InstancedMesh | null;
  wildHaloPositions: Array<{ x: number; z: number; tile: number }>;
  trapMarkers: THREE.Mesh[];
  animatedSnakes: AnimatedSnake[];
  snakeByFromTile: Map<number, AnimatedSnake>;
  ladderByFromTile: Map<number, LadderPath>;
  palms: THREE.Group[];
  cloudInst: THREE.InstancedMesh;
  cloudBases: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number; speed: number }>;
  foamRing: THREE.Mesh;
  oceanTex: THREE.CanvasTexture;
  transitionToTheme: (theme: MapTheme) => void;
  updateThemeTransition: (dt: number) => void;
  dispose: () => void;
}

export function buildBoardEnvironment(
  mode: GameMode,
  wildTiles: number[],
  maxAnisotropy: number,
  shadowsEnabled: boolean,
  options?: {
    mapTheme?: MapTheme;
    ladders?: BoardLink[];
    snakes?: BoardLink[];
  }
): BoardVisuals {
  let activeTheme: MapTheme = options?.mapTheme ?? 'summer';
  const themeCfg = MAP_THEME_PRESETS[activeTheme];
  const activeLadders = options?.ladders && options.ladders.length > 0 ? options.ladders : LADDERS;
  const activeSnakes = options?.snakes && options.snakes.length > 0 ? options.snakes : SNAKES;

  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const dynamicTextures = new Set<THREE.Texture>();

  const wood = createWoodTexture(maxAnisotropy, activeTheme);
  dynamicTextures.add(wood.map);
  dynamicTextures.add(wood.bumpMap);

  // 1. Gradient Sky Dome, Shimmering Ocean, Shoreline Surf & Seasonal Island
  const skyTex = createSkyDomeTexture(activeTheme);
  dynamicTextures.add(skyTex);
  const skyGeo = new THREE.SphereGeometry(96, 20, 12);
  const skyMat = new THREE.MeshBasicMaterial({
    map: skyTex,
    side: THREE.BackSide,
    fog: false,
    depthWrite: false,
  });
  const skyUniforms = attachTextureCrossfade(skyMat, skyTex, 'sky-theme-fade-v1');
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  root.add(skyDome);
  disposables.push(skyGeo, skyMat);

  let currentOceanTex = createOceanTexture(maxAnisotropy, activeTheme);
  dynamicTextures.add(currentOceanTex);
  const waterGeo = new THREE.CylinderGeometry(95, 95, 0.5, 32);
  const waterMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: currentOceanTex,
    roughness: activeTheme === 'snow' ? 0.25 : 0.16,
    metalness: 0.22,
  });
  const waterUniforms = attachTextureCrossfade(waterMat, currentOceanTex, 'water-theme-fade-v1');
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.position.y = -2.25;
  water.receiveShadow = shadowsEnabled;
  root.add(water);
  disposables.push(waterGeo, waterMat);

  // Shoreline surf foam ring
  const foamGeo = new THREE.RingGeometry(23.1, 24.7, 36);
  const foamMat = new THREE.MeshBasicMaterial({
    color: themeCfg.foamColor,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
  });
  const foamRing = new THREE.Mesh(foamGeo, foamMat);
  foamRing.rotation.x = -Math.PI / 2;
  foamRing.position.y = -1.96;
  root.add(foamRing);
  disposables.push(foamGeo, foamMat);

  const islandGeo = new THREE.CylinderGeometry(23.5, 27.5, 1.85, 32);
  const islandMat = new THREE.MeshStandardMaterial({
    color: themeCfg.islandColor,
    roughness: activeTheme === 'rain' || activeTheme === 'storm' ? 0.45 : 0.88,
    metalness: 0.02,
  });
  const island = new THREE.Mesh(islandGeo, islandMat);
  island.position.y = -1.3;
  island.receiveShadow = shadowsEnabled;
  root.add(island);
  disposables.push(islandGeo, islandMat);

  // Coastal ring framing the stone terrace
  const grassGeo = new THREE.CylinderGeometry(16.8, 18.2, 0.32, 28);
  const grassMat = new THREE.MeshStandardMaterial({
    color: themeCfg.grassColor,
    roughness: activeTheme === 'snow' ? 0.5 : 0.85,
    metalness: 0.02,
  });
  const grassRing = new THREE.Mesh(grassGeo, grassMat);
  grassRing.position.y = -0.46;
  grassRing.receiveShadow = shadowsEnabled;
  root.add(grassRing);
  disposables.push(grassGeo, grassMat);

  const terraceGeo = new THREE.CylinderGeometry(14.5, 15.2, 0.3, 28);
  const terraceMat = new THREE.MeshStandardMaterial({
    color: themeCfg.terraceColor,
    roughness: themeCfg.terraceRoughness,
    metalness: 0.06,
  });
  const terrace = new THREE.Mesh(terraceGeo, terraceMat);
  terrace.position.y = -0.35;
  terrace.receiveShadow = shadowsEnabled;
  root.add(terrace);
  disposables.push(terraceGeo, terraceMat);

  // 2. Seasonal Board Frame + Themed Corner Caps + Outer Frame Weather Trim
  const frameGeo = new THREE.BoxGeometry(BOARD_SPAN + 1.2, 0.42, BOARD_SPAN + 1.2);
  const frameMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: wood.map,
    bumpMap: wood.bumpMap,
    bumpScale: 0.02,
    roughness: activeTheme === 'rain' || activeTheme === 'storm' ? 0.2 : activeTheme === 'snow' ? 0.44 : 0.55,
    metalness: 0.08,
  });
  const frameUniforms = attachTextureCrossfade(frameMat, wood.map, 'frame-theme-fade-v1');
  const frame = new THREE.Mesh(frameGeo, frameMat);
  frame.position.y = -0.22;
  frame.receiveShadow = shadowsEnabled;
  frame.castShadow = shadowsEnabled;
  root.add(frame);
  disposables.push(frameGeo, frameMat);

  const studGeo = new THREE.CylinderGeometry(0.28, 0.34, 0.48, 10);
  const studMat = new THREE.MeshStandardMaterial({
    color: themeCfg.studColor,
    emissive: themeCfg.studEmissive,
    emissiveIntensity: activeTheme === 'storm' ? 0.85 : activeTheme === 'snow' ? 0.25 : 0.12,
    roughness: 0.22,
    metalness: activeTheme === 'snow' ? 0.35 : 0.82,
  });
  const halfFrame = BOARD_SPAN / 2 + 0.45;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const stud = new THREE.Mesh(studGeo, studMat);
      stud.position.set(sx * halfFrame, -0.18, sz * halfFrame);
      root.add(stud);
    }
  }
  disposables.push(studGeo, studMat);

  // Seasonal 3D rim trim seated purely along the outer frame (outside the 10x10 tile grid)
  let currentRim = buildRimTrim(activeTheme);
  let outgoingRim: { group: THREE.Group; dispose: () => void } | null = null;
  root.add(currentRim.group);

  // 3. Unified 10x10 Board Surface Atlas (1 draw call instead of 100!)
  const atlasTex = createBoardAtlasTexture({
    mode,
    mapTheme: activeTheme,
    wildTiles,
    tilePalette: themeCfg.tilePalette,
    maxAnisotropy,
  });
  dynamicTextures.add(atlasTex);
  const boardTopMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: atlasTex,
    roughness: activeTheme === 'rain' || activeTheme === 'storm' ? 0.32 : activeTheme === 'snow' ? 0.45 : 0.58,
    metalness: activeTheme === 'rain' || activeTheme === 'storm' ? 0.1 : 0.04,
  });
  const boardTopUniforms = attachTextureCrossfade(boardTopMat, atlasTex, 'board-theme-fade-v1');
  const boardSideMat = new THREE.MeshStandardMaterial({
    color: themeCfg.boardSideColor,
    roughness: 0.65,
    metalness: 0.05,
  });
  const boardGeo = new THREE.BoxGeometry(BOARD_SPAN, 0.12, BOARD_SPAN);
  // BoxGeometry face order: +X, -X, +Y (top), -Y, +Z, -Z
  const boardMesh = new THREE.Mesh(boardGeo, [
    boardSideMat,
    boardSideMat,
    boardTopMat,
    boardSideMat,
    boardSideMat,
    boardSideMat,
  ]);
  boardMesh.position.y = -0.02;
  boardMesh.receiveShadow = shadowsEnabled;
  root.add(boardMesh);
  disposables.push(boardTopMat, boardSideMat, boardGeo);

  // Wild Tile Halos (single InstancedMesh)
  const activeWildTiles = mode === 'classic' ? [] : wildTiles;
  const wildHaloPositions: Array<{ x: number; z: number; tile: number }> = [];
  let wildHaloInst: THREE.InstancedMesh | null = null;
  let wildHaloMat: THREE.MeshBasicMaterial | null = null;
  if (activeWildTiles.length > 0) {
    const haloGeo = new THREE.RingGeometry(0.56, 0.72, 20);
    wildHaloMat = new THREE.MeshBasicMaterial({
      color: activeTheme === 'snow' ? '#60A5FA' : activeTheme === 'fall' ? '#F59E0B' : '#A855F7',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    wildHaloInst = new THREE.InstancedMesh(haloGeo, wildHaloMat, activeWildTiles.length);
    const hDummy = new THREE.Object3D();
    activeWildTiles.forEach((tile, idx) => {
      const { x, z } = tileToWorld3D(tile);
      wildHaloPositions.push({ x, z, tile });
      hDummy.position.set(x, 0.055, z);
      hDummy.rotation.set(-Math.PI / 2, 0, tile * 0.4);
      hDummy.updateMatrix();
      wildHaloInst!.setMatrixAt(idx, hDummy.matrix);
    });
    wildHaloInst.instanceMatrix.needsUpdate = true;
    wildHaloInst.computeBoundingSphere();
    root.add(wildHaloInst);
    disposables.push(haloGeo, wildHaloMat);
  }

  // Tile 100 Golden Crown Podium Arch
  const finishPos = tileToWorld3D(100);
  const crownGroup = new THREE.Group();
  crownGroup.position.set(finishPos.x, 0.04, finishPos.z);
  const archMat = new THREE.MeshStandardMaterial({
    color: '#F59E0B',
    roughness: 0.2,
    metalness: 0.85,
  });
  const pillarGeo = new THREE.CylinderGeometry(0.06, 0.08, 1.2, 10);
  const leftPillar = new THREE.Mesh(pillarGeo, archMat);
  leftPillar.position.set(-0.68, 0.6, 0);
  const rightPillar = new THREE.Mesh(pillarGeo, archMat);
  rightPillar.position.set(0.68, 0.6, 0);
  const archTop = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.07, 8, 20, Math.PI), archMat);
  archTop.position.set(0, 1.2, 0);
  crownGroup.add(leftPillar, rightPillar, archTop);
  root.add(crownGroup);
  disposables.push(archMat, pillarGeo, archTop.geometry);

  // Small pooled Trap Tile Markers (8 meshes instead of 100)
  const trapMarkers: THREE.Mesh[] = [];
  const trapGeo = new THREE.RingGeometry(0.45, 0.66, 6);
  const trapMat = new THREE.MeshBasicMaterial({
    color: '#EF4444',
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  disposables.push(trapGeo, trapMat);
  for (let i = 0; i < 8; i++) {
    const trapMesh = new THREE.Mesh(trapGeo, trapMat);
    trapMesh.rotation.x = -Math.PI / 2;
    trapMesh.visible = false;
    root.add(trapMesh);
    trapMarkers.push(trapMesh);
  }

  // 4. Sculpted Expedition Ladders (themed per map for sharp contrast!)
  const ladderRailMat = new THREE.MeshStandardMaterial({
    color: activeTheme === 'snow' ? '#0284C7' : activeTheme === 'storm' ? '#38BDF8' : '#D97706',
    roughness: 0.34,
    metalness: 0.35,
  });
  const ladderRungMat = new THREE.MeshStandardMaterial({
    color: activeTheme === 'snow' ? '#E0F2FE' : '#FEF3C7',
    roughness: 0.42,
    metalness: 0.12,
  });
  const ladderCapMat = new THREE.MeshStandardMaterial({
    color: activeTheme === 'snow' ? '#BAE6FD' : '#FBBF24',
    roughness: 0.22,
    metalness: 0.82,
  });
  const unitRailGeo = new THREE.CylinderGeometry(0.068, 0.068, 1, 10);
  const unitRungGeo = new THREE.BoxGeometry(0.11, 0.56, 0.065);
  const unitCapGeo = new THREE.SphereGeometry(0.088, 8, 8);
  disposables.push(
    ladderRailMat,
    ladderRungMat,
    ladderCapMat,
    unitRailGeo,
    unitRungGeo,
    unitCapGeo
  );

  const railMatrices: THREE.Matrix4[] = [];
  const rungMatrices: THREE.Matrix4[] = [];
  const capMatrices: THREE.Matrix4[] = [];
  const ladderByFromTile = new Map<number, LadderPath>();
  const upVec = new THREE.Vector3(0, 1, 0);
  const qTmp = new THREE.Quaternion();
  const mTmp = new THREE.Matrix4();
  const sTmp = new THREE.Vector3();

  for (const ladder of activeLadders) {
    const a = tileToWorld3D(ladder.from);
    const b = tileToWorld3D(ladder.to);
    const startVec = new THREE.Vector3(a.x, 0.14, a.z);
    const endVec = new THREE.Vector3(b.x, 0.24, b.z);
    const dir = new THREE.Vector3().subVectors(endVec, startVec);
    const len = dir.length();
    const mid = new THREE.Vector3().addVectors(startVec, endVec).multiplyScalar(0.5);
    const side = new THREE.Vector3().crossVectors(dir, upVec).normalize().multiplyScalar(0.26);

    qTmp.setFromUnitVectors(upVec, dir.clone().normalize());
    for (const s of [-1, 1]) {
      const p = mid.clone().addScaledVector(side, s);
      sTmp.set(1, len + 0.14, 1);
      mTmp.compose(p, qTmp, sTmp);
      railMatrices.push(mTmp.clone());

      // Top & bottom brass finials on each rail
      sTmp.set(1, 1, 1);
      mTmp.compose(startVec.clone().addScaledVector(side, s), qTmp, sTmp);
      capMatrices.push(mTmp.clone());
      mTmp.compose(endVec.clone().addScaledVector(side, s), qTmp, sTmp);
      capMatrices.push(mTmp.clone());
    }

    const rungCount = Math.max(5, Math.floor(len / 0.62));
    const rungQuat = new THREE.Quaternion().setFromUnitVectors(upVec, side.clone().normalize());
    sTmp.set(1, 1, 1);
    for (let r = 1; r < rungCount; r++) {
      const pos = new THREE.Vector3().lerpVectors(startVec, endVec, r / rungCount);
      mTmp.compose(pos, rungQuat, sTmp);
      rungMatrices.push(mTmp.clone());

      // Brass collar joints where rung meets each rail
      sTmp.set(0.86, 0.86, 0.86);
      for (const s of [-1, 1]) {
        mTmp.compose(pos.clone().addScaledVector(side, s), rungQuat, sTmp);
        capMatrices.push(mTmp.clone());
      }
      sTmp.set(1, 1, 1);
    }

    ladderByFromTile.set(ladder.from, {
      fromTile: ladder.from,
      toTile: ladder.to,
      start: startVec,
      end: endVec,
      rungCount,
    });
  }

  const railInst = new THREE.InstancedMesh(unitRailGeo, ladderRailMat, railMatrices.length);
  railMatrices.forEach((m, i) => railInst.setMatrixAt(i, m));
  railInst.castShadow = shadowsEnabled;
  railInst.instanceMatrix.needsUpdate = true;
  railInst.computeBoundingSphere();

  const rungInst = new THREE.InstancedMesh(unitRungGeo, ladderRungMat, rungMatrices.length);
  rungMatrices.forEach((m, i) => rungInst.setMatrixAt(i, m));
  rungInst.castShadow = shadowsEnabled;
  rungInst.instanceMatrix.needsUpdate = true;
  rungInst.computeBoundingSphere();

  const capInst = new THREE.InstancedMesh(unitCapGeo, ladderCapMat, capMatrices.length);
  capMatrices.forEach((m, i) => capInst.setMatrixAt(i, m));
  capInst.instanceMatrix.needsUpdate = true;
  capInst.computeBoundingSphere();

  root.add(railInst, rungInst, capInst);

  // 5. Scary Slithering Viper/Cobra Snakes with GPU Vertex Wave & Articulated Jaw
  const snakePalettes = [
    ['#10B981', '#022C22', '#EF4444'],
    ['#DC2626', '#450A0A', '#FACC15'],
    ['#BE185D', '#500724', '#FDE047'],
    ['#EA580C', '#431407', '#FEF08A'],
    ['#0891B2', '#083344', '#F43F5E'],
    ['#7C3AED', '#2E1065', '#FDE047'],
    ['#65A30D', '#1A2E05', '#EF4444'],
    ['#991B1B', '#18181B', '#F97316'],
  ];

  // Shared snake head sub-part geometries & materials
  const fangGeo = new THREE.ConeGeometry(0.028, 0.17, 7);
  const fangMat = new THREE.MeshStandardMaterial({ color: '#FEFCE8', roughness: 0.14, metalness: 0.1 });
  const pupilGeo = new THREE.BoxGeometry(0.018, 0.09, 0.036);
  const pupilMat = new THREE.MeshStandardMaterial({ color: '#050505', roughness: 0.1 });
  const eyeGeo = new THREE.SphereGeometry(0.062, 10, 10);
  const mouthInnerMat = new THREE.MeshStandardMaterial({ color: '#7F1D1D', roughness: 0.45 });
  const tongueMat = new THREE.MeshStandardMaterial({
    color: '#F43F5E',
    emissive: '#9F1239',
    emissiveIntensity: 0.45,
    roughness: 0.28,
  });
  const tongueStemGeo = new THREE.BoxGeometry(0.028, 0.012, 0.26);
  const tongueForkGeo = new THREE.BoxGeometry(0.018, 0.01, 0.12);
  const browGeo = new THREE.BoxGeometry(0.12, 0.036, 0.16);
  const hoodGeo = new THREE.SphereGeometry(0.28, 12, 10);
  const upperSkullGeo = new THREE.ConeGeometry(0.23, 0.5, 10);
  const snoutCapGeo = new THREE.SphereGeometry(0.2, 10, 8);
  const jawGeo = new THREE.BoxGeometry(0.21, 0.06, 0.36);
  const tailSpikeGeo = new THREE.ConeGeometry(0.14, 0.44, 8);
  disposables.push(
    fangGeo,
    fangMat,
    pupilGeo,
    pupilMat,
    eyeGeo,
    mouthInnerMat,
    tongueMat,
    tongueStemGeo,
    tongueForkGeo,
    browGeo,
    hoodGeo,
    upperSkullGeo,
    snoutCapGeo,
    jawGeo,
    tailSpikeGeo
  );

  const animatedSnakes: AnimatedSnake[] = [];
  const snakeByFromTile = new Map<number, AnimatedSnake>();

  activeSnakes.forEach((snake, idx) => {
    const start = tileToWorld3D(snake.from);
    const end = tileToWorld3D(snake.to);
    const vStart = new THREE.Vector3(start.x, 0.24, start.z);
    const vEnd = new THREE.Vector3(end.x, 0.14, end.z);
    const dir = new THREE.Vector3().subVectors(vEnd, vStart);
    const perp = new THREE.Vector3(-dir.z, 0, dir.x).normalize();

    const pts: THREE.Vector3[] = [];
    const ctrlCount = 7;
    for (let i = 0; i <= ctrlCount; i++) {
      const t = i / ctrlCount;
      const base = new THREE.Vector3().lerpVectors(vStart, vEnd, t);
      const wave = Math.sin(t * Math.PI * 2.8) * 0.56 * (1 - Math.abs(t - 0.5) * 0.55);
      base.addScaledVector(perp, wave);
      base.y = 0.17 + Math.sin(t * Math.PI) * 0.24;
      pts.push(base);
    }

    const curve = new THREE.CatmullRomCurve3(pts);
    const tubeGeo = new THREE.TubeGeometry(curve, 36, 0.16, 10, false);
    const [pri, sec, eyeHex] = snakePalettes[idx % snakePalettes.length];
    const phase = idx * 1.15;
    const scaleTex = createSnakeScaleTexture(pri, sec, maxAnisotropy);

    const bodyMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      map: scaleTex,
      roughness: 0.34,
      metalness: 0.14,
    });
    bodyMat.customProgramCacheKey = () => 'scary-snake-body-v2';
    bodyMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = { value: 0 };
      shader.uniforms.uPhase = { value: phase };
      shader.uniforms.uStrike = { value: 0 };
      shader.uniforms.uSwallow = { value: -1 };
      bodyMat.userData.shader = shader;

      shader.vertexShader =
        `uniform float uTime;\nuniform float uPhase;\nuniform float uStrike;\nuniform float uSwallow;\n` +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float sAnchor = smoothstep(0.0, 0.1, uv.x) * smoothstep(1.0, 0.89, uv.x);
          float sRate = 4.4 + uStrike * 6.5;
          float sWaveX = sin(uv.x * 14.0 - uTime * sRate + uPhase);
          float sWaveZ = cos(uv.x * 12.0 - uTime * sRate * 0.92 + uPhase);
          transformed.x += sWaveX * (0.11 + uStrike * 0.14) * sAnchor;
          transformed.z += sWaveZ * (0.09 + uStrike * 0.12) * sAnchor;
          transformed.y += abs(cos(uv.x * 10.0 - uTime * 3.4 + uPhase)) * 0.06 * sAnchor;
          if (uSwallow >= 0.0) {
            float sDist = (uv.x - uSwallow) * 6.8;
            float sBulge = exp(-sDist * sDist) * 0.28;
            transformed += objectNormal * sBulge;
          }`
        );
    };

    const snakeGroup = new THREE.Group();
    const bodyMesh = new THREE.Mesh(tubeGeo, bodyMat);
    bodyMesh.castShadow = shadowsEnabled;
    snakeGroup.add(bodyMesh);

    const skullMat = new THREE.MeshStandardMaterial({ color: pri, roughness: 0.28, metalness: 0.14 });
    const darkScaleMat = new THREE.MeshStandardMaterial({ color: sec, roughness: 0.4 });
    const eyeMat = new THREE.MeshStandardMaterial({
      color: eyeHex,
      emissive: eyeHex,
      emissiveIntensity: 1.15,
      roughness: 0.15,
    });

    // Tail stinger cone at vEnd
    const tailTip = new THREE.Mesh(tailSpikeGeo, darkScaleMat);
    tailTip.position.copy(vEnd);
    const tailDir = new THREE.Vector3().subVectors(vEnd, pts[pts.length - 2]).normalize();
    tailTip.quaternion.setFromUnitVectors(upVec, tailDir);
    snakeGroup.add(tailTip);

    // Sculpted Scary Viper/Cobra Head coiled upward at vStart facing menacingly forward
    const headGroup = new THREE.Group();
    const baseHeadPos = vStart.clone().add(new THREE.Vector3(0, 0.34, 0));
    headGroup.position.copy(baseHeadPos);
    const awayBody = new THREE.Vector3().subVectors(pts[0], pts[1]);
    awayBody.y = 0;
    if (awayBody.lengthSq() < 0.001) awayBody.set(0, 0, 1);
    awayBody.normalize();
    // Blend outward strike vector toward +Z camera so fangs/eyes read menacingly on board
    const strikeFacing = awayBody.clone().lerp(new THREE.Vector3(-baseHeadPos.x * 0.08, 0, 1).normalize(), 0.55).normalize();
    headGroup.lookAt(
      baseHeadPos.x + strikeFacing.x * 2,
      baseHeadPos.y - 0.18,
      baseHeadPos.z + strikeFacing.z * 2
    );
    const baseHeadQuat = headGroup.quaternion.clone();

    // Flared cobra hood behind head
    const hood = new THREE.Mesh(hoodGeo, darkScaleMat);
    hood.scale.set(1.45, 1.05, 0.34);
    hood.position.set(0, -0.05, -0.1);
    hood.rotation.x = 0.28;
    headGroup.add(hood);

    // Sculpted viper skull crown + tapered snout pointing forward (+Z)
    const skullCrown = new THREE.Mesh(snoutCapGeo, skullMat);
    skullCrown.scale.set(1.12, 0.68, 1.1);
    skullCrown.position.set(0, 0.08, 0.04);
    headGroup.add(skullCrown);

    const upperSkull = new THREE.Mesh(upperSkullGeo, skullMat);
    upperSkull.rotation.x = Math.PI / 2;
    upperSkull.scale.set(1.08, 1.0, 0.56);
    upperSkull.position.set(0, 0.06, 0.19);
    headGroup.add(upperSkull);

    // Menacing brow ridges + glowing slit eyes + curved twin fangs
    for (const s of [-1, 1]) {
      const brow = new THREE.Mesh(browGeo, darkScaleMat);
      brow.position.set(s * 0.125, 0.14, 0.12);
      brow.rotation.set(0.18, s * -0.25, s * -0.35);

      const eye = new THREE.Mesh(eyeGeo, eyeMat);
      eye.position.set(s * 0.135, 0.085, 0.14);

      const pupil = new THREE.Mesh(pupilGeo, pupilMat);
      pupil.position.set(s * 0.155, 0.085, 0.19);

      const fang = new THREE.Mesh(fangGeo, fangMat);
      fang.position.set(s * 0.075, -0.055, 0.33);
      fang.rotation.x = Math.PI + 0.18;

      headGroup.add(brow, eye, pupil, fang);
    }

    // Articulated Lower Jaw pivot
    const jawGroup = new THREE.Group();
    jawGroup.position.set(0, -0.02, -0.02);
    const jawMesh = new THREE.Mesh(jawGeo, skullMat);
    jawMesh.position.set(0, -0.03, 0.17);
    const mouthRoof = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.025, 0.26), mouthInnerMat);
    mouthRoof.position.set(0, 0.005, 0.17);
    disposables.push(mouthRoof.geometry);

    // Forked crimson tongue attached inside jaw
    const tongueGroup = new THREE.Group();
    tongueGroup.position.set(0, 0.015, 0.27);
    const stem = new THREE.Mesh(tongueStemGeo, tongueMat);
    stem.position.set(0, 0, 0.09);
    const forkL = new THREE.Mesh(tongueForkGeo, tongueMat);
    forkL.position.set(-0.032, 0, 0.24);
    forkL.rotation.y = -0.45;
    const forkR = new THREE.Mesh(tongueForkGeo, tongueMat);
    forkR.position.set(0.032, 0, 0.24);
    forkR.rotation.y = 0.45;
    tongueGroup.add(stem, forkL, forkR);

    jawGroup.add(jawMesh, mouthRoof, tongueGroup);
    headGroup.add(jawGroup);
    snakeGroup.add(headGroup);
    root.add(snakeGroup);

    const animSnake: AnimatedSnake = {
      fromTile: snake.from,
      toTile: snake.to,
      curve,
      group: snakeGroup,
      head: headGroup,
      jaw: jawGroup,
      tongue: tongueGroup,
      eyeMat,
      bodyMat,
      baseHeadPos,
      baseHeadQuat,
      phase,
      strikeProgress: -1,
      swallowT: -1,
    };
    animatedSnakes.push(animSnake);
    snakeByFromTile.set(snake.from, animSnake);
    disposables.push(tubeGeo, scaleTex, bodyMat, skullMat, darkScaleMat, eyeMat);
  });

  // 6. Sculpted Seasonal Trees & Decorative Rocks around the Outer Plaza
  const palms: THREE.Group[] = [];
  const treeCrowns: Array<{ blossomGroup: THREE.Group; frondGroup: THREE.Group }> = [];
  const trunkMat = new THREE.MeshStandardMaterial({ color: themeCfg.trunkColor, roughness: 0.85 });
  const leafMaterials = themeCfg.leafColors.map(
    (hex) => new THREE.MeshStandardMaterial({ color: hex, roughness: activeTheme === 'snow' ? 0.38 : 0.55 })
  );
  const rockMat = new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.9 });
  const rockGeo = new THREE.DodecahedronGeometry(0.75, 0);
  const cocoMat = new THREE.MeshStandardMaterial({
    color: activeTheme === 'snow' ? '#F8FAFC' : '#451A03',
    roughness: 0.75,
  });
  const cocoGeo = new THREE.SphereGeometry(0.18, 7, 7);
  disposables.push(trunkMat, ...leafMaterials, rockMat, rockGeo, cocoMat, cocoGeo);

  const rockCount = 24;
  const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
  const dummy = new THREE.Object3D();
  const c = new THREE.Color();
  for (let i = 0; i < rockCount; i++) {
    const ang = (i / rockCount) * Math.PI * 2 + 0.12;
    const rad = 20.5 + (i % 3) * 1.4;
    dummy.position.set(Math.cos(ang) * rad, -0.45, Math.sin(ang) * rad);
    dummy.rotation.set(i * 0.5, ang, i * 0.3);
    const s = 0.65 + (i % 4) * 0.22;
    dummy.scale.set(s * 1.2, s * 0.75, s);
    dummy.updateMatrix();
    rockInst.setMatrixAt(i, dummy.matrix);
    rockInst.setColorAt(
      i,
      c.setHSL(themeCfg.rockHue, themeCfg.rockSat, themeCfg.rockLightness + (i % 3) * 0.06)
    );
  }
  rockInst.instanceMatrix.needsUpdate = true;
  if (rockInst.instanceColor) rockInst.instanceColor.needsUpdate = true;
  rockInst.computeBoundingSphere();
  root.add(rockInst);

  const frondInnerGeo = new THREE.BoxGeometry(2.1, 0.07, 0.48);
  const frondTipGeo = new THREE.BoxGeometry(1.1, 0.05, 0.3);
  disposables.push(frondInnerGeo, frondTipGeo);

  const blossomGeo = new THREE.DodecahedronGeometry(1.05, 1);
  disposables.push(blossomGeo);

  const treeMatrix = new THREE.Matrix4();
  const frondMatrix = new THREE.Matrix4();
  const treeQuat = new THREE.Quaternion();
  const frondQuat = new THREE.Quaternion();
  const treeEuler = new THREE.Euler();
  const treePos = new THREE.Vector3();
  const treeScale = new THREE.Vector3();

  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + 0.35;
    const rad = 22.8;
    const palm = new THREE.Group();
    palm.position.set(Math.cos(ang) * rad, -0.45, Math.sin(ang) * rad);

    // Merge the 4 trunk segments into 1 draw call per tree
    const trunkGeos: THREE.BufferGeometry[] = [];
    for (let seg = 0; seg < 4; seg++) {
      const segGeo = new THREE.CylinderGeometry(0.24 - seg * 0.03, 0.28 - seg * 0.03, 1.4, 7);
      treePos.set(seg * 0.14, seg * 1.25 + 0.7, 0);
      treeEuler.set(0, 0, -0.09 * seg);
      treeQuat.setFromEuler(treeEuler);
      treeScale.set(1, 1, 1);
      treeMatrix.compose(treePos, treeQuat, treeScale);
      segGeo.applyMatrix4(treeMatrix);
      trunkGeos.push(segGeo);
    }
    const mergedTrunkGeo = mergeGeometries(trunkGeos, false);
    for (const g of trunkGeos) g.dispose();
    if (mergedTrunkGeo) {
      disposables.push(mergedTrunkGeo);
      palm.add(new THREE.Mesh(mergedTrunkGeo, trunkMat));
    }

    const crown = new THREE.Group();
    crown.position.set(0.42, 5.1, 0);
    const treeLeafMat = leafMaterials[i % leafMaterials.length];

    // Blossom canopy (visible in Spring, smoothly scales in/out across transitions)
    const blossomGroup = new THREE.Group();
    const puffOffsets: Array<[number, number, number, number]> = [
      [0, 0.35, 0, 1.45],
      [-0.95, 0.0, 0.55, 1.1],
      [0.95, 0.05, -0.5, 1.12],
      [0.2, 0.1, 0.95, 1.0],
      [-0.35, -0.05, -0.95, 0.98],
    ];
    const byMat = new Map<number, THREE.BufferGeometry[]>();
    for (let p = 0; p < puffOffsets.length; p++) {
      const [px, py, pz, ps] = puffOffsets[p];
      const matIdx = (i + p) % leafMaterials.length;
      const g = blossomGeo.clone();
      treePos.set(px, py, pz);
      treeQuat.identity();
      treeScale.set(ps, ps * 0.72, ps);
      treeMatrix.compose(treePos, treeQuat, treeScale);
      g.applyMatrix4(treeMatrix);
      const list = byMat.get(matIdx) ?? [];
      list.push(g);
      byMat.set(matIdx, list);
    }
    for (const [matIdx, geos] of byMat.entries()) {
      const merged = mergeGeometries(geos, false);
      for (const g of geos) g.dispose();
      if (merged) {
        disposables.push(merged);
        blossomGroup.add(new THREE.Mesh(merged, leafMaterials[matIdx]));
      }
    }
    blossomGroup.visible = activeTheme === 'spring';
    blossomGroup.scale.setScalar(activeTheme === 'spring' ? 1 : 0.001);
    crown.add(blossomGroup);

    // Palm frond canopy (visible in Summer/Fall/Snow/Rain/Storm)
    const frondGroup = new THREE.Group();
    const cocoGeos: THREE.BufferGeometry[] = [];
    for (let cIdx = 0; cIdx < 3; cIdx++) {
      const ca = (cIdx / 3) * Math.PI * 2;
      const cg = cocoGeo.clone();
      cg.translate(Math.cos(ca) * 0.22, -0.18, Math.sin(ca) * 0.22);
      cocoGeos.push(cg);
    }
    const mergedCocoGeo = mergeGeometries(cocoGeos, false);
    for (const g of cocoGeos) g.dispose();
    if (mergedCocoGeo) {
      disposables.push(mergedCocoGeo);
      frondGroup.add(new THREE.Mesh(mergedCocoGeo, cocoMat));
    }

    const frondGeos: THREE.BufferGeometry[] = [];
    for (let f = 0; f < 7; f++) {
      const fa = (f / 7) * Math.PI * 2;
      treeEuler.set(0, -fa, 0);
      frondQuat.setFromEuler(treeEuler);
      frondMatrix.makeRotationFromQuaternion(frondQuat);

      const innerG = frondInnerGeo.clone();
      treePos.set(1.0, 0.12, 0);
      treeEuler.set(0, 0, -0.15);
      treeQuat.setFromEuler(treeEuler);
      treeScale.set(1, 1, 1);
      treeMatrix.compose(treePos, treeQuat, treeScale);
      innerG.applyMatrix4(treeMatrix).applyMatrix4(frondMatrix);
      frondGeos.push(innerG);

      const tipG = frondTipGeo.clone();
      treePos.set(2.35, -0.22, 0);
      treeEuler.set(0, 0, -0.52);
      treeQuat.setFromEuler(treeEuler);
      treeMatrix.compose(treePos, treeQuat, treeScale);
      tipG.applyMatrix4(treeMatrix).applyMatrix4(frondMatrix);
      frondGeos.push(tipG);
    }
    const mergedFrondGeo = mergeGeometries(frondGeos, false);
    for (const g of frondGeos) g.dispose();
    if (mergedFrondGeo) {
      disposables.push(mergedFrondGeo);
      frondGroup.add(new THREE.Mesh(mergedFrondGeo, treeLeafMat));
    }
    frondGroup.visible = activeTheme !== 'spring';
    frondGroup.scale.setScalar(activeTheme !== 'spring' ? 1 : 0.001);
    crown.add(frondGroup);

    treeCrowns.push({ blossomGroup, frondGroup });
    palm.add(crown);
    palm.rotation.y = ang;
    root.add(palm);
    palms.push(palm);
  }

  // 7. Distant Horizon Islands, Tiki Torches & Drifting Sky Clouds (Instanced)
  const distIslandGeo = new THREE.ConeGeometry(8.5, 6.2, 9);
  const distIslandMat = new THREE.MeshStandardMaterial({
    color: themeCfg.distantIslandColor,
    roughness: 0.9,
  });
  const distSandGeo = new THREE.CylinderGeometry(9.8, 11.2, 1.4, 12);
  const distSandMat = new THREE.MeshStandardMaterial({
    color: themeCfg.distantShoreColor,
    roughness: 0.92,
  });
  const distantIslandCount = 6;
  const distMoundInst = new THREE.InstancedMesh(distIslandGeo, distIslandMat, distantIslandCount);
  const distShoreInst = new THREE.InstancedMesh(distSandGeo, distSandMat, distantIslandCount);
  for (let i = 0; i < distantIslandCount; i++) {
    const ang = (i / distantIslandCount) * Math.PI * 2 + 0.45;
    const rad = 46 + (i % 2) * 14;
    const sc = 0.8 + (i % 3) * 0.45;
    dummy.position.set(Math.cos(ang) * rad, -1.8, Math.sin(ang) * rad);
    dummy.rotation.set(0, i * 1.2, 0);
    dummy.scale.set(sc * 1.25, sc * 0.7, sc);
    dummy.updateMatrix();
    distShoreInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(Math.cos(ang) * rad, 0.5 * sc - 1.3, Math.sin(ang) * rad);
    dummy.scale.set(sc * 1.1, sc, sc * 0.95);
    dummy.updateMatrix();
    distMoundInst.setMatrixAt(i, dummy.matrix);
  }
  distShoreInst.instanceMatrix.needsUpdate = true;
  distMoundInst.instanceMatrix.needsUpdate = true;
  distShoreInst.computeBoundingSphere();
  distMoundInst.computeBoundingSphere();
  root.add(distShoreInst, distMoundInst);
  disposables.push(distIslandGeo, distIslandMat, distSandGeo, distSandMat);

  // 4 Tiki Torches around the island perimeter
  const torchPostGeo = new THREE.CylinderGeometry(0.11, 0.14, 2.5, 8);
  const torchFlameGeo = new THREE.OctahedronGeometry(0.22, 0);
  const torchFlameMat = new THREE.MeshStandardMaterial({
    color: activeTheme === 'snow' ? '#7DD3FC' : '#FBBF24',
    emissive: activeTheme === 'snow' ? '#0284C7' : '#F97316',
    emissiveIntensity: activeTheme === 'storm' ? 2.1 : 1.5,
    roughness: 0.2,
  });
  const torchPosts = new THREE.InstancedMesh(torchPostGeo, trunkMat, 4);
  const torchFlames = new THREE.InstancedMesh(torchFlameGeo, torchFlameMat, 4);
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const tx = Math.cos(ang) * 16.4;
    const tz = Math.sin(ang) * 16.4;
    dummy.position.set(tx, 0.8, tz);
    dummy.rotation.set(0, ang, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    torchPosts.setMatrixAt(i, dummy.matrix);
    dummy.position.set(tx, 2.25, tz);
    dummy.scale.set(1, 1.35, 1);
    dummy.updateMatrix();
    torchFlames.setMatrixAt(i, dummy.matrix);
  }
  torchPosts.instanceMatrix.needsUpdate = true;
  torchFlames.instanceMatrix.needsUpdate = true;
  torchPosts.computeBoundingSphere();
  torchFlames.computeBoundingSphere();
  root.add(torchPosts, torchFlames);
  disposables.push(torchPostGeo, torchFlameGeo, torchFlameMat);

  // Drifting low-poly clouds in the sky
  const cloudGeo = new THREE.DodecahedronGeometry(1.4, 1);
  const cloudMat = new THREE.MeshStandardMaterial({
    color: themeCfg.cloudColor,
    roughness: 0.9,
    metalness: 0.0,
  });
  const cloudBases: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number; speed: number }> = [];
  for (let cIdx = 0; cIdx < 16; cIdx++) {
    const ang = (cIdx / 16) * Math.PI * 2;
    const rad = 32 + (cIdx % 4) * 9;
    cloudBases.push({
      x: Math.cos(ang) * rad,
      y: 12.5 + (cIdx % 3) * 2.6,
      z: Math.sin(ang) * rad - 8,
      sx: 1.5 + (cIdx % 3) * 0.6,
      sy: 0.55 + (cIdx % 2) * 0.22,
      sz: 1.0 + (cIdx % 2) * 0.45,
      speed: (0.35 + (cIdx % 3) * 0.14) * themeCfg.windStrength,
    });
  }
  const cloudInst = new THREE.InstancedMesh(cloudGeo, cloudMat, cloudBases.length);
  cloudBases.forEach((cb, i) => {
    dummy.position.set(cb.x, cb.y, cb.z);
    dummy.rotation.set(0, i * 0.4, 0);
    dummy.scale.set(cb.sx, cb.sy, cb.sz);
    dummy.updateMatrix();
    cloudInst.setMatrixAt(i, dummy.matrix);
  });
  cloudInst.instanceMatrix.needsUpdate = true;
  cloudInst.frustumCulled = false;
  root.add(cloudInst);
  disposables.push(cloudGeo, cloudMat);

  let texTransition = 1;
  let waterTransition = 1;

  const swapMaterialMap = (
    mat: THREE.MeshBasicMaterial | THREE.MeshStandardMaterial,
    uniforms: CrossfadeUniforms,
    nextTex: THREE.Texture
  ) => {
    const oldPrev = uniforms.uPrevMap.value;
    if (oldPrev && oldPrev !== mat.map) {
      dynamicTextures.delete(oldPrev);
      oldPrev.dispose();
    }
    if (mat.map) {
      uniforms.uPrevMap.value = mat.map;
    }
    dynamicTextures.add(nextTex);
    mat.map = nextTex;
    uniforms.uThemeMix.value = 0;
  };

  const transitionToTheme = (nextTheme: MapTheme) => {
    if (nextTheme === activeTheme) return;
    activeTheme = nextTheme;
    const nextCfg = MAP_THEME_PRESETS[nextTheme];

    const nextSky = createSkyDomeTexture(nextTheme);
    swapMaterialMap(skyMat, skyUniforms, nextSky);

    const nextOcean = createOceanTexture(maxAnisotropy, nextTheme);
    nextOcean.offset.copy(currentOceanTex.offset);
    swapMaterialMap(waterMat, waterUniforms, nextOcean);
    currentOceanTex = nextOcean;

    const nextWood = createWoodTexture(maxAnisotropy, nextTheme);
    swapMaterialMap(frameMat, frameUniforms, nextWood.map);
    const oldBump = frameMat.bumpMap;
    dynamicTextures.add(nextWood.bumpMap);
    frameMat.bumpMap = nextWood.bumpMap;
    if (oldBump && oldBump !== nextWood.bumpMap) {
      dynamicTextures.delete(oldBump);
      oldBump.dispose();
    }

    const nextAtlas = createBoardAtlasTexture({
      mode,
      mapTheme: nextTheme,
      wildTiles,
      tilePalette: nextCfg.tilePalette,
      maxAnisotropy,
    });
    swapMaterialMap(boardTopMat, boardTopUniforms, nextAtlas);

    if (outgoingRim) {
      root.remove(outgoingRim.group);
      outgoingRim.dispose();
    }
    outgoingRim = currentRim;
    currentRim = buildRimTrim(nextTheme);
    currentRim.group.scale.y = 0.01;
    root.add(currentRim.group);

    for (let cIdx = 0; cIdx < cloudBases.length; cIdx++) {
      cloudBases[cIdx].speed = (0.35 + (cIdx % 3) * 0.14) * nextCfg.windStrength;
    }
    texTransition = 0;
    waterTransition = 0;
  };

  const updateThemeTransition = (dt: number) => {
    const targetCfg = MAP_THEME_PRESETS[activeTheme];

    if (texTransition < 1) {
      texTransition = Math.min(1, texTransition + dt * 0.44);
      const eased = texTransition * texTransition * (3 - 2 * texTransition);
      skyUniforms.uThemeMix.value = eased;
      frameUniforms.uThemeMix.value = eased;
      boardTopUniforms.uThemeMix.value = eased;

      if (texTransition >= 1) {
        for (const [mat, uniforms] of [
          [skyMat, skyUniforms],
          [frameMat, frameUniforms],
          [boardTopMat, boardTopUniforms],
        ] as const) {
          const finishedPrev = uniforms.uPrevMap.value;
          if (finishedPrev && finishedPrev !== mat.map) {
            uniforms.uPrevMap.value = mat.map!;
            dynamicTextures.delete(finishedPrev);
            finishedPrev.dispose();
          }
          uniforms.uThemeMix.value = 1;
        }
      }
    }

    if (waterTransition < 1) {
      waterTransition = Math.min(1, waterTransition + dt * 0.34);
      const wt = waterTransition;
      const waterEased = wt * wt * wt * (wt * (wt * 6 - 15) + 10);
      waterUniforms.uThemeMix.value = waterEased;
      foamMat.opacity = 0.58 - Math.sin(wt * Math.PI) * 0.36;

      if (waterUniforms.uPrevMap.value && waterUniforms.uPrevMap.value !== waterMat.map) {
        waterUniforms.uPrevMap.value.offset.copy(currentOceanTex.offset);
      }

      if (waterTransition >= 1) {
        foamMat.opacity = 0.58;
        const finishedWaterPrev = waterUniforms.uPrevMap.value;
        if (finishedWaterPrev && finishedWaterPrev !== waterMat.map) {
          waterUniforms.uPrevMap.value = waterMat.map!;
          dynamicTextures.delete(finishedWaterPrev);
          finishedWaterPrev.dispose();
        }
        waterUniforms.uThemeMix.value = 1;
      }
    }

    const colorAlpha = 1 - Math.exp(-1.45 * dt);
    foamMat.color.lerp(_lerpColor.set(targetCfg.foamColor), colorAlpha);
    islandMat.color.lerp(_lerpColor.set(targetCfg.islandColor), colorAlpha);
    islandMat.roughness = THREE.MathUtils.lerp(
      islandMat.roughness,
      activeTheme === 'rain' || activeTheme === 'storm' ? 0.45 : 0.88,
      colorAlpha
    );
    grassMat.color.lerp(_lerpColor.set(targetCfg.grassColor), colorAlpha);
    grassMat.roughness = THREE.MathUtils.lerp(
      grassMat.roughness,
      activeTheme === 'snow' ? 0.5 : 0.85,
      colorAlpha
    );
    terraceMat.color.lerp(_lerpColor.set(targetCfg.terraceColor), colorAlpha);
    terraceMat.roughness = THREE.MathUtils.lerp(
      terraceMat.roughness,
      targetCfg.terraceRoughness,
      colorAlpha
    );
    waterMat.roughness = THREE.MathUtils.lerp(
      waterMat.roughness,
      activeTheme === 'snow' ? 0.25 : 0.16,
      colorAlpha
    );
    frameMat.roughness = THREE.MathUtils.lerp(
      frameMat.roughness,
      activeTheme === 'rain' || activeTheme === 'storm' ? 0.2 : activeTheme === 'snow' ? 0.44 : 0.55,
      colorAlpha
    );
    studMat.color.lerp(_lerpColor.set(targetCfg.studColor), colorAlpha);
    studMat.emissive.lerp(_lerpColor.set(targetCfg.studEmissive), colorAlpha);
    studMat.emissiveIntensity = THREE.MathUtils.lerp(
      studMat.emissiveIntensity,
      activeTheme === 'storm' ? 0.85 : activeTheme === 'snow' ? 0.25 : 0.12,
      colorAlpha
    );
    studMat.metalness = THREE.MathUtils.lerp(
      studMat.metalness,
      activeTheme === 'snow' ? 0.35 : 0.82,
      colorAlpha
    );
    boardTopMat.roughness = THREE.MathUtils.lerp(
      boardTopMat.roughness,
      activeTheme === 'rain' || activeTheme === 'storm' ? 0.32 : activeTheme === 'snow' ? 0.45 : 0.58,
      colorAlpha
    );
    boardTopMat.metalness = THREE.MathUtils.lerp(
      boardTopMat.metalness,
      activeTheme === 'rain' || activeTheme === 'storm' ? 0.1 : 0.04,
      colorAlpha
    );
    boardSideMat.color.lerp(_lerpColor.set(targetCfg.boardSideColor), colorAlpha);

    if (wildHaloMat) {
      const targetHaloHex = activeTheme === 'snow' ? '#60A5FA' : activeTheme === 'fall' ? '#F59E0B' : '#A855F7';
      wildHaloMat.color.lerp(_lerpColor.set(targetHaloHex), colorAlpha);
    }

    ladderRailMat.color.lerp(
      _lerpColor.set(activeTheme === 'snow' ? '#0284C7' : activeTheme === 'storm' ? '#38BDF8' : '#D97706'),
      colorAlpha
    );
    ladderRungMat.color.lerp(
      _lerpColor.set(activeTheme === 'snow' ? '#E0F2FE' : '#FEF3C7'),
      colorAlpha
    );
    ladderCapMat.color.lerp(
      _lerpColor.set(activeTheme === 'snow' ? '#BAE6FD' : '#FBBF24'),
      colorAlpha
    );

    trunkMat.color.lerp(_lerpColor.set(targetCfg.trunkColor), colorAlpha);
    cocoMat.color.lerp(_lerpColor.set(activeTheme === 'snow' ? '#F8FAFC' : '#451A03'), colorAlpha);
    for (let li = 0; li < leafMaterials.length; li++) {
      leafMaterials[li].color.lerp(_lerpColor.set(targetCfg.leafColors[li]), colorAlpha);
      leafMaterials[li].roughness = THREE.MathUtils.lerp(
        leafMaterials[li].roughness,
        activeTheme === 'snow' ? 0.38 : 0.55,
        colorAlpha
      );
    }

    distIslandMat.color.lerp(_lerpColor.set(targetCfg.distantIslandColor), colorAlpha);
    distSandMat.color.lerp(_lerpColor.set(targetCfg.distantShoreColor), colorAlpha);
    cloudMat.color.lerp(_lerpColor.set(targetCfg.cloudColor), colorAlpha);
    torchFlameMat.color.lerp(_lerpColor.set(activeTheme === 'snow' ? '#7DD3FC' : '#FBBF24'), colorAlpha);
    torchFlameMat.emissive.lerp(_lerpColor.set(activeTheme === 'snow' ? '#0284C7' : '#F97316'), colorAlpha);
    torchFlameMat.emissiveIntensity = THREE.MathUtils.lerp(
      torchFlameMat.emissiveIntensity,
      activeTheme === 'storm' ? 2.1 : 1.5,
      colorAlpha
    );

    if (texTransition < 1 && rockInst.instanceColor) {
      for (let i = 0; i < rockCount; i++) {
        rockInst.getColorAt(i, _rockColor);
        _lerpColor.setHSL(targetCfg.rockHue, targetCfg.rockSat, targetCfg.rockLightness + (i % 3) * 0.06);
        _rockColor.lerp(_lerpColor, colorAlpha);
        rockInst.setColorAt(i, _rockColor);
      }
      rockInst.instanceColor.needsUpdate = true;
    }

    const trimAlpha = 1 - Math.exp(-2.4 * dt);
    if (currentRim.group.scale.y < 0.999) {
      currentRim.group.scale.y = THREE.MathUtils.lerp(currentRim.group.scale.y, 1, trimAlpha);
      if (currentRim.group.scale.y > 0.995) currentRim.group.scale.y = 1;
    }
    if (outgoingRim) {
      outgoingRim.group.scale.y = THREE.MathUtils.lerp(outgoingRim.group.scale.y, 0.001, trimAlpha * 1.4);
      if (outgoingRim.group.scale.y <= 0.025) {
        root.remove(outgoingRim.group);
        outgoingRim.dispose();
        outgoingRim = null;
      }
    }

    const isSpring = activeTheme === 'spring';
    const crownAlpha = 1 - Math.exp(-2.2 * dt);
    for (const tc of treeCrowns) {
      const targetBlossom = isSpring ? 1 : 0.001;
      const targetFrond = isSpring ? 0.001 : 1;
      if (Math.abs(tc.blossomGroup.scale.x - targetBlossom) > 0.005) {
        const s = THREE.MathUtils.lerp(tc.blossomGroup.scale.x, targetBlossom, crownAlpha);
        tc.blossomGroup.scale.setScalar(s);
        tc.blossomGroup.visible = s > 0.02;
      } else {
        tc.blossomGroup.scale.setScalar(targetBlossom);
        tc.blossomGroup.visible = isSpring;
      }
      if (Math.abs(tc.frondGroup.scale.x - targetFrond) > 0.005) {
        const s = THREE.MathUtils.lerp(tc.frondGroup.scale.x, targetFrond, crownAlpha);
        tc.frondGroup.scale.setScalar(s);
        tc.frondGroup.visible = s > 0.02;
      } else {
        tc.frondGroup.scale.setScalar(targetFrond);
        tc.frondGroup.visible = !isSpring;
      }
    }
  };

  return {
    root,
    wildHaloInst,
    wildHaloPositions,
    trapMarkers,
    animatedSnakes,
    snakeByFromTile,
    ladderByFromTile,
    palms,
    cloudInst,
    cloudBases,
    foamRing,
    get oceanTex() {
      return currentOceanTex;
    },
    transitionToTheme,
    updateThemeTransition,
    dispose: () => {
      currentRim.dispose();
      if (outgoingRim) outgoingRim.dispose();
      for (const tex of dynamicTextures) tex.dispose();
      for (const d of disposables) d.dispose();
    },
  };
}
