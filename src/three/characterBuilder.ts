import * as THREE from 'three';
import type { AvatarConfig, EmoteType, VictoryDanceType } from '../game/types';

export type CharacterAnimMode = 'idle' | 'walk' | 'climb' | 'slide' | 'eaten' | 'emote' | 'victory';

export interface CharacterRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  torsoPivot: THREE.Group;
  headPivot: THREE.Group;
  leftEyeGroup: THREE.Group;
  rightEyeGroup: THREE.Group;
  leftArm: THREE.Group;
  leftElbow: THREE.Group;
  rightArm: THREE.Group;
  rightElbow: THREE.Group;
  leftLeg: THREE.Group;
  leftKnee: THREE.Group;
  rightLeg: THREE.Group;
  rightKnee: THREE.Group;
  backAccessoryPivot: THREE.Group;
  shieldRing: THREE.Mesh;
  snakeWardRing: THREE.Mesh;
  leaderCrown: THREE.Group;
  shadowDisc: THREE.Mesh;
  emoteMode: EmoteType;
  victoryMode: VictoryDanceType;
  configKey: string;
}

function markShared<T extends THREE.BufferGeometry>(geo: T): T {
  geo.userData.sharedGeo = true;
  return geo;
}

function createTorsoLatheGeo(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.185, 0.01),
    new THREE.Vector2(0.212, 0.055),
    new THREE.Vector2(0.222, 0.145),
    new THREE.Vector2(0.214, 0.255),
    new THREE.Vector2(0.188, 0.345),
    new THREE.Vector2(0.142, 0.395),
    new THREE.Vector2(0.0, 0.402),
  ];
  return new THREE.LatheGeometry(pts, 24);
}

const SHARED_GEO = {
  head: markShared(new THREE.SphereGeometry(0.252, 28, 22)),
  eyeOval: markShared(new THREE.SphereGeometry(0.044, 16, 14)),
  eyeSparkle: markShared(new THREE.SphereGeometry(0.013, 8, 8)),
  eyeSparkleSmall: markShared(new THREE.SphereGeometry(0.0075, 6, 6)),
  cheek: markShared(new THREE.SphereGeometry(0.046, 12, 10)),
  smile: markShared(new THREE.TorusGeometry(0.038, 0.0085, 8, 18, Math.PI * 0.78)),
  torso: markShared(createTorsoLatheGeo()),
  pelvis: markShared(new THREE.SphereGeometry(0.205, 20, 12)),
  collar: markShared(new THREE.TorusGeometry(0.138, 0.028, 10, 22)),
  neck: markShared(new THREE.CylinderGeometry(0.112, 0.125, 0.11, 16)),
  belt: markShared(new THREE.CylinderGeometry(0.22, 0.22, 0.068, 24)),
  beltLoop: markShared(new THREE.BoxGeometry(0.028, 0.082, 0.026)),
  buckleOuter: markShared(new THREE.BoxGeometry(0.095, 0.084, 0.026)),
  buckleInner: markShared(new THREE.BoxGeometry(0.055, 0.048, 0.03)),
  jointBall: markShared(new THREE.SphereGeometry(0.058, 12, 10)),
  pauldron: markShared(new THREE.SphereGeometry(0.09, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56)),
  pauldronCap: markShared(new THREE.CylinderGeometry(0.028, 0.028, 0.016, 12)),
  upperArm: markShared(new THREE.CylinderGeometry(0.056, 0.053, 0.135, 14)),
  forearm: markShared(new THREE.CylinderGeometry(0.057, 0.051, 0.125, 14)),
  wristCuff: markShared(new THREE.TorusGeometry(0.052, 0.012, 8, 16)),
  palm: markShared(new THREE.SphereGeometry(0.045, 12, 10)),
  thumb: markShared(new THREE.CapsuleGeometry(0.015, 0.025, 4, 8)),
  finger: markShared(new THREE.CapsuleGeometry(0.013, 0.028, 4, 8)),
  thigh: markShared(new THREE.CylinderGeometry(0.068, 0.062, 0.135, 14)),
  shin: markShared(new THREE.CylinderGeometry(0.064, 0.058, 0.13, 14)),
  kneeGuard: markShared(new THREE.CylinderGeometry(0.068, 0.066, 0.05, 14, 1, false, -0.8, 1.6)),
  sneakerSole: markShared(new THREE.BoxGeometry(0.146, 0.042, 0.232)),
  sneakerTread: markShared(new THREE.BoxGeometry(0.012, 0.018, 0.022)),
  sneakerUpper: markShared(new THREE.BoxGeometry(0.134, 0.066, 0.165)),
  sneakerToe: markShared(new THREE.SphereGeometry(0.067, 14, 10)),
  sneakerCollar: markShared(new THREE.CylinderGeometry(0.063, 0.068, 0.056, 14)),
  sneakerStrap: markShared(new THREE.BoxGeometry(0.09, 0.014, 0.018)),
  helmetDome: markShared(new THREE.SphereGeometry(0.276, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.49)),
  helmetBack: markShared(new THREE.CylinderGeometry(0.268, 0.26, 0.15, 24, 1, false, Math.PI * 0.56, Math.PI * 0.88)),
  helmetEarOuter: markShared(new THREE.CylinderGeometry(0.072, 0.072, 0.032, 18)),
  helmetEarInner: markShared(new THREE.CylinderGeometry(0.044, 0.044, 0.038, 16)),
  helmetSpike: markShared(new THREE.ConeGeometry(0.028, 0.066, 12)),
  helmetRivet: markShared(new THREE.SphereGeometry(0.012, 8, 8)),
  hatBrim: markShared(new THREE.CylinderGeometry(0.32, 0.32, 0.034, 22)),
  crownBand: markShared(new THREE.CylinderGeometry(0.19, 0.17, 0.11, 16)),
  cone: markShared(new THREE.ConeGeometry(0.22, 0.38, 18)),
  ring: markShared(new THREE.TorusGeometry(0.42, 0.035, 8, 28)),
  shadow: markShared(new THREE.CircleGeometry(0.36, 22)),
};

export function getAvatarConfigKey(avatar: AvatarConfig): string {
  return JSON.stringify(avatar);
}

export function disposeCharacterRig(rig: CharacterRig): void {
  const mats = new Set<THREE.Material>();
  rig.root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      if (obj.geometry && !obj.geometry.userData?.sharedGeo) {
        obj.geometry.dispose();
      }
      if (Array.isArray(obj.material)) {
        obj.material.forEach((m) => mats.add(m));
      } else if (obj.material) {
        mats.add(obj.material);
      }
    }
  });
  mats.forEach((m) => m.dispose());
}

