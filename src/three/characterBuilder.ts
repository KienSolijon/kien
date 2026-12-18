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
  helmetBack: markShared(
    new THREE.CylinderGeometry(0.268, 0.26, 0.15, 24, 1, false, Math.PI * 0.56, Math.PI * 0.88)
  ),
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

const FULL_CROWN_HATS = new Set([
  'helmet',
  'dino_hood',
  'ninja_hood',
  'cyber_helmet',
  'tiger_hood',
  'knight_helm',
  'diver_mask',
  'aviator_hat',
]);

function addCuteTail(
  parent: THREE.Group,
  bodyMat: THREE.Material,
  accentMat: THREE.Material,
  mode: 'dino' | 'tiger'
) {
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.11, -0.18);
  parent.add(tailGroup);

  const segments = mode === 'dino' ? 5 : 6;
  for (let i = 0; i < segments; i++) {
    const t = i / (segments - 1);
    const r = mode === 'dino' ? THREE.MathUtils.lerp(0.088, 0.032, t) : THREE.MathUtils.lerp(0.044, 0.034, t);
    const segMat = mode === 'tiger' && i % 2 === 1 ? accentMat : bodyMat;
    const seg = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), segMat);
    const zOff = -0.055 * (i + 1);
    const yOff = mode === 'dino' ? Math.pow(t, 1.8) * 0.08 : Math.sin(t * Math.PI * 0.9) * 0.14;
    seg.scale.set(1, 0.95, 1.35);
    seg.position.set(0, yOff, zOff);
    tailGroup.add(seg);

    if (mode === 'dino' && i < 4) {
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.055, 8), accentMat);
      sp.position.set(0, yOff + r + 0.018, zOff);
      sp.rotation.x = -0.25;
      tailGroup.add(sp);
    }
  }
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
  const accentColor = baseColor.clone().offsetHSL(0, 0.06, -0.16);
  const lightTrimColor = baseColor.clone().lerp(new THREE.Color('#FFFFFF'), 0.36);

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
  const hairMat = new THREE.MeshPhysicalMaterial({
    color: avatar.hairColor,
    roughness: 0.44,
    metalness: 0.04,
    clearcoat: 0.14,
    clearcoatRoughness: 0.4,
  });

  const outfitMat = new THREE.MeshPhysicalMaterial({
    color: baseColor,
    roughness: avatar.outfit === 'knight' ? 0.24 : 0.44,
    metalness: avatar.outfit === 'knight' ? 0.72 : 0.06,
    clearcoat: 0.16,
    clearcoatRoughness: 0.36,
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

  const jointHex =
    avatar.outfit === 'royal' || avatar.outfit === 'steampunk' || avatar.outfit === 'explorer'
      ? '#5C3A21'
      : avatar.outfit === 'diver'
      ? '#0F172A'
      : avatar.outfit === 'shadow'
      ? '#991B1B'
      : '#1E293B';
  const jointMat = new THREE.MeshStandardMaterial({
    color: jointHex,
    roughness: 0.5,
    metalness: 0.2,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color:
      avatar.outfit === 'royal' || avatar.outfit === 'knight' || avatar.outfit === 'steampunk' || avatar.outfit === 'pirate'
        ? '#FACC15'
        : '#94A3B8',
    roughness: 0.22,
    metalness: 0.84,
  });
  const sneakerWhiteMat = new THREE.MeshPhysicalMaterial({
    color: '#F8FAFC',
    roughness: 0.34,
    metalness: 0.04,
    clearcoat: 0.16,
    clearcoatRoughness: 0.38,
  });
  const creamMat = new THREE.MeshPhysicalMaterial({
    color: '#FEF3C7',
    roughness: 0.5,
    clearcoat: 0.08,
  });
  const orangeMat = new THREE.MeshPhysicalMaterial({
    color: '#F97316',
    roughness: 0.36,
    clearcoat: 0.18,
  });
  const crimsonMat = new THREE.MeshPhysicalMaterial({
    color: '#DC2626',
    roughness: 0.42,
    clearcoat: 0.12,
  });
  const yellowMat = new THREE.MeshPhysicalMaterial({
    color: '#FACC15',
    roughness: 0.34,
    clearcoat: 0.2,
  });
  const darkSlateMat = new THREE.MeshPhysicalMaterial({
    color: '#111827',
    roughness: 0.38,
    metalness: 0.14,
    clearcoat: 0.15,
  });
  const cyberCyanMat = new THREE.MeshStandardMaterial({
    color: '#22D3EE',
    emissive: '#06B6D4',
    emissiveIntensity: 0.95,
    roughness: 0.2,
    metalness: 0.4,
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
        : avatar.shoes === 'flippers'
        ? '#FACC15'
        : avatar.shoes === 'boots'
        ? avatar.outfit === 'knight'
          ? '#94A3B8'
          : avatar.outfit === 'astronaut'
          ? '#64748B'
          : '#78350F'
        : avatar.shoes === 'loafers'
        ? '#1E293B'
        : '#E2E8F0',
    roughness: avatar.outfit === 'knight' ? 0.28 : 0.38,
    metalness: avatar.shoes === 'rocket_boots' || avatar.outfit === 'knight' ? 0.62 : 0.1,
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

  // Articulated Legs + Chunky Sculpted Shoes / Flippers / Paws
  const buildLeg = (xSign: number) => {
    const hipGroup = new THREE.Group();
    hipGroup.position.set(xSign * 0.115, 0.42, 0);

    const legMainMat =
      avatar.outfit === 'explorer'
        ? skinMat
        : avatar.outfit === 'cyber'
        ? darkSlateMat
        : avatar.outfit === 'mecha' ||
          avatar.outfit === 'tracksuit' ||
          avatar.outfit === 'dino' ||
          avatar.outfit === 'tiger' ||
          avatar.outfit === 'diver' ||
          avatar.outfit === 'knight'
        ? outfitMat
        : avatar.outfit === 'astronaut'
        ? sneakerWhiteMat
        : avatar.outfit === 'shadow'
        ? darkSlateMat
        : jointMat;

    const thigh = new THREE.Mesh(
      SHARED_GEO.thigh,
      avatar.outfit === 'explorer' ? outfitMat : legMainMat
    );
    thigh.position.y = -0.075;
    thigh.castShadow = castShadow;
    hipGroup.add(thigh);

    if (avatar.outfit === 'tiger') {
      const stripe = new THREE.Mesh(
        new THREE.TorusGeometry(0.062, 0.011, 6, 14),
        darkSlateMat
      );
      stripe.rotation.x = Math.PI / 2;
      stripe.position.y = -0.075;
      hipGroup.add(stripe);
    } else if (avatar.outfit === 'astronaut') {
      const orangeBand = new THREE.Mesh(
        new THREE.TorusGeometry(0.063, 0.012, 6, 14),
        orangeMat
      );
      orangeBand.rotation.x = Math.PI / 2;
      orangeBand.position.y = -0.09;
      hipGroup.add(orangeBand);
    } else if (avatar.outfit === 'tracksuit') {
      const legStripe = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.125, 0.02), sneakerWhiteMat);
      legStripe.position.set(xSign * 0.062, -0.075, 0);
      hipGroup.add(legStripe);
    }

    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.15, 0);
    hipGroup.add(kneePivot);

    const kneeBall = new THREE.Mesh(
      SHARED_GEO.jointBall,
      avatar.outfit === 'dino' || avatar.outfit === 'tiger' ? outfitMat : jointMat
    );
    kneeBall.scale.set(0.95, 0.88, 0.95);
    kneePivot.add(kneeBall);

    if (
      avatar.outfit === 'mecha' ||
      avatar.outfit === 'astronaut' ||
      avatar.outfit === 'royal' ||
      avatar.outfit === 'knight' ||
      avatar.outfit === 'steampunk'
    ) {
      const kneeGuard = new THREE.Mesh(
        SHARED_GEO.kneeGuard,
        avatar.outfit === 'knight' || avatar.outfit === 'royal'
          ? metalMat
          : avatar.outfit === 'steampunk'
          ? creamMat
          : outfitMat
      );
      kneeGuard.position.set(0, -0.015, 0.004);
      kneePivot.add(kneeGuard);
    }

    const shin = new THREE.Mesh(SHARED_GEO.shin, legMainMat);
    shin.position.y = -0.078;
    shin.castShadow = castShadow;
    kneePivot.add(shin);

    if (avatar.outfit === 'shadow') {
      const shinWrap = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.062, 0.065, 14), crimsonMat);
      shinWrap.position.y = -0.085;
      kneePivot.add(shinWrap);
    } else if (avatar.outfit === 'diver') {
      const diverStripe = new THREE.Mesh(new THREE.TorusGeometry(0.061, 0.011, 6, 14), yellowMat);
      diverStripe.rotation.x = Math.PI / 2;
      diverStripe.position.y = -0.11;
      kneePivot.add(diverStripe);
    }

    const ankleCollar = new THREE.Mesh(
      SHARED_GEO.wristCuff,
      avatar.outfit === 'astronaut'
        ? orangeMat
        : avatar.outfit === 'cyber'
        ? cyberCyanMat
        : avatar.outfit === 'dino' || avatar.outfit === 'tiger'
        ? outfitMat
        : jointMat
    );
    ankleCollar.rotation.x = Math.PI / 2;
    ankleCollar.scale.setScalar(1.18);
    ankleCollar.position.y = -0.148;
    kneePivot.add(ankleCollar);

    // Sculpted Shoe Group
    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, -0.215, 0.025);
    kneePivot.add(shoeGroup);

    const isFlippers = avatar.shoes === 'flippers';
    const isSneaker = avatar.shoes === 'sneakers';
    const isAnimalPaw =
      (avatar.outfit === 'dino' || avatar.outfit === 'tiger') && isSneaker;

    if (isFlippers) {
      const footPocket = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.062, 0.09, 6, 12),
        darkSlateMat
      );
      footPocket.rotation.x = Math.PI / 2;
      footPocket.position.set(0, -0.01, -0.015);
      shoeGroup.add(footPocket);

      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.018, 0.25), yellowMat);
      blade.position.set(0, -0.036, 0.13);
      blade.castShadow = castShadow;
      shoeGroup.add(blade);

      for (const rx of [-0.078, 0.078]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.028, 0.24), outfitMat);
        rail.position.set(rx, -0.032, 0.125);
        shoeGroup.add(rail);
      }
    } else {
      const upperMat = isAnimalPaw
        ? outfitMat
        : avatar.outfit === 'cyber' && isSneaker
        ? darkSlateMat
        : avatar.outfit === 'shadow' && isSneaker
        ? darkSlateMat
        : isSneaker
        ? sneakerWhiteMat
        : shoeAccentMat;
      const soleMat =
        avatar.outfit === 'cyber'
          ? cyberCyanMat
          : avatar.outfit === 'shadow'
          ? crimsonMat
          : isAnimalPaw
          ? outfitAccentMat
          : isSneaker
          ? sneakerSoleMat
          : jointMat;

      const sole = new THREE.Mesh(SHARED_GEO.sneakerSole, soleMat);
      sole.position.set(0, -0.032, 0);
      sole.castShadow = castShadow;
      shoeGroup.add(sole);

      if (!isAnimalPaw) {
        const treadMat = new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.7 });
        for (const tz of [-0.058, 0.0, 0.058]) {
          const tread = new THREE.Mesh(SHARED_GEO.sneakerTread, treadMat);
          tread.position.set(xSign * 0.071, -0.044, tz);
          shoeGroup.add(tread);
        }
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

      if (isAnimalPaw) {
        for (const cx of [-0.038, 0, 0.038]) {
          const claw = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), creamMat);
          claw.scale.set(0.85, 0.75, 1.35);
          claw.position.set(cx, -0.018, 0.13);
          shoeGroup.add(claw);
        }
      } else if (isSneaker || avatar.shoes === 'boots') {
        const strapMat =
          avatar.outfit === 'cyber'
            ? outfitMat
            : avatar.outfit === 'shadow'
            ? crimsonMat
            : isSneaker
            ? sneakerSoleMat
            : metalMat;
        for (const lz of [0.008, 0.042]) {
          const strap = new THREE.Mesh(SHARED_GEO.sneakerStrap, strapMat);
          strap.position.set(0, 0.052 - lz * 0.1, lz);
          shoeGroup.add(strap);
        }
      }

      if (avatar.shoes === 'rocket_boots') {
        const jet = new THREE.Mesh(
          new THREE.CylinderGeometry(0.038, 0.055, 0.09, 10),
          cyberCyanMat
        );
        jet.position.set(0, 0.005, -0.125);
        jet.rotation.x = 0.25;
        shoeGroup.add(jet);
      }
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

  // Torso Pivot
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.42, 0);
  bodyPivot.add(torsoPivot);

  const pelvisMat =
    avatar.outfit === 'cyber' ? darkSlateMat : avatar.outfit === 'astronaut' ? sneakerWhiteMat : outfitMat;
  const pelvis = new THREE.Mesh(SHARED_GEO.pelvis, pelvisMat);
  pelvis.scale.set(1.04, 0.62, 0.94);
  pelvis.position.y = 0.025;
  pelvis.castShadow = castShadow;
  torsoPivot.add(pelvis);

  const torsoBaseMat =
    avatar.outfit === 'astronaut'
      ? sneakerWhiteMat
      : avatar.outfit === 'steampunk'
      ? creamMat
      : outfitMat;
  const torso = new THREE.Mesh(SHARED_GEO.torso, torsoBaseMat);
  torso.castShadow = castShadow;
  torsoPivot.add(torso);

  // Waist Belt + Loops + Metallic Buckle (skipped on plush animal onesies so belly patch shines!)
  const hideStandardBelt = avatar.outfit === 'dino' || avatar.outfit === 'tiger';
  if (!hideStandardBelt) {
    const beltMat =
      avatar.outfit === 'shadow'
        ? crimsonMat
        : avatar.outfit === 'diver'
        ? yellowMat
        : avatar.outfit === 'astronaut'
        ? orangeMat
        : jointMat;
    const belt = new THREE.Mesh(SHARED_GEO.belt, beltMat);
    belt.position.y = 0.075;
    torsoPivot.add(belt);

    for (const ang of [-0.42, 0.42, Math.PI - 0.55, Math.PI + 0.55]) {
      const loop = new THREE.Mesh(SHARED_GEO.beltLoop, beltMat);
      loop.position.set(Math.sin(ang) * 0.218, 0.075, Math.cos(ang) * 0.218);
      loop.rotation.y = ang;
      torsoPivot.add(loop);
    }

    const buckleOuter = new THREE.Mesh(SHARED_GEO.buckleOuter, metalMat);
    buckleOuter.position.set(0, 0.075, 0.218);
    const buckleInner = new THREE.Mesh(SHARED_GEO.buckleInner, beltMat);
    buckleInner.position.set(0, 0.075, 0.22);
    torsoPivot.add(buckleOuter, buckleInner);
  }

  // Collar & Neck
  const collarMat =
    avatar.outfit === 'astronaut'
      ? orangeMat
      : avatar.outfit === 'dino' || avatar.outfit === 'tiger'
      ? outfitMat
      : avatar.outfit === 'cyber'
      ? yellowMat
      : avatar.outfit === 'knight'
      ? metalMat
      : avatar.outfit === 'diver'
      ? darkSlateMat
      : jointMat;
  const collar = new THREE.Mesh(SHARED_GEO.collar, collarMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.402;
  torsoPivot.add(collar);

  const neck = new THREE.Mesh(SHARED_GEO.neck, skinMat);
  neck.position.y = 0.445;
  torsoPivot.add(neck);

  // Outfit-specific sculpted chest armor, trims & signature details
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
  } else if (avatar.outfit === 'astronaut') {
    const chestPack = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.14, 0.068), sneakerWhiteMat);
    chestPack.position.set(0, 0.245, 0.195);
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.055, 0.02), cyberCyanMat);
    screen.position.set(-0.025, 0.265, 0.225);
    const btnRed = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.02, 10), crimsonMat);
    btnRed.rotation.x = Math.PI / 2;
    btnRed.position.set(0.06, 0.275, 0.225);
    const btnOrange = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.02, 10), orangeMat);
    btnOrange.rotation.x = Math.PI / 2;
    btnOrange.position.set(0.06, 0.235, 0.225);
    torsoPivot.add(chestPack, screen, btnRed, btnOrange);

    // White Astronaut Life-Support Backpack + Antenna (built into Astro suit!)
    const packGroup = new THREE.Group();
    packGroup.position.set(0, 0.24, -0.225);
    const packMain = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 0.12), sneakerWhiteMat);
    const packOrangeTrim = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.04, 0.125), orangeMat);
    packOrangeTrim.position.y = 0.09;
    const antennaPole = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.011, 0.18, 8), sneakerSoleMat);
    antennaPole.position.set(0.09, 0.2, -0.02);
    const antennaTip = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), orangeMat);
    antennaTip.position.set(0.09, 0.295, -0.02);
    packGroup.add(packMain, packOrangeTrim, antennaPole, antennaTip);
    torsoPivot.add(packGroup);
  } else if (avatar.outfit === 'dino') {
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.188, 18, 14), creamMat);
    belly.scale.set(0.76, 1.04, 0.42);
    belly.position.set(0, 0.18, 0.158);
    torsoPivot.add(belly);

    for (const ry of [0.1, 0.16, 0.22, 0.28]) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.0065, 6, 16, 1.35), outfitAccentMat);
      rib.rotation.x = Math.PI / 2;
      rib.rotation.z = -0.675 + Math.PI / 2;
      rib.position.set(0, ry, 0.115);
      torsoPivot.add(rib);
    }

    for (let i = 0; i < 4; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.068, 8), creamMat);
      spike.position.set(0, 0.14 + i * 0.075, -0.22);
      spike.rotation.x = -Math.PI / 2.2;
      torsoPivot.add(spike);
    }
    addCuteTail(torsoPivot, outfitMat, creamMat, 'dino');
  } else if (avatar.outfit === 'tiger') {
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.188, 18, 14), creamMat);
    belly.scale.set(0.76, 1.04, 0.42);
    belly.position.set(0, 0.18, 0.158);
    torsoPivot.add(belly);

    for (const sy of [0.14, 0.24, 0.32]) {
      for (const sx of [-1, 1]) {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.024, 0.05), darkSlateMat);
        stripe.position.set(sx * 0.175, sy, 0.115);
        stripe.rotation.y = sx * 0.7;
        stripe.rotation.z = -sx * 0.18;
        torsoPivot.add(stripe);
      }
    }
    addCuteTail(torsoPivot, outfitMat, darkSlateMat, 'tiger');
  } else if (avatar.outfit === 'shadow') {
    for (const s of [-1, 1]) {
      const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.32, 0.024), crimsonMat);
      lapel.position.set(s * 0.035, 0.245, 0.21);
      lapel.rotation.z = s * 0.42;
      torsoPivot.add(lapel);
    }
    for (const rx of [-0.04, 0.04]) {
      const sashTail = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.16, 0.018), crimsonMat);
      sashTail.position.set(rx, -0.01, 0.215);
      sashTail.rotation.z = rx * 3.5;
      torsoPivot.add(sashTail);
    }
  } else if (avatar.outfit === 'cyber') {
    const innerChest = new THREE.Mesh(
      new THREE.CylinderGeometry(0.215, 0.218, 0.29, 20, 1, false, -0.45, 0.9),
      darkSlateMat
    );
    innerChest.position.set(0, 0.23, 0.012);
    const collarL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.04), yellowMat);
    collarL.position.set(-0.115, 0.37, 0.15);
    collarL.rotation.z = 0.28;
    const collarR = collarL.clone();
    collarR.position.x = 0.115;
    collarR.rotation.z = -0.28;
    const neonV1 = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.18, 0.018), cyberCyanMat);
    neonV1.position.set(-0.048, 0.245, 0.222);
    neonV1.rotation.z = 0.3;
    const neonV2 = neonV1.clone();
    neonV2.position.x = 0.048;
    neonV2.rotation.z = -0.3;
    torsoPivot.add(innerChest, collarL, collarR, neonV1, neonV2);
  } else if (avatar.outfit === 'knight') {
    const breastplate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.226, 0.226, 0.24, 22, 1, false, -0.82, 1.64),
      lightArmorMat
    );
    breastplate.position.set(0, 0.245, 0.006);
    const shieldEmblem = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.045, 0.024, 6), metalMat);
    shieldEmblem.rotation.x = Math.PI / 2;
    shieldEmblem.position.set(0, 0.265, 0.228);
    const emblemCenter = new THREE.Mesh(
      new THREE.BoxGeometry(0.042, 0.052, 0.026),
      new THREE.MeshStandardMaterial({ color: '#2563EB', roughness: 0.25, metalness: 0.3 })
    );
    emblemCenter.position.set(0, 0.265, 0.232);
    torsoPivot.add(breastplate, shieldEmblem, emblemCenter);
  } else if (avatar.outfit === 'diver') {
    const chestPanel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.222, 0.224, 0.22, 20, 1, false, -0.7, 1.4),
      darkSlateMat
    );
    chestPanel.position.set(0, 0.26, 0.005);
    torsoPivot.add(chestPanel);
    for (const px of [-0.15, 0.15]) {
      const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.075, 0.055), yellowMat);
      pouch.position.set(px, 0.085, 0.175);
      pouch.rotation.y = px * 2.5;
      torsoPivot.add(pouch);
    }
  } else if (avatar.outfit === 'steampunk') {
    const vestL = new THREE.Mesh(
      new THREE.CylinderGeometry(0.224, 0.226, 0.29, 20, 1, false, -0.95, 0.72),
      outfitMat
    );
    vestL.position.set(0, 0.24, 0.004);
    const vestR = new THREE.Mesh(
      new THREE.CylinderGeometry(0.224, 0.226, 0.29, 20, 1, false, 0.23, 0.72),
      outfitMat
    );
    vestR.position.set(0, 0.24, 0.004);
    const crossStrap = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.38, 0.028), outfitAccentMat);
    crossStrap.position.set(0, 0.245, 0.215);
    crossStrap.rotation.z = 0.62;
    const brassBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.055, 0.036), metalMat);
    brassBuckle.position.set(0, 0.245, 0.222);
    brassBuckle.rotation.z = 0.62;
    torsoPivot.add(vestL, vestR, crossStrap, brassBuckle);
  } else if (avatar.outfit === 'tracksuit') {
    for (const xSign of [-1, 1]) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.28, 0.022), sneakerWhiteMat);
      stripe.position.set(xSign * 0.09, 0.24, 0.205);
      torsoPivot.add(stripe);
    }
    const zip = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.29, 0.024), metalMat);
    zip.position.set(0, 0.24, 0.212);
    const zipPull = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), metalMat);
    zipPull.position.set(0, 0.37, 0.225);
    torsoPivot.add(zip, zipPull);
  } else if (avatar.outfit === 'wizard') {
    const robe = new THREE.Mesh(new THREE.ConeGeometry(0.275, 0.35, 22, 1, true), outfitMat);
    robe.position.y = -0.09;
    robe.castShadow = castShadow;
    const goldTrim = new THREE.Mesh(new THREE.TorusGeometry(0.268, 0.014, 8, 24), metalMat);
    goldTrim.rotation.x = Math.PI / 2;
    goldTrim.position.y = -0.255;
    const starCrest = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.052, 0),
      new THREE.MeshStandardMaterial({
        color: '#FDE047',
        emissive: '#CA8A04',
        emissiveIntensity: 0.45,
        metalness: 0.8,
        roughness: 0.2,
      })
    );
    starCrest.position.set(0, 0.25, 0.218);
    torsoPivot.add(robe, goldTrim, starCrest);
  } else if (avatar.outfit === 'royal') {
    const crest = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.026, 16), metalMat);
    crest.rotation.x = Math.PI / 2;
    crest.position.set(0, 0.265, 0.215);
    const ruby = new THREE.Mesh(new THREE.OctahedronGeometry(0.028, 0), crimsonMat);
    ruby.position.set(0, 0.265, 0.232);
    const royalMantle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.222, 0.228, 0.07, 20, 1, false, -0.9, 1.8),
      sneakerWhiteMat
    );
    royalMantle.position.set(0, 0.365, 0.005);
    torsoPivot.add(crest, ruby, royalMantle);
  } else if (avatar.outfit === 'pirate') {
    const ruffleShirt = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.24, 0.025), sneakerWhiteMat);
    ruffleShirt.position.set(0, 0.25, 0.205);
    const sash = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.032, 8, 22), crimsonMat);
    sash.rotation.x = Math.PI / 2.2;
    sash.position.y = 0.145;
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.34, 0.025), jointMat);
    strap.position.set(0, 0.24, 0.208);
    strap.rotation.z = 0.62;
    torsoPivot.add(ruffleShirt, sash, strap);
  } else {
    // Explorer collared pocketed shirt + compass badge + satchel strap
    const placket = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.28, 0.02), lightArmorMat);
    placket.position.set(0, 0.245, 0.21);
    torsoPivot.add(placket);
    for (const xSign of [-1, 1]) {
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.095, 0.026), outfitAccentMat);
      pocket.position.set(xSign * 0.095, 0.215, 0.206);
      const flap = new THREE.Mesh(new THREE.BoxGeometry(0.094, 0.028, 0.03), lightArmorMat);
      flap.position.set(xSign * 0.095, 0.255, 0.208);
      torsoPivot.add(pocket, flap);
    }
    const compassRim = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.02, 16), sneakerWhiteMat);
    compassRim.rotation.x = Math.PI / 2;
    compassRim.position.set(0.095, 0.305, 0.212);
    const compassNeedle = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.042, 0.024), crimsonMat);
    compassNeedle.position.set(0.095, 0.305, 0.218);
    compassNeedle.rotation.z = 0.45;
    torsoPivot.add(compassRim, compassNeedle);
  }

  // Articulated Arms
  const buildArm = (xSign: number) => {
    const armGroup = new THREE.Group();
    armGroup.position.set(xSign * 0.252, 0.335, 0);

    const shoulderBall = new THREE.Mesh(SHARED_GEO.jointBall, jointMat);
    shoulderBall.scale.setScalar(0.95);
    armGroup.add(shoulderBall);

    const sleeveMat =
      avatar.outfit === 'astronaut'
        ? sneakerWhiteMat
        : avatar.outfit === 'steampunk'
        ? creamMat
        : avatar.outfit === 'shadow'
        ? darkSlateMat
        : outfitMat;
    const pauldronMat =
      avatar.outfit === 'knight'
        ? lightArmorMat
        : avatar.outfit === 'cyber'
        ? outfitMat
        : sleeveMat;

    const pauldron = new THREE.Mesh(SHARED_GEO.pauldron, pauldronMat);
    pauldron.position.set(xSign * 0.015, 0.022, 0);
    pauldron.rotation.z = -xSign * 0.45;
    pauldron.castShadow = castShadow;
    armGroup.add(pauldron);

    const pauldronCap = new THREE.Mesh(
      SHARED_GEO.pauldronCap,
      avatar.outfit === 'knight' || avatar.outfit === 'royal' ? metalMat : lightArmorMat
    );
    pauldronCap.position.set(xSign * 0.088, 0.045, 0);
    pauldronCap.rotation.z = -xSign * 1.15;
    armGroup.add(pauldronCap);

    const upperArm = new THREE.Mesh(SHARED_GEO.upperArm, sleeveMat);
    upperArm.position.y = -0.072;
    upperArm.castShadow = castShadow;
    armGroup.add(upperArm);

    if (avatar.outfit === 'astronaut' || avatar.outfit === 'tiger') {
      const band = new THREE.Mesh(
        new THREE.TorusGeometry(0.055, 0.011, 6, 14),
        avatar.outfit === 'astronaut' ? orangeMat : darkSlateMat
      );
      band.rotation.x = Math.PI / 2;
      band.position.y = -0.08;
      armGroup.add(band);
    }

    const elbowPivot = new THREE.Group();
    elbowPivot.position.set(0, -0.145, 0);
    armGroup.add(elbowPivot);

    const elbowBall = new THREE.Mesh(
      SHARED_GEO.jointBall,
      avatar.outfit === 'dino' || avatar.outfit === 'tiger' ? outfitMat : jointMat
    );
    elbowBall.scale.setScalar(0.86);
    elbowPivot.add(elbowBall);

    const forearmMat =
      avatar.outfit === 'explorer'
        ? skinMat
        : avatar.outfit === 'cyber'
        ? outfitMat
        : sleeveMat;
    const forearm = new THREE.Mesh(SHARED_GEO.forearm, forearmMat);
    forearm.position.y = -0.07;
    forearm.castShadow = castShadow;
    elbowPivot.add(forearm);

    const cuffMat =
      avatar.outfit === 'astronaut'
        ? orangeMat
        : avatar.outfit === 'shadow'
        ? crimsonMat
        : avatar.outfit === 'cyber'
        ? cyberCyanMat
        : avatar.outfit === 'diver'
        ? yellowMat
        : avatar.outfit === 'knight'
        ? metalMat
        : outfitAccentMat;
    const wristCuff = new THREE.Mesh(SHARED_GEO.wristCuff, cuffMat);
    wristCuff.rotation.x = Math.PI / 2;
    wristCuff.position.y = -0.132;
    elbowPivot.add(wristCuff);

    // Gloved or bare toy hands matching each outfit
    const handMat =
      avatar.outfit === 'astronaut'
        ? sneakerSoleMat
        : avatar.outfit === 'diver'
        ? yellowMat
        : avatar.outfit === 'cyber' || avatar.outfit === 'shadow'
        ? darkSlateMat
        : avatar.outfit === 'knight'
        ? lightArmorMat
        : avatar.outfit === 'steampunk'
        ? outfitMat
        : avatar.outfit === 'dino' || avatar.outfit === 'tiger'
        ? outfitMat
        : skinMat;

    const handGroup = new THREE.Group();
    handGroup.position.set(0, -0.18, 0.01);
    elbowPivot.add(handGroup);

    const palm = new THREE.Mesh(SHARED_GEO.palm, handMat);
    palm.scale.set(0.88, 0.92, 0.78);
    handGroup.add(palm);

    const thumb = new THREE.Mesh(SHARED_GEO.thumb, handMat);
    thumb.position.set(-xSign * 0.036, -0.008, 0.024);
    thumb.rotation.set(0.4, 0, xSign * 0.55);
    handGroup.add(thumb);

    for (let f = -1; f <= 1; f++) {
      const finger = new THREE.Mesh(SHARED_GEO.finger, handMat);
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

  // Back Accessories
  const backAccessoryPivot = new THREE.Group();
  backAccessoryPivot.position.set(0, 0.22, -0.205);
  torsoPivot.add(backAccessoryPivot);

  if (avatar.accessory === 'backpack') {
    const packMat = new THREE.MeshPhysicalMaterial({ color: '#4D7C0F', roughness: 0.55, clearcoat: 0.1 });
    const trimMat = new THREE.MeshStandardMaterial({ color: '#78350F', roughness: 0.6 });
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.13), packMat);
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.085, 0.14), trimMat);
    flap.position.y = 0.095;
    const bedroll = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.27, 14), creamMat);
    bedroll.rotation.z = Math.PI / 2;
    bedroll.position.set(0, 0.16, 0.01);
    backAccessoryPivot.add(pack, flap, bedroll);
  } else if (avatar.accessory === 'katana') {
    const katanaGroup = new THREE.Group();
    katanaGroup.rotation.z = -0.58;
    katanaGroup.position.set(0.02, 0.05, -0.045);
    const scabbard = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, 0.56, 10), darkSlateMat);
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 10), crimsonMat);
    hilt.position.y = 0.36;
    const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.018, 14), metalMat);
    guard.position.y = 0.275;
    katanaGroup.add(scabbard, hilt, guard);
    backAccessoryPivot.add(katanaGroup);
  } else if (avatar.accessory === 'scuba_tank') {
    const tank = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.24, 8, 14), yellowMat);
    tank.position.set(0, 0.02, -0.06);
    const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.05, 10), metalMat);
    valve.position.set(0, 0.22, -0.06);
    const band1 = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.012, 6, 16), darkSlateMat);
    band1.rotation.x = Math.PI / 2;
    band1.position.set(0, 0.09, -0.06);
    const band2 = band1.clone();
    band2.position.y = -0.06;
    const hose = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.014, 8, 14, Math.PI * 0.8), darkSlateMat);
    hose.position.set(0.09, 0.2, -0.01);
    hose.rotation.y = Math.PI / 2;
    backAccessoryPivot.add(tank, valve, band1, band2, hose);
  } else if (avatar.accessory === 'cape') {
    const cape = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.28, 0.5, 16, 1, true, Math.PI * 0.65, Math.PI * 0.7),
      new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.52, side: THREE.DoubleSide })
    );
    cape.position.set(0, -0.08, 0.04);
    cape.rotation.x = 0.14;
    backAccessoryPivot.add(cape);
  } else if (avatar.accessory === 'scarf') {
    const scarfMat = new THREE.MeshStandardMaterial({ color: '#F43F5E', roughness: 0.65 });
    const collarWrap = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.048, 10, 18), scarfMat);
    collarWrap.rotation.x = Math.PI / 2;
    collarWrap.position.y = 0.18;
    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.18, 6, 10), scarfMat);
    tail.position.set(0.09, 0.04, -0.02);
    tail.rotation.x = 0.28;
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
    for (const s of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 10), wingMat);
      wing.scale.set(1.3, 0.7, 0.16);
      wing.position.set(s * 0.22, 0.06, -0.02);
      wing.rotation.set(0.12, -s * 0.35, -s * 0.28);
      backAccessoryPivot.add(wing);
    }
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

  for (const xSign of [-1, 1]) {
    const cheek = new THREE.Mesh(SHARED_GEO.cheek, cheekMat);
    cheek.scale.set(1.2, 0.72, 0.22);
    cheek.position.set(xSign * 0.148, 0.008, 0.214);
    cheek.rotation.y = xSign * 0.44;
    headPivot.add(cheek);
  }

  const smileMat = new THREE.MeshStandardMaterial({ color: '#432818', roughness: 0.4 });
  const smile = new THREE.Mesh(SHARED_GEO.smile, smileMat);
  smile.position.set(0, 0.018, 0.252);
  smile.rotation.z = Math.PI * 1.11;
  headPivot.add(smile);

  // Cute & Cool Sculpted Hairstyles (all 6!)
  const fullCrownCovered = FULL_CROWN_HATS.has(avatar.hat);
  const topHairCoveredByHat =
    avatar.hat !== 'none' && avatar.hat !== 'headband' && avatar.hat !== 'crown';

  if (!fullCrownCovered) {
    // Base sculpted hair cap so no scalp gaps appear
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.262, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hairMat
    );
    hairCap.scale.set(1.07, 0.96, 1.03);
    hairCap.position.set(0, 0.088, -0.01);
    headPivot.add(hairCap);

    // Cute swept front bangs
    for (const bx of [-0.11, -0.03, 0.05, 0.12]) {
      const bang = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 10), hairMat);
      bang.scale.set(1.05, 0.72, 0.65);
      bang.position.set(bx, 0.215 - Math.abs(bx) * 0.15, 0.215 - Math.abs(bx) * 0.2);
      bang.rotation.z = -bx * 1.4;
      headPivot.add(bang);
    }

    if (avatar.hairstyle === 'bob') {
      for (const s of [-1, 1]) {
        const sideLock = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.12, 8, 12), hairMat);
        sideLock.position.set(s * 0.235, 0.055, 0.035);
        sideLock.rotation.z = s * 0.14;
        headPivot.add(sideLock);
      }
      const backBob = new THREE.Mesh(new THREE.SphereGeometry(0.245, 18, 12), hairMat);
      backBob.scale.set(1.04, 0.9, 0.65);
      backBob.position.set(0, 0.075, -0.13);
      headPivot.add(backBob);
    } else if (avatar.hairstyle === 'ponytail') {
      const tie = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.014, 8, 14), outfitMat);
      tie.position.set(0, 0.14, -0.255);
      tie.rotation.x = -0.45;
      const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.18, 8, 12), hairMat);
      tail.position.set(0, 0.065, -0.305);
      tail.rotation.x = -0.5;
      headPivot.add(tie, tail);
    } else if (!topHairCoveredByHat) {
      if (avatar.hairstyle === 'spiky') {
        const tuftOffsets: Array<[number, number, number, number, number]> = [
          [0, 0.34, 0.04, 0.2, 0],
          [-0.1, 0.325, 0.06, 0.25, 0.35],
          [0.1, 0.325, 0.06, 0.25, -0.35],
          [-0.14, 0.29, -0.04, -0.25, 0.45],
          [0.14, 0.29, -0.04, -0.25, -0.45],
          [0, 0.315, -0.1, -0.45, 0],
        ];
        for (const [tx, ty, tz, rx, rz] of tuftOffsets) {
          const tuft = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.075, 6, 10), hairMat);
          tuft.scale.set(1.0, 1.15, 0.85);
          tuft.position.set(tx, ty, tz);
          tuft.rotation.set(rx, 0, rz);
          headPivot.add(tuft);
        }
      } else if (avatar.hairstyle === 'mohawk') {
        for (let i = -2; i <= 2; i++) {
          const puff = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.08, 8, 10), hairMat);
          puff.position.set(0, 0.31 + (2 - Math.abs(i)) * 0.018, i * 0.072);
          puff.rotation.x = -0.35 + i * 0.12;
          headPivot.add(puff);
        }
      } else if (avatar.hairstyle === 'curly') {
        for (let i = 0; i < 12; i++) {
          const ang = (i / 12) * Math.PI * 2;
          const puff = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), hairMat);
          puff.position.set(Math.cos(ang) * 0.185, 0.225 + (i % 2) * 0.045, Math.sin(ang) * 0.185);
          headPivot.add(puff);
        }
        for (const cx of [-0.085, 0, 0.085]) {
          const topCurl = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), hairMat);
          topCurl.position.set(cx, 0.32, 0.02);
          headPivot.add(topCurl);
        }
      } else if (avatar.hairstyle === 'crown_cut') {
        const topBlock = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.245, 0.105, 22), hairMat);
        topBlock.position.set(0, 0.265, -0.005);
        const topBevel = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.024, 8, 22), hairMat);
        topBevel.rotation.x = Math.PI / 2;
        topBevel.position.set(0, 0.305, -0.005);
        headPivot.add(topBlock, topBevel);
      }
    }
  } else if (avatar.hat === 'helmet' && avatar.hairstyle === 'ponytail') {
    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.18, 8, 10), hairMat);
    tail.position.set(0, 0.02, -0.285);
    tail.rotation.x = -0.4;
    headPivot.add(tail);
  }

  // Hats, Hoods & Helmets (All 15 cute & cool 3D designs!)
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

    const browRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.268, 0.02, 10, 24, Math.PI * 0.84),
      outfitAccentMat
    );
    browRim.position.set(0, 0.012, 0.018);
    browRim.rotation.x = Math.PI / 2 - 0.12;
    browRim.rotation.z = -Math.PI * 0.08;
    helmetGroup.add(browRim);

    const ridge = new THREE.Mesh(
      new THREE.TorusGeometry(0.276, 0.014, 8, 22, Math.PI * 0.88),
      outfitAccentMat
    );
    ridge.rotation.y = Math.PI / 2;
    ridge.rotation.z = 0.14;
    helmetGroup.add(ridge);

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

    for (const xSign of [-1, 1]) {
      const earOuter = new THREE.Mesh(SHARED_GEO.helmetEarOuter, outfitAccentMat);
      earOuter.rotation.z = Math.PI / 2;
      earOuter.position.set(xSign * 0.285, -0.055, 0.01);
      const earInner = new THREE.Mesh(SHARED_GEO.helmetEarInner, jointMat);
      earInner.rotation.z = Math.PI / 2;
      earInner.position.set(xSign * 0.289, -0.055, 0.01);
      helmetGroup.add(earOuter, earInner);
    }
  } else if (avatar.hat === 'astro_helmet') {
    const astroGroup = new THREE.Group();
    astroGroup.position.set(0, 0.09, -0.01);
    headPivot.add(astroGroup);

    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(0.315, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.65),
      sneakerWhiteMat
    );
    shell.rotation.x = -0.35;
    shell.castShadow = castShadow;
    astroGroup.add(shell);

    const neckSeal = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.032, 10, 26), sneakerSoleMat);
    neckSeal.rotation.x = Math.PI / 2;
    neckSeal.position.y = -0.175;
    astroGroup.add(neckSeal);

    const visorRing = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.022, 10, 28), sneakerSoleMat);
    visorRing.position.set(0, -0.01, 0.205);
    astroGroup.add(visorRing);

    const glassBubble = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.45),
      new THREE.MeshPhysicalMaterial({
        color: '#E0F2FE',
        transparent: true,
        opacity: 0.22,
        roughness: 0.05,
        clearcoat: 1.0,
      })
    );
    glassBubble.rotation.x = Math.PI / 2;
    glassBubble.position.set(0, -0.01, 0.14);
    astroGroup.add(glassBubble);

    for (const xSign of [-1, 1]) {
      const earPod = new THREE.Mesh(SHARED_GEO.helmetEarOuter, sneakerSoleMat);
      earPod.rotation.z = Math.PI / 2;
      earPod.position.set(xSign * 0.31, -0.02, -0.01);
      const antRod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.15, 8), sneakerSoleMat);
      antRod.position.set(xSign * 0.32, 0.09, -0.01);
      const antTip = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), orangeMat);
      antTip.position.set(xSign * 0.32, 0.17, -0.01);
      astroGroup.add(earPod, antRod, antTip);
    }
  } else if (avatar.hat === 'dino_hood') {
    const hoodGroup = new THREE.Group();
    hoodGroup.position.set(0, 0.09, -0.01);
    headPivot.add(hoodGroup);

    const dinoMat = outfitMat.color.equals(new THREE.Color('#38BDF8'))
      ? new THREE.MeshPhysicalMaterial({ color: '#84CC16', roughness: 0.42, clearcoat: 0.14 })
      : outfitMat;
    const hoodDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.288, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.62),
      dinoMat
    );
    hoodDome.rotation.x = -0.3;
    hoodDome.castShadow = castShadow;
    hoodGroup.add(hoodDome);

    const snoutBump = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), dinoMat);
    snoutBump.scale.set(1.2, 0.55, 0.85);
    snoutBump.position.set(0, 0.175, 0.21);
    hoodGroup.add(snoutBump);

    for (const nx of [-0.05, 0.05]) {
      const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), darkSlateMat);
      nostril.position.set(nx, 0.185, 0.325);
      hoodGroup.add(nostril);
    }

    // 6 adorable white jagged dino teeth framing upper face
    for (let i = -2.5; i <= 2.5; i += 1) {
      const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.055, 8), sneakerWhiteMat);
      const ang = i * 0.24;
      tooth.position.set(Math.sin(ang) * 0.19, 0.135 - Math.abs(i) * 0.012, 0.235 - Math.abs(i) * 0.02);
      tooth.rotation.x = Math.PI - 0.15;
      tooth.rotation.z = -ang * 0.35;
      hoodGroup.add(tooth);
    }

    for (let i = 0; i < 4; i++) {
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.085, 10), creamMat);
      const ang = 0.2 + i * 0.42;
      sp.position.set(0, Math.cos(ang) * 0.31, -Math.sin(ang) * 0.31 + 0.04);
      sp.rotation.x = -ang;
      hoodGroup.add(sp);
    }
  } else if (avatar.hat === 'ninja_hood') {
    const ninjaGroup = new THREE.Group();
    ninjaGroup.position.set(0, 0.075, 0);
    headPivot.add(ninjaGroup);

    const hoodCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.275, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
      darkSlateMat
    );
    hoodCap.scale.set(1.07, 0.96, 1.03);
    hoodCap.position.y = 0.03;
    ninjaGroup.add(hoodCap);

    // Lower cloth mask covering nose/mouth while leaving expressive eyes clear
    const mask = new THREE.Mesh(
      new THREE.SphereGeometry(0.272, 24, 14, 0, Math.PI * 2, Math.PI * 0.58, Math.PI * 0.34),
      darkSlateMat
    );
    mask.scale.set(1.07, 0.96, 1.05);
    ninjaGroup.add(mask);

    // Determined angled ninja eyebrows above eyes
    for (const sx of [-1, 1]) {
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.018, 0.018), darkSlateMat);
      brow.position.set(sx * 0.09, 0.052, 0.262);
      brow.rotation.z = -sx * 0.28;
      ninjaGroup.add(brow);
    }

    // Crimson headband + gold etched forehead plate + trailing ribbons
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.03, 10, 26), crimsonMat);
    band.rotation.x = Math.PI / 2;
    band.scale.set(1.06, 1.02, 1.0);
    band.position.y = 0.11;
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.062, 0.025), metalMat);
    plate.position.set(0, 0.115, 0.268);
    ninjaGroup.add(band, plate);

    for (const tIdx of [0, 1]) {
      const ribbon = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.16, 4, 8), crimsonMat);
      ribbon.position.set(0.21 + tIdx * 0.04, 0.06 - tIdx * 0.05, -0.2);
      ribbon.rotation.set(-0.4, 0.2, -0.75 - tIdx * 0.25);
      ninjaGroup.add(ribbon);
    }
  } else if (avatar.hat === 'cyber_helmet') {
    const cyberGroup = new THREE.Group();
    cyberGroup.position.set(0, 0.095, -0.01);
    headPivot.add(cyberGroup);

    const dome = new THREE.Mesh(SHARED_GEO.helmetDome, darkSlateMat);
    dome.scale.set(1.09, 0.96, 1.05);
    dome.castShadow = castShadow;
    cyberGroup.add(dome);

    const backWrap = new THREE.Mesh(SHARED_GEO.helmetBack, darkSlateMat);
    backWrap.scale.set(1.09, 1.0, 1.05);
    backWrap.position.y = -0.065;
    cyberGroup.add(backWrap);

    const neonCrest = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.09, 0.34), outfitMat);
    neonCrest.position.set(0, 0.265, -0.01);
    const crestTrim = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.04, 0.355), yellowMat);
    crestTrim.position.set(0, 0.295, -0.01);
    cyberGroup.add(neonCrest, crestTrim);

    // Side glowing headphones
    for (const xSign of [-1, 1]) {
      const phone = new THREE.Mesh(SHARED_GEO.helmetEarOuter, darkSlateMat);
      phone.rotation.z = Math.PI / 2;
      phone.position.set(xSign * 0.29, -0.035, 0.01);
      const glow = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.012, 8, 18), cyberCyanMat);
      glow.rotation.y = Math.PI / 2;
      glow.position.set(xSign * 0.305, -0.035, 0.01);
      cyberGroup.add(phone, glow);
    }

    // Wide translucent glowing cyan holographic visor directly across the eyes
    const holoVisor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.125, 24, 1, true, -Math.PI * 0.36, Math.PI * 0.72),
      new THREE.MeshPhysicalMaterial({
        color: '#22D3EE',
        emissive: '#06B6D4',
        emissiveIntensity: 0.72,
        transparent: true,
        opacity: 0.74,
        roughness: 0.06,
        clearcoat: 1.0,
        side: THREE.DoubleSide,
      })
    );
    holoVisor.position.set(0, -0.085, 0.025);
    const visorTopBar = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.013, 8, 22, Math.PI * 0.72),
      outfitMat
    );
    visorTopBar.rotation.x = Math.PI / 2;
    visorTopBar.rotation.z = -Math.PI * 0.36 + Math.PI / 2;
    visorTopBar.position.set(0, -0.024, 0.025);
    const visorBottomBar = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.012, 8, 22, Math.PI * 0.72),
      cyberCyanMat
    );
    visorBottomBar.rotation.x = Math.PI / 2;
    visorBottomBar.rotation.z = -Math.PI * 0.36 + Math.PI / 2;
    visorBottomBar.position.set(0, -0.146, 0.025);
    cyberGroup.add(holoVisor, visorTopBar, visorBottomBar);
  } else if (avatar.hat === 'safari_hat') {
    const khakiMat = new THREE.MeshPhysicalMaterial({
      color: '#D6C79C',
      roughness: 0.52,
      clearcoat: 0.08,
    });
    const leatherMat = new THREE.MeshStandardMaterial({ color: '#78350F', roughness: 0.6 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.44, 0.026, 26), khakiMat);
    brim.position.set(0, 0.255, 0.01);
    brim.castShadow = castShadow;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.265, 0.16, 22), khakiMat);
    crown.position.set(0, 0.33, 0);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.265, 0.042, 22), leatherMat);
    band.position.set(0, 0.275, 0);
    const feather = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.11, 6, 8), sneakerWhiteMat);
    feather.scale.set(0.55, 1.0, 1.2);
    feather.position.set(-0.24, 0.35, 0.06);
    feather.rotation.set(0.2, 0, 0.42);
    headPivot.add(brim, crown, band, feather);
  } else if (avatar.hat === 'tiger_hood') {
    const tigerGroup = new THREE.Group();
    tigerGroup.position.set(0, 0.085, 0);
    headPivot.add(tigerGroup);

    const hood = new THREE.Mesh(
      new THREE.SphereGeometry(0.285, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.58),
      outfitMat
    );
    hood.rotation.x = -0.22;
    hood.castShadow = castShadow;
    tigerGroup.add(hood);

    // Cute round tiger ears
    for (const ex of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.08, 14, 12), outfitMat);
      ear.scale.set(1.0, 1.0, 0.55);
      ear.position.set(ex * 0.21, 0.23, 0.01);
      const earInner = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 10), creamMat);
      earInner.scale.set(1.0, 1.0, 0.45);
      earInner.position.set(ex * 0.21, 0.23, 0.032);
      tigerGroup.add(ear, earInner);
    }

    // Forehead tiger stripes
    for (const sx of [-0.07, 0, 0.07]) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.075, 0.025), darkSlateMat);
      stripe.position.set(sx, 0.21, 0.235);
      stripe.rotation.x = -0.45;
      tigerGroup.add(stripe);
    }

    // Cute puffy white cheek tufts flanking lower face
    for (const cx of [-1, 1]) {
      const cheekTuft = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), creamMat);
      cheekTuft.scale.set(1.15, 0.8, 0.6);
      cheekTuft.position.set(cx * 0.21, -0.055, 0.16);
      tigerGroup.add(cheekTuft);
    }
  } else if (avatar.hat === 'knight_helm') {
    const knightGroup = new THREE.Group();
    knightGroup.position.set(0, 0.115, -0.01);
    headPivot.add(knightGroup);

    const dome = new THREE.Mesh(SHARED_GEO.helmetDome, lightArmorMat);
    dome.scale.set(1.09, 0.98, 1.05);
    dome.castShadow = castShadow;
    knightGroup.add(dome);

    const backWrap = new THREE.Mesh(SHARED_GEO.helmetBack, lightArmorMat);
    backWrap.scale.set(1.09, 1.0, 1.05);
    backWrap.position.y = -0.065;
    knightGroup.add(backWrap);

    const goldRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.274, 0.016, 8, 24, Math.PI * 0.88),
      metalMat
    );
    goldRim.position.set(0, 0.015, 0.018);
    goldRim.rotation.x = Math.PI / 2 - 0.12;
    goldRim.rotation.z = -Math.PI * 0.06;
    knightGroup.add(goldRim);

    // Raised slotted steel brow visor grille
    const visorBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.282, 0.282, 0.11, 20, 1, false, -Math.PI * 0.28, Math.PI * 0.56),
      lightArmorMat
    );
    visorBar.position.set(0, 0.085, 0.025);
    visorBar.rotation.x = -0.25;
    knightGroup.add(visorBar);

    for (const sx of [-0.095, -0.032, 0.032, 0.095]) {
      const slot = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.078, 0.028), darkSlateMat);
      slot.position.set(sx, 0.085, 0.295 - Math.abs(sx) * 0.35);
      knightGroup.add(slot);
    }

    // Sweeping royal-blue feather plume
    const plumeMat = new THREE.MeshPhysicalMaterial({ color: '#2563EB', roughness: 0.42, clearcoat: 0.15 });
    const plumeSocket = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.05, 12), metalMat);
    plumeSocket.position.set(0, 0.27, -0.01);
    knightGroup.add(plumeSocket);
    for (let i = 0; i < 4; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.068 - i * 0.008, 12, 10), plumeMat);
      puff.scale.set(0.85, 1.15, 1.35);
      puff.position.set(0, 0.34 + (i === 1 ? 0.035 : -i * 0.015), -0.03 - i * 0.055);
      knightGroup.add(puff);
    }
  } else if (avatar.hat === 'diver_mask') {
    const diverGroup = new THREE.Group();
    diverGroup.position.set(0, 0.085, 0);
    headPivot.add(diverGroup);

    const scubaHood = new THREE.Mesh(
      new THREE.SphereGeometry(0.275, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
      outfitMat
    );
    scubaHood.scale.set(1.07, 0.96, 1.03);
    scubaHood.position.y = 0.035;
    diverGroup.add(scubaHood);

    // Chunky yellow diving mask framing eyes cleanly
    const goggleFrame = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.026, 10, 24), yellowMat);
    goggleFrame.scale.set(1.3, 0.75, 1.0);
    goggleFrame.position.set(0, 0.004, 0.252);
    const goggleLens = new THREE.Mesh(
      new THREE.CylinderGeometry(0.155, 0.155, 0.016, 20),
      new THREE.MeshPhysicalMaterial({
        color: '#BAE6FD',
        transparent: true,
        opacity: 0.32,
        roughness: 0.06,
        clearcoat: 1.0,
      })
    );
    goggleLens.rotation.x = Math.PI / 2;
    goggleLens.scale.set(1.24, 1.0, 0.68);
    goggleLens.position.set(0, 0.004, 0.246);
    diverGroup.add(goggleFrame, goggleLens);

    // Regulator mouthpiece at lower face + tall snorkel tube on right
    const regulator = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.045, 16), darkSlateMat);
    regulator.rotation.x = Math.PI / 2;
    regulator.position.set(0, -0.105, 0.255);
    const regTrim = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.01, 8, 16), yellowMat);
    regTrim.position.set(0, -0.105, 0.278);
    const snorkelTube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.36, 12), yellowMat);
    snorkelTube.position.set(0.24, 0.12, 0.09);
    const snorkelBend = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 8, 14, Math.PI * 0.55), darkSlateMat);
    snorkelBend.position.set(0.13, -0.06, 0.16);
    snorkelBend.rotation.y = -Math.PI / 2;
    const snorkelTip = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.045, 12), outfitMat);
    snorkelTip.position.set(0.24, 0.305, 0.09);
    diverGroup.add(regulator, regTrim, snorkelTube, snorkelBend, snorkelTip);
  } else if (avatar.hat === 'aviator_hat') {
    const leatherMat = new THREE.MeshPhysicalMaterial({ color: '#78350F', roughness: 0.48, clearcoat: 0.12 });
    const leatherDark = new THREE.MeshStandardMaterial({ color: '#451A03', roughness: 0.6 });
    const capGroup = new THREE.Group();
    capGroup.position.set(0, 0.095, -0.005);
    headPivot.add(capGroup);

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.278, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
      leatherMat
    );
    dome.scale.set(1.07, 0.96, 1.04);
    dome.castShadow = castShadow;
    capGroup.add(dome);

    for (const s of [-1, 1]) {
      const flap = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.12, 8, 12), leatherMat);
      flap.scale.set(0.45, 1.0, 1.15);
      flap.position.set(s * 0.275, -0.09, 0.01);
      const disc = new THREE.Mesh(SHARED_GEO.helmetEarOuter, leatherDark);
      disc.rotation.z = Math.PI / 2;
      disc.position.set(s * 0.28, -0.04, 0.01);
      const brass = new THREE.Mesh(SHARED_GEO.helmetEarInner, metalMat);
      brass.rotation.z = Math.PI / 2;
      brass.position.set(s * 0.284, -0.04, 0.01);
      capGroup.add(flap, disc, brass);
    }

    // Dual brass-rimmed aviator goggles on forehead
    const goggleStrap = new THREE.Mesh(new THREE.TorusGeometry(0.268, 0.02, 8, 24), leatherDark);
    goggleStrap.rotation.x = Math.PI / 2;
    goggleStrap.position.set(0, 0.11, 0);
    capGroup.add(goggleStrap);
    for (const gx of [-0.092, 0.092]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.016, 10, 18), metalMat);
      rim.position.set(gx, 0.135, 0.242);
      rim.rotation.x = -0.25;
      const lens = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 0.02, 16),
        new THREE.MeshPhysicalMaterial({ color: '#BAE6FD', roughness: 0.12, metalness: 0.4, clearcoat: 0.85 })
      );
      lens.rotation.x = Math.PI / 2 - 0.25;
      lens.position.set(gx, 0.135, 0.238);
      capGroup.add(rim, lens);
    }
  } else if (avatar.hat === 'cap') {
    const capDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.268, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
      outfitMat
    );
    capDome.scale.set(1.07, 0.96, 1.04);
    capDome.position.y = 0.125;
    capDome.castShadow = castShadow;
    const brim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.26, 0.028, 20, 1, false, -Math.PI * 0.36, Math.PI * 0.72),
      outfitAccentMat
    );
    brim.position.set(0, 0.16, 0.165);
    brim.rotation.x = 0.08;
    const emblem = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.018, 16), sneakerWhiteMat);
    emblem.rotation.x = Math.PI / 2;
    emblem.position.set(0, 0.245, 0.255);
    const button = new THREE.Mesh(SHARED_GEO.helmetRivet, outfitAccentMat);
    button.scale.setScalar(1.5);
    button.position.set(0, 0.382, 0);
    headPivot.add(capDome, brim, emblem, button);
  } else if (avatar.hat === 'crown') {
    const velvet = new THREE.Mesh(new THREE.SphereGeometry(0.175, 16, 12), crimsonMat);
    velvet.scale.set(1.0, 0.7, 1.0);
    velvet.position.y = 0.33;
    const band = new THREE.Mesh(SHARED_GEO.crownBand, metalMat);
    band.position.y = 0.315;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), crimsonMat);
    gem.position.set(0, 0.315, 0.185);
    headPivot.add(velvet, band, gem);
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      const pt = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.105, 10), metalMat);
      pt.position.set(Math.cos(ang) * 0.16, 0.405, Math.sin(ang) * 0.16);
      const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), sneakerWhiteMat);
      pearl.position.set(Math.cos(ang) * 0.16, 0.46, Math.sin(ang) * 0.16);
      headPivot.add(pt, pearl);
    }
  } else if (avatar.hat === 'tophat') {
    const brim = new THREE.Mesh(SHARED_GEO.hatBrim, darkSlateMat);
    brim.position.y = 0.275;
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.195, 0.28, 22), darkSlateMat);
    cyl.position.y = 0.415;
    const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.204, 0.202, 0.052, 22), crimsonMat);
    ribbon.position.y = 0.325;
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.055, 0.025), metalMat);
    buckle.position.set(0, 0.325, 0.205);
    headPivot.add(brim, cyl, ribbon, buckle);
  } else if (avatar.hat === 'headband') {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.258, 0.032, 10, 24), crimsonMat);
    band.rotation.x = Math.PI / 2;
    band.scale.set(1.06, 1.02, 1.0);
    band.position.y = 0.175;
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.055, 0.024), metalMat);
    crest.position.set(0, 0.175, 0.268);
    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.12, 4, 8), crimsonMat);
    tail.position.set(0.21, 0.13, -0.19);
    tail.rotation.set(-0.35, 0.2, -0.7);
    headPivot.add(band, crest, tail);
  } else if (avatar.hat === 'wizard_hat') {
    const wizMat = new THREE.MeshPhysicalMaterial({ color: '#4338CA', roughness: 0.46, clearcoat: 0.12 });
    const brim = new THREE.Mesh(SHARED_GEO.hatBrim, wizMat);
    brim.scale.set(1.08, 1.0, 1.08);
    brim.position.y = 0.275;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.3, 20), wizMat);
    cone.position.set(0, 0.42, 0);
    cone.rotation.z = -0.12;
    const bentTip = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.18, 14), wizMat);
    bentTip.position.set(0.065, 0.56, -0.02);
    bentTip.rotation.z = -0.62;
    const wizBand = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.205, 0.05, 20), metalMat);
    wizBand.position.y = 0.31;
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), yellowMat);
    star.position.set(0, 0.32, 0.215);
    headPivot.add(brim, cone, bentTip, wizBand, star);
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

  // Shield indicator rings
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

  // Floating 1st-Place Leader Crown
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
      const breath = Math.sin(t * 2.3);
      const sway = Math.sin(t * 1.15);
      rig.bodyPivot.position.y = breath * 0.014;
      rig.bodyPivot.position.x = sway * 0.016;
      rig.torsoPivot.rotation.z = sway * 0.032;
      rig.torsoPivot.scale.set(1 + breath * 0.014, 1 - breath * 0.01, 1 + breath * 0.014);
      rig.headPivot.rotation.y = Math.sin(t * 0.9) * 0.13;
      rig.headPivot.rotation.z = -sway * 0.045;
      rig.headPivot.rotation.x = Math.sin(t * 1.6) * 0.035;

      rig.leftArm.rotation.z = -0.16 - breath * 0.035;
      rig.rightArm.rotation.z = 0.16 + breath * 0.035;
      rig.leftArm.rotation.x = -0.06;
      rig.rightArm.rotation.x = -0.06;
      rig.leftElbow.rotation.x = -0.24 - breath * 0.05;
      rig.rightElbow.rotation.x = -0.24 - breath * 0.05;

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

      rig.leftLeg.rotation.x = s * 0.62;
      rig.rightLeg.rotation.x = -s * 0.62;
      rig.leftKnee.rotation.x = Math.max(0.08, -s * 0.72 + (c > 0 ? c * 0.32 : 0));
      rig.rightKnee.rotation.x = Math.max(0.08, s * 0.72 + (c < 0 ? -c * 0.32 : 0));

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

      rig.leftArm.rotation.x = -1.75 + s * 0.75;
      rig.rightArm.rotation.x = -1.75 - s * 0.75;
      rig.leftArm.rotation.z = -0.18;
      rig.rightArm.rotation.z = 0.18;
      rig.leftElbow.rotation.x = -0.55 - Math.max(0, s) * 0.55;
      rig.rightElbow.rotation.x = -0.55 - Math.max(0, -s) * 0.55;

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