export function buildCharacterRig(
  avatar: AvatarConfig,
  shadowTexture: THREE.Texture,
  castShadow = true
): CharacterRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const baseColor = new THREE.Color(avatar.outfitColor || '#38BDF8');
  const accentColor = baseColor.clone().offsetHSL(0, 0.06, -0.15);
  const lightTrimColor = baseColor.clone().lerp(new THREE.Color('#FFFFFF'), 0.35);

  const skinMat = new THREE.MeshPhysicalMaterial({
    color: avatar.skinTone,
    roughness: 0.48,
    metalness: 0.0,
    clearcoat: 0.08,
    clearcoatRoughness: 0.55,
  });
  const cheekColor = new THREE.Color(avatar.skinTone).lerp(new THREE.Color('#FB7185'), 0.38);
  const cheekMat = new THREE.MeshStandardMaterial({
    color: cheekColor,
    roughness: 0.68,
    metalness: 0.0,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: avatar.hairColor,
    roughness: 0.48,
    metalness: 0.05,
  });
  const outfitMat = new THREE.MeshPhysicalMaterial({
    color: baseColor,
    roughness: 0.44,
    metalness: 0.06,
    clearcoat: 0.14,
    clearcoatRoughness: 0.38,
  });
  const outfitAccentMat = new THREE.MeshPhysicalMaterial({
    color: accentColor,
    roughness: 0.42,
    metalness: 0.12,
    clearcoat: 0.14,
    clearcoatRoughness: 0.38,
  });
  const lightArmorMat = new THREE.MeshPhysicalMaterial({
    color: lightTrimColor,
    roughness: 0.38,
    metalness: 0.08,
    clearcoat: 0.16,
    clearcoatRoughness: 0.35,
  });
  const jointMat = new THREE.MeshStandardMaterial({
    color: avatar.outfit === 'royal' ? '#78350F' : avatar.outfit === 'astronaut' ? '#334155' : '#1E293B',
    roughness: 0.5,
    metalness: 0.22,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: avatar.outfit === 'royal' ? '#FACC15' : '#94A3B8',
    roughness: 0.24,
    metalness: 0.82,
  });
  const sneakerWhiteMat = new THREE.MeshPhysicalMaterial({
    color: '#F8FAFC',
    roughness: 0.34,
    metalness: 0.04,
    clearcoat: 0.15,
    clearcoatRoughness: 0.4,
  });
  const sneakerSoleMat = new THREE.MeshStandardMaterial({
    color: '#CBD5E1',
    roughness: 0.65,
    metalness: 0.06,
  });
  const shoeAccentMat = new THREE.MeshStandardMaterial({
    color:
      avatar.shoes === 'rocket_boots'
        ? '#EF4444'
        : avatar.shoes === 'boots'
        ? '#78350F'
        : avatar.shoes === 'loafers'
        ? '#1E293B'
        : '#E2E8F0',
    roughness: 0.36,
    metalness: avatar.shoes === 'rocket_boots' ? 0.55 : 0.1,
  });

  // Ground contact shadow disc
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTexture,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  const shadowDisc = new THREE.Mesh(SHARED_GEO.shadow, shadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.015;
  root.add(shadowDisc);

  // Articulated Legs + Chunky Sculpted Shoes
  const buildLeg = (xSign: number) => {
    const hipGroup = new THREE.Group();
    hipGroup.position.set(xSign * 0.115, 0.42, 0);

    const thighMat = avatar.outfit === 'mecha' || avatar.outfit === 'tracksuit' ? outfitAccentMat : jointMat;
    const thigh = new THREE.Mesh(SHARED_GEO.thigh, thighMat);
    thigh.position.y = -0.075;
    thigh.castShadow = castShadow;
    hipGroup.add(thigh);

    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.15, 0);
    hipGroup.add(kneePivot);

    const kneeBall = new THREE.Mesh(SHARED_GEO.jointBall, jointMat);
    kneeBall.scale.set(0.95, 0.88, 0.95);
    kneePivot.add(kneeBall);

    if (avatar.outfit === 'mecha' || avatar.outfit === 'astronaut' || avatar.outfit === 'royal') {
      const kneeGuard = new THREE.Mesh(
        SHARED_GEO.kneeGuard,
        avatar.outfit === 'royal' ? metalMat : outfitMat
      );
      kneeGuard.position.set(0, -0.015, 0.004);
      kneePivot.add(kneeGuard);
    }

    const shin = new THREE.Mesh(SHARED_GEO.shin, thighMat);
    shin.position.y = -0.078;
    shin.castShadow = castShadow;
    kneePivot.add(shin);

    const ankleCollar = new THREE.Mesh(SHARED_GEO.wristCuff, jointMat);
    ankleCollar.rotation.x = Math.PI / 2;
    ankleCollar.scale.setScalar(1.18);
    ankleCollar.position.y = -0.148;
    kneePivot.add(ankleCollar);

    // Sculpted Shoe Group (sole bottom sits cleanly at y = 0.001 in root space)
    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, -0.215, 0.025);
    kneePivot.add(shoeGroup);

    const isSneaker = avatar.shoes === 'sneakers';
    const upperMat = isSneaker ? sneakerWhiteMat : shoeAccentMat;
    const soleMat = isSneaker ? sneakerSoleMat : jointMat;

    const sole = new THREE.Mesh(SHARED_GEO.sneakerSole, soleMat);
    sole.position.set(0, -0.032, 0);
    sole.castShadow = castShadow;
    shoeGroup.add(sole);

    // Subtle side tread grooves along bottom sole
    const treadMat = new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.7 });
    for (const tz of [-0.058, 0.0, 0.058]) {
      const tread = new THREE.Mesh(SHARED_GEO.sneakerTread, treadMat);
      tread.position.set(xSign * 0.071, -0.044, tz);
      shoeGroup.add(tread);
    }

    const upper = new THREE.Mesh(SHARED_GEO.sneakerUpper, upperMat);
    upper.position.set(0, 0.018, -0.022);
    upper.castShadow = castShadow;
    shoeGroup.add(upper);

    const toeCap = new THREE.Mesh(SHARED_GEO.sneakerToe, upperMat);
    toeCap.scale.set(1.0, 0.72, 1.15);
    toeCap.position.set(0, 0.014, 0.058);
    toeCap.castShadow = castShadow;
    shoeGroup.add(toeCap);

    const shoeCollar = new THREE.Mesh(SHARED_GEO.sneakerCollar, upperMat);
    shoeCollar.position.set(0, 0.056, -0.042);
    shoeGroup.add(shoeCollar);

    if (isSneaker || avatar.shoes === 'boots') {
      for (const lz of [0.008, 0.042]) {
        const strap = new THREE.Mesh(SHARED_GEO.sneakerStrap, isSneaker ? sneakerSoleMat : metalMat);
        strap.position.set(0, 0.052 - lz * 0.1, lz);
        shoeGroup.add(strap);
      }
    }

    if (avatar.shoes === 'rocket_boots') {
      const jet = new THREE.Mesh(
        new THREE.CylinderGeometry(0.038, 0.055, 0.09, 10),
        new THREE.MeshStandardMaterial({
          color: '#38BDF8',
          emissive: '#0284C7',
          emissiveIntensity: 0.9,
          roughness: 0.2,
          metalness: 0.65,
        })
      );
      jet.position.set(0, 0.005, -0.125);
      jet.rotation.x = 0.25;
      shoeGroup.add(jet);
    }

    return { hipGroup, kneePivot };
  };

  const leftLegBuilt = buildLeg(-1);
  const rightLegBuilt = buildLeg(1);
  const leftLeg = leftLegBuilt.hipGroup;
  const leftKnee = leftLegBuilt.kneePivot;
  const rightLeg = rightLegBuilt.hipGroup;
  const rightKnee = rightLegBuilt.kneePivot;
  bodyPivot.add(leftLeg, rightLeg);

  // Torso Pivot (allows upper body lean, squash, twist independently of hips)
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.42, 0);
  bodyPivot.add(torsoPivot);

  const pelvis = new THREE.Mesh(SHARED_GEO.pelvis, outfitMat);
  pelvis.scale.set(1.04, 0.62, 0.94);
  pelvis.position.y = 0.025;
  pelvis.castShadow = castShadow;
  torsoPivot.add(pelvis);

  const torso = new THREE.Mesh(SHARED_GEO.torso, outfitMat);
  torso.castShadow = castShadow;
  torsoPivot.add(torso);

  // Waist Belt + Loops + Metallic Buckle (signature vinyl toy detail)
  const belt = new THREE.Mesh(SHARED_GEO.belt, jointMat);
  belt.position.y = 0.075;
  torsoPivot.add(belt);

  for (const ang of [-0.42, 0.42, Math.PI - 0.55, Math.PI + 0.55]) {
    const loop = new THREE.Mesh(SHARED_GEO.beltLoop, jointMat);
    loop.position.set(Math.sin(ang) * 0.218, 0.075, Math.cos(ang) * 0.218);
    loop.rotation.y = ang;
    torsoPivot.add(loop);
  }

  const buckleOuter = new THREE.Mesh(SHARED_GEO.buckleOuter, metalMat);
  buckleOuter.position.set(0, 0.075, 0.218);
  const buckleInner = new THREE.Mesh(SHARED_GEO.buckleInner, jointMat);
  buckleInner.position.set(0, 0.075, 0.22);
  torsoPivot.add(buckleOuter, buckleInner);

  // Dark Neck Collar & Smooth Neck
  const collar = new THREE.Mesh(SHARED_GEO.collar, jointMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.402;
  torsoPivot.add(collar);

  const neck = new THREE.Mesh(SHARED_GEO.neck, skinMat);
  neck.position.y = 0.445;
  torsoPivot.add(neck);

  // Outfit-specific sculpted torso plates & trims
  if (avatar.outfit === 'mecha') {
    const chestShell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.222, 0.224, 0.165, 22, 1, false, -0.78, 1.56),
      lightArmorMat
    );
    chestShell.position.set(0, 0.258, 0.004);
    const chestSeamRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.224, 0.007, 6, 22, 1.65),
      outfitAccentMat
    );
    chestSeamRing.rotation.x = Math.PI / 2;
    chestSeamRing.rotation.z = -0.825 + Math.PI / 2;
    chestSeamRing.position.set(0, 0.175, 0.004);
    const backShell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.222, 0.18, 18, 1, false, Math.PI - 0.65, 1.3),
      outfitAccentMat
    );
    backShell.position.set(0, 0.245, -0.004);
    torsoPivot.add(chestShell, chestSeamRing, backShell);
  } else if (avatar.outfit === 'tracksuit') {
    for (const xSign of [-1, 1]) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.28, 0.02), sneakerWhiteMat);
      stripe.position.set(xSign * 0.09, 0.24, 0.205);
      torsoPivot.add(stripe);
    }
    const zip = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.29, 0.02), metalMat);
    zip.position.set(0, 0.24, 0.21);
    torsoPivot.add(zip);
  } else if (avatar.outfit === 'wizard') {
    const robe = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.34, 20, 1, true), outfitMat);
    robe.position.y = -0.09;
    robe.castShadow = castShadow;
    const starCrest = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), new THREE.MeshStandardMaterial({
      color: '#FDE047',
      emissive: '#CA8A04',
      emissiveIntensity: 0.35,
      metalness: 0.8,
      roughness: 0.2,
    }));
    starCrest.position.set(0, 0.24, 0.215);
    torsoPivot.add(robe, starCrest);
  } else if (avatar.outfit === 'royal') {
    const crest = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 0.025, 16),
      new THREE.MeshStandardMaterial({ color: '#FDE047', metalness: 0.85, roughness: 0.2 })
    );
    crest.rotation.x = Math.PI / 2;
    crest.position.set(0, 0.26, 0.212);
    const chestTrim = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.045, 0.03), metalMat);
    chestTrim.position.set(0, 0.34, 0.195);
    torsoPivot.add(crest, chestTrim);
  } else if (avatar.outfit === 'astronaut') {
    const chestPack = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.15, 0.065), sneakerWhiteMat);
    chestPack.position.set(0, 0.25, 0.195);
    const screen = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.06, 0.018),
      new THREE.MeshStandardMaterial({ color: '#38BDF8', emissive: '#0284C7', emissiveIntensity: 0.6 })
    );
    screen.position.set(0, 0.265, 0.225);
    torsoPivot.add(chestPack, screen);
  } else if (avatar.outfit === 'pirate') {
    const sash = new THREE.Mesh(
      new THREE.TorusGeometry(0.21, 0.03, 8, 20),
      new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.4 })
    );
    sash.rotation.x = Math.PI / 2.2;
    sash.position.y = 0.16;
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.34, 0.025), jointMat);
    strap.position.set(0, 0.24, 0.205);
    strap.rotation.z = 0.62;
    torsoPivot.add(sash, strap);
  } else {
    // Explorer vest panels
    for (const xSign of [-1, 1]) {
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.1, 0.025), outfitAccentMat);
      pocket.position.set(xSign * 0.085, 0.22, 0.205);
      torsoPivot.add(pocket);
    }
  }

  // Articulated Arms (Shoulder Pauldron -> Upper Arm -> Elbow Joint -> Forearm -> Sculpted Hand)
  const buildArm = (xSign: number) => {
    const armGroup = new THREE.Group();
    armGroup.position.set(xSign * 0.252, 0.335, 0);

    const shoulderBall = new THREE.Mesh(SHARED_GEO.jointBall, jointMat);
    shoulderBall.scale.setScalar(0.95);
    armGroup.add(shoulderBall);

    const pauldron = new THREE.Mesh(SHARED_GEO.pauldron, outfitMat);
    pauldron.position.set(xSign * 0.015, 0.022, 0);
    pauldron.rotation.z = -xSign * 0.45;
    pauldron.castShadow = castShadow;
    armGroup.add(pauldron);

    const pauldronCap = new THREE.Mesh(SHARED_GEO.pauldronCap, lightArmorMat);
    pauldronCap.position.set(xSign * 0.088, 0.045, 0);
    pauldronCap.rotation.z = -xSign * 1.15;
    armGroup.add(pauldronCap);

    const upperArm = new THREE.Mesh(SHARED_GEO.upperArm, outfitMat);
    upperArm.position.y = -0.072;
    upperArm.castShadow = castShadow;
    armGroup.add(upperArm);

    const elbowPivot = new THREE.Group();
    elbowPivot.position.set(0, -0.145, 0);
    armGroup.add(elbowPivot);

    const elbowBall = new THREE.Mesh(SHARED_GEO.jointBall, jointMat);
    elbowBall.scale.setScalar(0.86);
    elbowPivot.add(elbowBall);

    const forearm = new THREE.Mesh(SHARED_GEO.forearm, outfitMat);
    forearm.position.y = -0.07;
    forearm.castShadow = castShadow;
    elbowPivot.add(forearm);

    const wristCuff = new THREE.Mesh(SHARED_GEO.wristCuff, outfitAccentMat);
    wristCuff.rotation.x = Math.PI / 2;
    wristCuff.position.y = -0.132;
    elbowPivot.add(wristCuff);

    // Sculpted 4-fingered toy hand
    const handGroup = new THREE.Group();
    handGroup.position.set(0, -0.18, 0.01);
    elbowPivot.add(handGroup);

    const palm = new THREE.Mesh(SHARED_GEO.palm, skinMat);
    palm.scale.set(0.88, 0.92, 0.78);
    handGroup.add(palm);

    const thumb = new THREE.Mesh(SHARED_GEO.thumb, skinMat);
    thumb.position.set(-xSign * 0.036, -0.008, 0.024);
    thumb.rotation.set(0.4, 0, xSign * 0.55);
    handGroup.add(thumb);

    for (let f = -1; f <= 1; f++) {
      const finger = new THREE.Mesh(SHARED_GEO.finger, skinMat);
      finger.position.set(xSign * 0.008 + f * 0.016, -0.042, 0.016 - Math.abs(f) * 0.006);
      finger.rotation.x = 0.28;
      finger.rotation.z = -xSign * 0.14;
      handGroup.add(finger);
    }

    return { armGroup, elbowPivot };
  };

  const leftArmBuilt = buildArm(-1);
  const rightArmBuilt = buildArm(1);
  const leftArm = leftArmBuilt.armGroup;
  const leftElbow = leftArmBuilt.elbowPivot;
  const rightArm = rightArmBuilt.armGroup;
  const rightElbow = rightArmBuilt.elbowPivot;
  torsoPivot.add(leftArm, rightArm);

  // Back Accessories (pivot allows gentle secondary bobbing/fluttering)
  const backAccessoryPivot = new THREE.Group();
  backAccessoryPivot.position.set(0, 0.22, -0.205);
  torsoPivot.add(backAccessoryPivot);

  if (avatar.accessory === 'backpack') {
    const packMat = new THREE.MeshStandardMaterial({ color: '#D97706', roughness: 0.6 });
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.28, 0.13), packMat);
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.09, 0.14), new THREE.MeshStandardMaterial({ color: '#B45309', roughness: 0.65 }));
    flap.position.y = 0.1;
    backAccessoryPivot.add(pack, flap);
  } else if (avatar.accessory === 'cape') {
    const cape = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.48, 0.035),
      new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.55, side: THREE.DoubleSide })
    );
    cape.position.set(0, -0.08, -0.02);
    cape.rotation.x = 0.14;
    backAccessoryPivot.add(cape);
  } else if (avatar.accessory === 'scarf') {
    const scarfMat = new THREE.MeshStandardMaterial({ color: '#F43F5E', roughness: 0.65 });
    const collarWrap = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.048, 10, 18), scarfMat);
    collarWrap.rotation.x = Math.PI / 2;
    collarWrap.position.y = 0.18;
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.26, 0.04), scarfMat);
    tail.position.set(0.09, 0.05, -0.01);
    tail.rotation.x = 0.22;
    backAccessoryPivot.add(collarWrap, tail);
  } else if (avatar.accessory === 'wings') {
    const wingMat = new THREE.MeshPhysicalMaterial({
      color: '#F8FAFC',
      emissive: '#38BDF8',
      emissiveIntensity: 0.25,
      roughness: 0.25,
      metalness: 0.15,
      clearcoat: 0.35,
    });
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.028), wingMat);
    wingL.position.set(-0.21, 0.05, -0.02);
    wingL.rotation.set(0.12, -0.38, 0.26);
    const wingR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.028), wingMat);
    wingR.position.set(0.21, 0.05, -0.02);
    wingR.rotation.set(0.12, 0.38, -0.26);
    backAccessoryPivot.add(wingL, wingR);
  }

  // Head & Expressive Vinyl Toy Face
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.57, 0);
  torsoPivot.add(headPivot);

  const head = new THREE.Mesh(SHARED_GEO.head, skinMat);
  head.scale.set(1.07, 0.95, 1.02);
  head.position.y = 0.07;
  head.castShadow = castShadow;
  headPivot.add(head);

  // Glossy Dark Oval Eyes with Crisp White Catchlights + Blink Group
  const eyeMat = new THREE.MeshPhysicalMaterial({
    color: '#090D16',
    roughness: 0.06,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });
  const sparkleMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });

  const buildEye = (xSign: number) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(xSign * 0.094, 0.055, 0.246);
    eyeGroup.rotation.y = xSign * 0.15;

    const oval = new THREE.Mesh(SHARED_GEO.eyeOval, eyeMat);
    oval.scale.set(0.84, 1.24, 0.62);
    eyeGroup.add(oval);

    const catchlightMain = new THREE.Mesh(SHARED_GEO.eyeSparkle, sparkleMat);
    catchlightMain.position.set(-0.012, 0.018, 0.024);
    eyeGroup.add(catchlightMain);

    const catchlightSub = new THREE.Mesh(SHARED_GEO.eyeSparkleSmall, sparkleMat);
    catchlightSub.position.set(0.011, -0.015, 0.022);
    eyeGroup.add(catchlightSub);

    return eyeGroup;
  };

  const leftEyeGroup = buildEye(-1);
  const rightEyeGroup = buildEye(1);
  headPivot.add(leftEyeGroup, rightEyeGroup);

  // Soft Rosy Blush Cheeks
  for (const xSign of [-1, 1]) {
    const cheek = new THREE.Mesh(SHARED_GEO.cheek, cheekMat);
    cheek.scale.set(1.2, 0.72, 0.22);
    cheek.position.set(xSign * 0.148, 0.008, 0.214);
    cheek.rotation.y = xSign * 0.44;
    headPivot.add(cheek);
  }

  // Cute Curved Smile
  const smileMat = new THREE.MeshStandardMaterial({ color: '#432818', roughness: 0.4 });
  const smile = new THREE.Mesh(SHARED_GEO.smile, smileMat);
  smile.position.set(0, 0.018, 0.252);
  smile.rotation.z = Math.PI * 1.11;
  headPivot.add(smile);

  // Hairstyle (suppressed at the crown when wearing a full helmet so nothing clips awkwardly)
  const fullHelmetOn = avatar.hat === 'helmet';
  if (!fullHelmetOn) {
    if (avatar.hairstyle === 'spiky') {
      for (let i = 0; i < 6; i++) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.17, 10), hairMat);
        const ang = (i / 6) * Math.PI * 2;
        spike.position.set(Math.cos(ang) * 0.115, 0.285, Math.sin(ang) * 0.115);
        spike.rotation.z = -Math.cos(ang) * 0.45;
        spike.rotation.x = Math.sin(ang) * 0.45;
        headPivot.add(spike);
      }
    } else if (avatar.hairstyle === 'mohawk') {
      for (let i = -2; i <= 2; i++) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.15, 0.095), hairMat);
        fin.position.set(0, 0.29 + (2 - Math.abs(i)) * 0.02, i * 0.08);
        headPivot.add(fin);
      }
    } else if (avatar.hairstyle === 'bob') {
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.268, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
        hairMat
      );
      cap.scale.set(1.07, 0.96, 1.03);
      cap.position.y = 0.085;
      headPivot.add(cap);
    } else if (avatar.hairstyle === 'ponytail') {
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.26, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
        hairMat
      );
      cap.scale.set(1.07, 0.96, 1.03);
      cap.position.y = 0.09;
      const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.2, 8, 10), hairMat);
      tail.position.set(0, 0.04, -0.27);
      tail.rotation.x = -0.35;
      headPivot.add(cap, tail);
    } else if (avatar.hairstyle === 'curly') {
      for (let i = 0; i < 9; i++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 12), hairMat);
        const ang = (i / 9) * Math.PI * 2;
        puff.position.set(Math.cos(ang) * 0.165, 0.21 + (i % 2) * 0.055, Math.sin(ang) * 0.165);
        headPivot.add(puff);
      }
    } else if (avatar.hairstyle === 'crown_cut') {
      const crest = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.11, 20), hairMat);
      crest.position.y = 0.245;
      headPivot.add(crest);
    }
  } else if (avatar.hairstyle === 'ponytail') {
    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.18, 8, 10), hairMat);
    tail.position.set(0, 0.02, -0.285);
    tail.rotation.x = -0.4;
    headPivot.add(tail);
  }

  // Hats & Helmets
  if (avatar.hat === 'helmet') {
    const helmetGroup = new THREE.Group();
    helmetGroup.position.set(0, 0.128, -0.01);
    headPivot.add(helmetGroup);

    const dome = new THREE.Mesh(SHARED_GEO.helmetDome, outfitMat);
    dome.scale.set(1.08, 0.96, 1.04);
    dome.castShadow = castShadow;
    helmetGroup.add(dome);

    const backWrap = new THREE.Mesh(SHARED_GEO.helmetBack, outfitMat);
    backWrap.scale.set(1.08, 1.0, 1.04);
    backWrap.position.y = -0.065;
    helmetGroup.add(backWrap);

    // Curved darker brow rim positioned high above the eyes so face is wide open
    const browRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.268, 0.02, 10, 24, Math.PI * 0.84),
      outfitAccentMat
    );
    browRim.position.set(0, 0.012, 0.018);
    browRim.rotation.x = Math.PI / 2 - 0.12;
    browRim.rotation.z = -Math.PI * 0.08;
    helmetGroup.add(browRim);

    // Raised crest ridge from brow over crown
    const ridge = new THREE.Mesh(
      new THREE.TorusGeometry(0.276, 0.014, 8, 22, Math.PI * 0.88),
      outfitAccentMat
    );
    ridge.rotation.y = Math.PI / 2;
    ridge.rotation.z = 0.14;
    helmetGroup.add(ridge);

    // Cute rivets flanking the center crest & forehead
    const rivetCoords: Array<[number, number, number]> = [
      [-0.045, 0.08, 0.258],
      [0.045, 0.08, 0.258],
      [-0.055, 0.19, 0.19],
      [0.055, 0.19, 0.19],
      [-0.055, 0.25, 0.06],
      [0.055, 0.25, 0.06],
    ];
    for (const [rx, ry, rz] of rivetCoords) {
      const rivet = new THREE.Mesh(SHARED_GEO.helmetRivet, outfitAccentMat);
      rivet.position.set(rx, ry, rz);
      helmetGroup.add(rivet);
    }

    // 4 cute top helmet spikes
    const spikeConfigs: Array<{ pos: [number, number, number]; rot: [number, number, number] }> = [
      { pos: [-0.075, 0.252, 0.095], rot: [0.35, 0, 0.26] },
      { pos: [0.075, 0.252, 0.095], rot: [0.35, 0, -0.26] },
      { pos: [-0.065, 0.272, -0.055], rot: [-0.22, 0, 0.22] },
      { pos: [0.065, 0.272, -0.055], rot: [-0.22, 0, -0.22] },
    ];
    for (const sc of spikeConfigs) {
      const sp = new THREE.Mesh(SHARED_GEO.helmetSpike, outfitAccentMat);
      sp.position.set(...sc.pos);
      sp.rotation.set(...sc.rot);
      helmetGroup.add(sp);
    }

    // Circular Ear-Pods on left & right sides
    for (const xSign of [-1, 1]) {
      const earOuter = new THREE.Mesh(SHARED_GEO.helmetEarOuter, outfitAccentMat);
      earOuter.rotation.z = Math.PI / 2;
      earOuter.position.set(xSign * 0.285, -0.055, 0.01);
      const earInner = new THREE.Mesh(SHARED_GEO.helmetEarInner, jointMat);
      earInner.rotation.z = Math.PI / 2;
      earInner.position.set(xSign * 0.289, -0.055, 0.01);
      helmetGroup.add(earOuter, earInner);
    }
  } else if (avatar.hat === 'cap') {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.265, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
      outfitMat
    );
    dome.scale.set(1.07, 0.96, 1.04);
    dome.position.y = 0.12;
    const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.025, 16, 1, false, -Math.PI * 0.35, Math.PI * 0.7), outfitAccentMat);
    visor.position.set(0, 0.15, 0.16);
    const button = new THREE.Mesh(SHARED_GEO.helmetRivet, outfitAccentMat);
    button.scale.setScalar(1.4);
    button.position.set(0, 0.375, 0);
    headPivot.add(dome, visor, button);
  } else if (avatar.hat === 'crown') {
    const goldMat = new THREE.MeshStandardMaterial({ color: '#FACC15', metalness: 0.85, roughness: 0.2 });
    const band = new THREE.Mesh(SHARED_GEO.crownBand, goldMat);
    band.position.y = 0.315;
    headPivot.add(band);
    for (let i = 0; i < 5; i++) {
      const pt = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.1, 8), goldMat);
      const ang = (i / 5) * Math.PI * 2;
      pt.position.set(Math.cos(ang) * 0.16, 0.405, Math.sin(ang) * 0.16);
      headPivot.add(pt);
    }
  } else if (avatar.hat === 'tophat') {
    const blackMat = new THREE.MeshPhysicalMaterial({ color: '#0F172A', roughness: 0.38, clearcoat: 0.25 });
    const brim = new THREE.Mesh(SHARED_GEO.hatBrim, blackMat);
    brim.position.y = 0.275;
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.2, 0.28, 20), blackMat);
    cyl.position.y = 0.415;
    const ribbon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.202, 0.202, 0.05, 20),
      new THREE.MeshStandardMaterial({ color: '#EF4444', roughness: 0.4 })
    );
    ribbon.position.y = 0.325;
    headPivot.add(brim, cyl, ribbon);
  } else if (avatar.hat === 'headband') {
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.258, 0.032, 10, 24),
      new THREE.MeshStandardMaterial({ color: '#EF4444', roughness: 0.5 })
    );
    band.rotation.x = Math.PI / 2;
    band.scale.set(1.06, 1.02, 1.0);
    band.position.y = 0.175;
    headPivot.add(band);
  } else if (avatar.hat === 'wizard_hat') {
    const wizMat = new THREE.MeshStandardMaterial({ color: '#4338CA', roughness: 0.5 });
    const brim = new THREE.Mesh(SHARED_GEO.hatBrim, wizMat);
    brim.position.y = 0.275;
    const cone = new THREE.Mesh(SHARED_GEO.cone, wizMat);
    cone.position.y = 0.465;
    cone.rotation.z = -0.1;
    const wizBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.2, 0.05, 18),
      new THREE.MeshStandardMaterial({ color: '#FACC15', metalness: 0.7, roughness: 0.25 })
    );
    wizBand.position.y = 0.31;
    headPivot.add(brim, cone, wizBand);
  }

  // Glasses & Visors
  if (avatar.glasses !== 'none') {
    const frameMat = new THREE.MeshStandardMaterial({
      color: avatar.glasses === 'monocle' ? '#FBBF24' : '#0F172A',
      metalness: 0.72,
      roughness: 0.24,
    });
    if (avatar.glasses === 'visor') {
      const visor = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.095, 0.055),
        new THREE.MeshPhysicalMaterial({
          color: '#38BDF8',
          emissive: '#0284C7',
          emissiveIntensity: 0.45,
          roughness: 0.1,
          metalness: 0.85,
          clearcoat: 0.9,
        })
      );
      visor.position.set(0, 0.072, 0.252);
      headPivot.add(visor);
    } else if (avatar.glasses === 'monocle') {
      const lens = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.013, 8, 18), frameMat);
      lens.position.set(0.095, 0.07, 0.258);
      headPivot.add(lens);
    } else {
      const lensMat = new THREE.MeshPhysicalMaterial({
        color: avatar.glasses === 'shades' ? '#09090B' : '#BAE6FD',
        roughness: 0.12,
        metalness: 0.5,
        clearcoat: 0.8,
      });
      for (const xSign of [-1, 1]) {
        const rim = new THREE.Mesh(
          avatar.glasses === 'shades'
            ? new THREE.BoxGeometry(0.125, 0.088, 0.028)
            : new THREE.TorusGeometry(0.06, 0.012, 8, 18),
          avatar.glasses === 'shades' ? lensMat : frameMat
        );
        rim.position.set(xSign * 0.094, 0.07, 0.258);
        headPivot.add(rim);
      }
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.016, 0.02), frameMat);
      bridge.position.set(0, 0.074, 0.258);
      headPivot.add(bridge);
    }
  }

  // Shield indicator rings (visible when player has Golden Shield or Snake Protection)
  const shieldRing = new THREE.Mesh(
    SHARED_GEO.ring,
    new THREE.MeshStandardMaterial({
      color: '#FACC15',
      emissive: '#F59E0B',
      emissiveIntensity: 0.7,
      roughness: 0.2,
      metalness: 0.85,
    })
  );
  shieldRing.rotation.x = Math.PI / 2;
  shieldRing.position.y = 0.58;
  shieldRing.visible = false;
  root.add(shieldRing);

  const snakeWardRing = new THREE.Mesh(
    SHARED_GEO.ring,
    new THREE.MeshStandardMaterial({
      color: '#34D399',
      emissive: '#10B981',
      emissiveIntensity: 0.6,
      roughness: 0.25,
      metalness: 0.65,
    })
  );
  snakeWardRing.rotation.x = Math.PI / 2;
  snakeWardRing.position.y = 0.24;
  snakeWardRing.visible = false;
  root.add(snakeWardRing);

  // Floating 1st-Place Leader Crown above the player's head
  const leaderCrown = new THREE.Group();
  leaderCrown.position.set(0, 1.72, 0);
  leaderCrown.visible = false;
  const leaderGoldMat = new THREE.MeshStandardMaterial({
    color: '#FACC15',
    emissive: '#D97706',
    emissiveIntensity: 0.42,
    metalness: 0.88,
    roughness: 0.18,
  });
  const crownRim = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.145, 0.085, 16), leaderGoldMat);
  leaderCrown.add(crownRim);
  for (let i = 0; i < 5; i++) {
    const pt = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.1, 8), leaderGoldMat);
    const ang = (i / 5) * Math.PI * 2;
    pt.position.set(Math.cos(ang) * 0.135, 0.085, Math.sin(ang) * 0.135);
    leaderCrown.add(pt);
  }
  const crownGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.048, 0),
    new THREE.MeshStandardMaterial({
      color: '#F43F5E',
      emissive: '#E11D48',
      emissiveIntensity: 0.65,
      roughness: 0.15,
      metalness: 0.35,
    })
  );
  crownGem.position.set(0, 0.13, 0);
  leaderCrown.add(crownGem);
  root.add(leaderCrown);

  return {
    root,
    bodyPivot,
    torsoPivot,
    headPivot,
    leftEyeGroup,
    rightEyeGroup,
    leftArm,
    leftElbow,
    rightArm,
    rightElbow,
    leftLeg,
    leftKnee,
    rightLeg,
    rightKnee,
    backAccessoryPivot,
    shieldRing,
    snakeWardRing,
    leaderCrown,
    shadowDisc,
    emoteMode: avatar.emote,
    victoryMode: avatar.victoryDance,
    configKey: getAvatarConfigKey(avatar),
  };
}

export function animateCharacterRig(
  rig: CharacterRig,
  mode: CharacterAnimMode,
  time: number,
  phaseOffset = 0
) {
  const t = time + phaseOffset;

  // Reset baseline transforms cleanly
  rig.bodyPivot.position.set(0, 0, 0);
  rig.bodyPivot.rotation.set(0, 0, 0);
  rig.bodyPivot.scale.set(1, 1, 1);
  rig.torsoPivot.position.set(0, 0.42, 0);
  rig.torsoPivot.rotation.set(0, 0, 0);
  rig.torsoPivot.scale.set(1, 1, 1);
  rig.headPivot.rotation.set(0, 0, 0);
  rig.leftArm.rotation.set(0, 0, 0);
  rig.leftElbow.rotation.set(0, 0, 0);
  rig.rightArm.rotation.set(0, 0, 0);
  rig.rightElbow.rotation.set(0, 0, 0);
  rig.leftLeg.rotation.set(0, 0, 0);
  rig.leftKnee.rotation.set(0, 0, 0);
  rig.rightLeg.rotation.set(0, 0, 0);
  rig.rightKnee.rotation.set(0, 0, 0);
  rig.backAccessoryPivot.rotation.set(0, 0, 0);

  // Natural periodic eye blinking
  const blinkCycle = (t * 0.32 + phaseOffset * 0.19) % 1;
  let eyeScaleY = 1;
  if (blinkCycle > 0.955) {
    const p = (blinkCycle - 0.955) / 0.045;
    eyeScaleY = Math.max(0.08, Math.abs(Math.cos(p * Math.PI)));
  }
  rig.leftEyeGroup.scale.set(1, eyeScaleY, 1);
  rig.rightEyeGroup.scale.set(1, eyeScaleY, 1);

  if (rig.shieldRing.visible) {
    rig.shieldRing.rotation.z = t * 1.8;
    rig.shieldRing.position.y = 0.58 + Math.sin(t * 3) * 0.06;
  }
  if (rig.snakeWardRing.visible) {
    rig.snakeWardRing.rotation.z = -t * 1.4;
  }
  if (rig.leaderCrown.visible) {
    rig.leaderCrown.rotation.y = t * 1.5;
    rig.leaderCrown.position.y = 1.72 + Math.sin(t * 2.8) * 0.05;
  }

  switch (mode) {
    case 'idle': {
      // Relaxed weight-shifted toy pose with soft breathing & natural elbow bend
      const breath = Math.sin(t * 2.3);
      const sway = Math.sin(t * 1.15);
      rig.bodyPivot.position.y = breath * 0.014;
      rig.bodyPivot.position.x = sway * 0.016;
      rig.torsoPivot.rotation.z = sway * 0.032;
      rig.torsoPivot.scale.set(1 + breath * 0.014, 1 - breath * 0.01, 1 + breath * 0.014);
      rig.headPivot.rotation.y = Math.sin(t * 0.9) * 0.13;
      rig.headPivot.rotation.z = -sway * 0.045;
      rig.headPivot.rotation.x = Math.sin(t * 1.6) * 0.035;

      // Natural relaxed outward + slightly bent arms matching reference figure
      rig.leftArm.rotation.z = -0.16 - breath * 0.035;
      rig.rightArm.rotation.z = 0.16 + breath * 0.035;
      rig.leftArm.rotation.x = -0.06;
      rig.rightArm.rotation.x = -0.06;
      rig.leftElbow.rotation.x = -0.24 - breath * 0.05;
      rig.rightElbow.rotation.x = -0.24 - breath * 0.05;

      // Slight relaxed knee bend
      rig.leftLeg.rotation.z = -0.03;
      rig.rightLeg.rotation.z = 0.03;
      rig.leftKnee.rotation.x = 0.06;
      rig.rightKnee.rotation.x = 0.06;
      rig.backAccessoryPivot.rotation.x = breath * 0.05;
      break;
    }
    case 'walk': {
      const freq = 10.8;
      const s = Math.sin(t * freq);
      const c = Math.cos(t * freq);
      const hop = Math.abs(s);

      rig.bodyPivot.position.y = hop * 0.11;
      rig.bodyPivot.scale.set(1 - hop * 0.045, 1 + hop * 0.06, 1 - hop * 0.045);
      rig.torsoPivot.rotation.x = 0.11;
      rig.torsoPivot.rotation.y = -s * 0.14;
      rig.torsoPivot.rotation.z = c * 0.05;
      rig.headPivot.rotation.y = s * 0.09;
      rig.headPivot.rotation.x = -0.06 + hop * 0.06;

      // Articulated leg stride with real knee bend on swing phase
      rig.leftLeg.rotation.x = s * 0.62;
      rig.rightLeg.rotation.x = -s * 0.62;
      rig.leftKnee.rotation.x = Math.max(0.08, -s * 0.72 + (c > 0 ? c * 0.32 : 0));
      rig.rightKnee.rotation.x = Math.max(0.08, s * 0.72 + (c < 0 ? -c * 0.32 : 0));

      // Counter-swinging arms with bent elbows
      rig.leftArm.rotation.x = -s * 0.52;
      rig.rightArm.rotation.x = s * 0.52;
      rig.leftArm.rotation.z = -0.2;
      rig.rightArm.rotation.z = 0.2;
      rig.leftElbow.rotation.x = -0.42 - Math.max(0, -s) * 0.45;
      rig.rightElbow.rotation.x = -0.42 - Math.max(0, s) * 0.45;
      rig.backAccessoryPivot.rotation.x = 0.12 + hop * 0.15;
      break;
    }
    case 'climb': {
      const s = Math.sin(t * 13);
      const c = Math.cos(t * 13);
      rig.bodyPivot.position.y = Math.abs(c) * 0.06;
      rig.torsoPivot.rotation.x = -0.22;
      rig.torsoPivot.rotation.z = c * 0.09;
      rig.headPivot.rotation.x = -0.26;
      rig.headPivot.rotation.y = s * 0.12;

      // Alternating high reaches + bent elbows pulling down
      rig.leftArm.rotation.x = -1.75 + s * 0.75;
      rig.rightArm.rotation.x = -1.75 - s * 0.75;
      rig.leftArm.rotation.z = -0.18;
      rig.rightArm.rotation.z = 0.18;
      rig.leftElbow.rotation.x = -0.55 - Math.max(0, s) * 0.55;
      rig.rightElbow.rotation.x = -0.55 - Math.max(0, -s) * 0.55;

      // Alternating high knee step-ups
      rig.leftLeg.rotation.x = -0.35 - s * 0.55;
      rig.rightLeg.rotation.x = -0.35 + s * 0.55;
      rig.leftKnee.rotation.x = 0.45 + Math.max(0, s) * 0.75;
      rig.rightKnee.rotation.x = 0.45 + Math.max(0, -s) * 0.75;
      break;
    }
    case 'slide': {
      const wob = Math.sin(t * 12);
      rig.bodyPivot.rotation.x = -0.42;
      rig.bodyPivot.rotation.z = wob * 0.16;
      rig.headPivot.rotation.x = 0.18;
      rig.headPivot.rotation.z = -wob * 0.12;
      rig.leftArm.rotation.z = -1.05 - wob * 0.2;
      rig.rightArm.rotation.z = 1.05 - wob * 0.2;
      rig.leftElbow.rotation.x = -0.45;
      rig.rightElbow.rotation.x = -0.45;
      rig.leftLeg.rotation.x = -0.62;
      rig.rightLeg.rotation.x = -0.52;
      rig.leftKnee.rotation.x = 0.65;
      rig.rightKnee.rotation.x = 0.55;
      break;
    }
    case 'eaten': {
      const s = Math.sin(t * 22);
      const c = Math.cos(t * 18);
      rig.bodyPivot.rotation.x = -0.36 + s * 0.22;
      rig.bodyPivot.rotation.z = c * 0.3;
      rig.bodyPivot.rotation.y = Math.sin(t * 10) * 0.42;
      rig.headPivot.rotation.y = Math.sin(t * 26) * 0.42;
      rig.headPivot.rotation.x = -0.22 + c * 0.2;
      rig.leftArm.rotation.z = -2.0 - s * 0.55;
      rig.rightArm.rotation.z = 2.0 - s * 0.55;
      rig.leftElbow.rotation.x = -0.55 + c * 0.35;
      rig.rightElbow.rotation.x = -0.55 - c * 0.35;
      rig.leftLeg.rotation.x = s * 0.85;
      rig.rightLeg.rotation.x = -s * 0.85;
      rig.leftKnee.rotation.x = 0.6 + c * 0.4;
      rig.rightKnee.rotation.x = 0.6 - c * 0.4;
      break;
    }
    case 'emote': {
      if (rig.emoteMode === 'wave') {
        const hop = Math.abs(Math.sin(t * 5.2));
        rig.bodyPivot.position.y = hop * 0.11;
        rig.torsoPivot.rotation.z = 0.09;
        rig.headPivot.rotation.z = -0.16;
        rig.headPivot.rotation.y = Math.sin(t * 3.8) * 0.2;
        rig.rightArm.rotation.z = 2.15;
        rig.rightArm.rotation.x = -0.25;
        rig.rightElbow.rotation.z = Math.sin(t * 13) * 0.55;
        rig.rightElbow.rotation.x = -0.35;
        rig.leftArm.rotation.z = -0.28;
        rig.leftElbow.rotation.x = -0.35;
        rig.leftKnee.rotation.x = hop * 0.25;
        rig.rightKnee.rotation.x = hop * 0.25;
      } else if (rig.emoteMode === 'cheer') {
        const hop = Math.abs(Math.sin(t * 8));
        rig.bodyPivot.position.y = hop * 0.32;
        rig.torsoPivot.rotation.y = Math.sin(t * 4) * 0.3;
        rig.headPivot.rotation.x = -0.16;
        rig.leftArm.rotation.z = -2.35 - Math.sin(t * 13) * 0.28;
        rig.rightArm.rotation.z = 2.35 + Math.sin(t * 13) * 0.28;
        rig.leftElbow.rotation.x = -0.38;
        rig.rightElbow.rotation.x = -0.38;
        rig.leftLeg.rotation.x = -hop * 0.25;
        rig.rightLeg.rotation.x = -hop * 0.25;
        rig.leftKnee.rotation.x = hop * 0.55;
        rig.rightKnee.rotation.x = hop * 0.55;
      } else if (rig.emoteMode === 'laugh') {
        const cackle = Math.sin(t * 15);
        rig.leftEyeGroup.scale.set(1.08, 0.38, 1);
        rig.rightEyeGroup.scale.set(1.08, 0.38, 1);
        rig.bodyPivot.position.y = Math.abs(cackle) * 0.07;
        rig.torsoPivot.rotation.x = 0.16 + cackle * 0.18;
        rig.torsoPivot.rotation.z = Math.sin(t * 6.5) * 0.1;
        rig.headPivot.rotation.x = -0.28 + cackle * 0.18;
        rig.rightArm.rotation.x = -0.45 + cackle * 0.22;
        rig.rightArm.rotation.z = 0.25;
        rig.rightElbow.rotation.x = -0.85;
        rig.leftArm.rotation.z = -0.32;
        rig.leftElbow.rotation.x = -0.55;
        rig.leftLeg.rotation.x = -0.18;
        rig.rightLeg.rotation.x = -0.18;
        rig.leftKnee.rotation.x = 0.28;
        rig.rightKnee.rotation.x = 0.28;
      } else {
        // flex
        const pump = (Math.sin(t * 7.2) + 1) * 0.5;
        rig.torsoPivot.scale.set(1.08 + pump * 0.06, 1.03, 1.08 + pump * 0.06);
        rig.torsoPivot.rotation.y = Math.sin(t * 2.8) * 0.24;
        rig.headPivot.rotation.x = -0.1;
        rig.leftArm.rotation.z = -1.45;
        rig.rightArm.rotation.z = 1.45;
        rig.leftElbow.rotation.z = -1.35 - pump * 0.3;
        rig.rightElbow.rotation.z = 1.35 + pump * 0.3;
        rig.leftElbow.rotation.x = -0.35;
        rig.rightElbow.rotation.x = -0.35;
      }
      break;
    }
    case 'victory': {
      if (rig.victoryMode === 'spin_jump') {
        const hop = Math.abs(Math.sin(t * 5.2));
        rig.bodyPivot.position.y = hop * 0.4;
        rig.bodyPivot.rotation.y = t * 4.8;
        rig.leftArm.rotation.z = -2.25;
        rig.rightArm.rotation.z = 2.25;
        rig.leftElbow.rotation.x = -0.35;
        rig.rightElbow.rotation.x = -0.35;
        rig.leftLeg.rotation.x = -hop * 0.25;
        rig.rightLeg.rotation.x = -hop * 0.25;
        rig.leftKnee.rotation.x = hop * 0.55;
        rig.rightKnee.rotation.x = hop * 0.55;
      } else if (rig.victoryMode === 'disco') {
        const beat = Math.sin(t * 6);
        rig.bodyPivot.position.y = Math.abs(beat) * 0.14;
        rig.torsoPivot.rotation.z = Math.sin(t * 3) * 0.16;
        rig.rightArm.rotation.z = 2.25;
        rig.rightArm.rotation.x = beat * 0.3;
        rig.rightElbow.rotation.x = -0.22;
        rig.leftArm.rotation.z = -0.45;
        rig.leftElbow.rotation.x = -0.95;
        rig.leftKnee.rotation.x = Math.max(0, beat) * 0.45;
        rig.rightKnee.rotation.x = Math.max(0, -beat) * 0.45;
      } else if (rig.victoryMode === 'flip') {
        const jump = Math.abs(Math.sin(t * 3.4));
        rig.bodyPivot.position.y = jump * 0.52;
        rig.bodyPivot.rotation.x = t * 6.28;
        rig.leftLeg.rotation.x = -jump * 0.45;
        rig.rightLeg.rotation.x = -jump * 0.45;
        rig.leftKnee.rotation.x = jump * 0.85;
        rig.rightKnee.rotation.x = jump * 0.85;
        rig.leftElbow.rotation.x = -0.65;
        rig.rightElbow.rotation.x = -0.65;
      } else {
        // royal_bow
        const bow = (Math.sin(t * 2.5) + 1) * 0.24;
        rig.torsoPivot.rotation.x = bow;
        rig.headPivot.rotation.x = bow * 0.35;
        rig.rightArm.rotation.x = -0.6;
        rig.rightElbow.rotation.x = -0.85;
        rig.leftArm.rotation.z = -0.65;
        rig.leftElbow.rotation.x = -0.35;
      }
      break;
    }
  }
}
