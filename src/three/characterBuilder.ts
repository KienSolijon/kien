import * as THREE from 'three';
import type { AvatarConfig, EmoteType, VictoryDanceType } from '../game/types';

export type CharacterAnimMode = 'idle' | 'walk' | 'climb' | 'slide' | 'eaten' | 'emote' | 'victory';

export interface CharacterRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  shieldRing: THREE.Mesh;
  snakeWardRing: THREE.Mesh;
  leaderCrown: THREE.Group;
  shadowDisc: THREE.Mesh;
  emoteMode: EmoteType;
  victoryMode: VictoryDanceType;
  configKey: string;
}

const SHARED_GEO = {
  head: new THREE.SphereGeometry(0.24, 18, 16),
  eye: new THREE.SphereGeometry(0.036, 10, 10),
  pupil: new THREE.SphereGeometry(0.018, 8, 8),
  torso: new THREE.CylinderGeometry(0.18, 0.21, 0.42, 14),
  limb: new THREE.CapsuleGeometry(0.065, 0.22, 6, 10),
  shoe: new THREE.BoxGeometry(0.13, 0.09, 0.21),
  hatBrim: new THREE.CylinderGeometry(0.32, 0.32, 0.035, 18),
  crownBand: new THREE.CylinderGeometry(0.19, 0.17, 0.11, 12),
  cone: new THREE.ConeGeometry(0.22, 0.38, 14),
  ring: new THREE.TorusGeometry(0.42, 0.035, 8, 28),
  shadow: new THREE.CircleGeometry(0.34, 20),
};

export function getAvatarConfigKey(avatar: AvatarConfig): string {
  return JSON.stringify(avatar);
}

export function buildCharacterRig(
  avatar: AvatarConfig,
  shadowTexture: THREE.Texture,
  castShadow = true
): CharacterRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const skinMat = new THREE.MeshStandardMaterial({
    color: avatar.skinTone,
    roughness: 0.65,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: avatar.hairColor,
    roughness: 0.55,
    metalness: 0.05,
  });
  const outfitMat = new THREE.MeshStandardMaterial({
    color: avatar.outfitColor,
    roughness: 0.45,
    metalness: 0.08,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: avatar.outfit === 'royal' ? '#FBBF24' : avatar.outfit === 'astronaut' ? '#E2E8F0' : '#1E293B',
    roughness: avatar.outfit === 'royal' ? 0.22 : 0.4,
    metalness: avatar.outfit === 'royal' ? 0.8 : 0.2,
  });
  const shoeColor =
    avatar.shoes === 'rocket_boots'
      ? '#EF4444'
      : avatar.shoes === 'boots'
      ? '#78350F'
      : avatar.shoes === 'loafers'
      ? '#1E293B'
      : '#F8FAFC';
  const shoeMat = new THREE.MeshStandardMaterial({
    color: shoeColor,
    roughness: 0.35,
    metalness: avatar.shoes === 'rocket_boots' ? 0.65 : 0.1,
  });

  // Contact shadow disc grounded at y = 0.015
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

  // Legs + Shoes
  const buildLeg = (xSign: number) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(xSign * 0.11, 0.36, 0);

    const legMesh = new THREE.Mesh(SHARED_GEO.limb, trimMat);
    legMesh.position.y = -0.14;
    legGroup.add(legMesh);

    const shoeMesh = new THREE.Mesh(SHARED_GEO.shoe, shoeMat);
    shoeMesh.position.set(0, -0.31, 0.04);
    legGroup.add(shoeMesh);

    if (avatar.shoes === 'rocket_boots') {
      const jet = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.06, 0.08, 8),
        new THREE.MeshStandardMaterial({
          color: '#38BDF8',
          emissive: '#0284C7',
          emissiveIntensity: 0.8,
          roughness: 0.25,
          metalness: 0.6,
        })
      );
      jet.position.set(0, -0.32, -0.07);
      legGroup.add(jet);
    }

    return legGroup;
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);
  bodyPivot.add(leftLeg, rightLeg);

  // Torso + Outfit detail
  const torso = new THREE.Mesh(SHARED_GEO.torso, outfitMat);
  torso.position.y = 0.56;
  torso.castShadow = castShadow;
  bodyPivot.add(torso);

  // Belt / Collar / Outfit accent
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.215, 0.06, 14), trimMat);
  belt.position.y = 0.43;
  bodyPivot.add(belt);

  if (avatar.outfit === 'wizard') {
    const robe = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.34, 14, 1, true), outfitMat);
    robe.position.y = 0.32;
    robe.castShadow = castShadow;
    bodyPivot.add(robe);
  } else if (avatar.outfit === 'royal') {
    const buckle = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.11, 0.04),
      new THREE.MeshStandardMaterial({ color: '#FDE047', metalness: 0.85, roughness: 0.2 })
    );
    buckle.position.set(0, 0.58, 0.19);
    bodyPivot.add(buckle);
  } else if (avatar.outfit === 'astronaut') {
    const chestPack = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.08), trimMat);
    chestPack.position.set(0, 0.58, 0.17);
    bodyPivot.add(chestPack);
  } else if (avatar.outfit === 'pirate') {
    const sash = new THREE.Mesh(
      new THREE.TorusGeometry(0.19, 0.032, 8, 16),
      new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.4 })
    );
    sash.rotation.x = Math.PI / 2.2;
    sash.position.y = 0.52;
    bodyPivot.add(sash);
  }

  // Arms
  const buildArm = (xSign: number) => {
    const armGroup = new THREE.Group();
    armGroup.position.set(xSign * 0.25, 0.72, 0);

    const sleeve = new THREE.Mesh(SHARED_GEO.limb, outfitMat);
    sleeve.position.y = -0.14;
    armGroup.add(sleeve);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), skinMat);
    hand.position.y = -0.29;
    armGroup.add(hand);
    return armGroup;
  };
  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);
  bodyPivot.add(leftArm, rightArm);

  // Back Accessories
  if (avatar.accessory === 'backpack') {
    const pack = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.3, 0.15),
      new THREE.MeshStandardMaterial({ color: '#D97706', roughness: 0.75 })
    );
    pack.position.set(0, 0.57, -0.22);
    bodyPivot.add(pack);
  } else if (avatar.accessory === 'cape') {
    const cape = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.48, 0.04),
      new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.6, side: THREE.DoubleSide })
    );
    cape.position.set(0, 0.52, -0.22);
    cape.rotation.x = 0.16;
    bodyPivot.add(cape);
  } else if (avatar.accessory === 'scarf') {
    const scarfMat = new THREE.MeshStandardMaterial({ color: '#F43F5E', roughness: 0.7 });
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.055, 8, 16), scarfMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.77;
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.26, 0.04), scarfMat);
    tail.position.set(0.1, 0.64, -0.19);
    tail.rotation.x = 0.2;
    bodyPivot.add(collar, tail);
  } else if (avatar.accessory === 'wings') {
    const wingMat = new THREE.MeshStandardMaterial({
      color: '#F8FAFC',
      emissive: '#38BDF8',
      emissiveIntensity: 0.25,
      roughness: 0.3,
      metalness: 0.2,
    });
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.03), wingMat);
    wingL.position.set(-0.22, 0.63, -0.2);
    wingL.rotation.set(0.15, -0.4, 0.28);
    const wingR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.03), wingMat);
    wingR.position.set(0.22, 0.63, -0.2);
    wingR.rotation.set(0.15, 0.4, -0.28);
    bodyPivot.add(wingL, wingR);
  }

  // Head & Face
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.96, 0);
  bodyPivot.add(headPivot);

  const head = new THREE.Mesh(SHARED_GEO.head, skinMat);
  head.castShadow = castShadow;
  headPivot.add(head);

  // Eyes
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.2 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.15 });
  for (const xSign of [-1, 1]) {
    const eye = new THREE.Mesh(SHARED_GEO.eye, whiteMat);
    eye.position.set(xSign * 0.085, 0.03, 0.215);
    const pupil = new THREE.Mesh(SHARED_GEO.pupil, pupilMat);
    pupil.position.set(xSign * 0.085, 0.03, 0.242);
    headPivot.add(eye, pupil);
  }

  // Smile / Nose accent
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), skinMat);
  nose.position.set(0, -0.02, 0.245);
  headPivot.add(nose);

  // Hairstyle
  if (avatar.hairstyle === 'spiky') {
    for (let i = 0; i < 6; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.18, 6), hairMat);
      const ang = (i / 6) * Math.PI * 2;
      spike.position.set(Math.cos(ang) * 0.11, 0.22, Math.sin(ang) * 0.11);
      spike.rotation.z = -Math.cos(ang) * 0.45;
      spike.rotation.x = Math.sin(ang) * 0.45;
      headPivot.add(spike);
    }
  } else if (avatar.hairstyle === 'mohawk') {
    for (let i = -2; i <= 2; i++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.1), hairMat);
      fin.position.set(0, 0.22 + (2 - Math.abs(i)) * 0.02, i * 0.08);
      headPivot.add(fin);
    }
  } else if (avatar.hairstyle === 'bob') {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.255, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
    cap.position.y = 0.02;
    headPivot.add(cap);
  } else if (avatar.hairstyle === 'ponytail') {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.245, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat);
    cap.position.y = 0.03;
    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.22, 6, 8), hairMat);
    tail.position.set(0, -0.02, -0.26);
    tail.rotation.x = -0.35;
    headPivot.add(cap, tail);
  } else if (avatar.hairstyle === 'curly') {
    for (let i = 0; i < 9; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), hairMat);
      const ang = (i / 9) * Math.PI * 2;
      puff.position.set(Math.cos(ang) * 0.16, 0.14 + (i % 2) * 0.06, Math.sin(ang) * 0.16);
      headPivot.add(puff);
    }
  } else if (avatar.hairstyle === 'crown_cut') {
    const crest = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.12, 16), hairMat);
    crest.position.y = 0.18;
    headPivot.add(crest);
  }

  // Hat
  if (avatar.hat === 'cap') {
    const capMat = new THREE.MeshStandardMaterial({ color: avatar.outfitColor, roughness: 0.45 });
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.255, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
      capMat
    );
    dome.position.y = 0.06;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.03, 0.2), capMat);
    visor.position.set(0, 0.1, 0.22);
    headPivot.add(dome, visor);
  } else if (avatar.hat === 'crown') {
    const goldMat = new THREE.MeshStandardMaterial({ color: '#FACC15', metalness: 0.85, roughness: 0.2 });
    const band = new THREE.Mesh(SHARED_GEO.crownBand, goldMat);
    band.position.y = 0.25;
    headPivot.add(band);
    for (let i = 0; i < 5; i++) {
      const pt = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.1, 5), goldMat);
      const ang = (i / 5) * Math.PI * 2;
      pt.position.set(Math.cos(ang) * 0.16, 0.34, Math.sin(ang) * 0.16);
      headPivot.add(pt);
    }
  } else if (avatar.hat === 'tophat') {
    const blackMat = new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.45 });
    const brim = new THREE.Mesh(SHARED_GEO.hatBrim, blackMat);
    brim.position.y = 0.21;
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.2, 0.28, 16), blackMat);
    cyl.position.y = 0.35;
    const ribbon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.202, 0.202, 0.05, 16),
      new THREE.MeshStandardMaterial({ color: '#EF4444', roughness: 0.4 })
    );
    ribbon.position.y = 0.26;
    headPivot.add(brim, cyl, ribbon);
  } else if (avatar.hat === 'headband') {
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.245, 0.035, 8, 22),
      new THREE.MeshStandardMaterial({ color: '#EF4444', roughness: 0.5 })
    );
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.12;
    headPivot.add(band);
  } else if (avatar.hat === 'wizard_hat') {
    const wizMat = new THREE.MeshStandardMaterial({ color: '#4338CA', roughness: 0.55 });
    const brim = new THREE.Mesh(SHARED_GEO.hatBrim, wizMat);
    brim.position.y = 0.21;
    const cone = new THREE.Mesh(SHARED_GEO.cone, wizMat);
    cone.position.y = 0.4;
    cone.rotation.z = -0.1;
    headPivot.add(brim, cone);
  }

  // Glasses
  if (avatar.glasses !== 'none') {
    const frameMat = new THREE.MeshStandardMaterial({
      color: avatar.glasses === 'monocle' ? '#FBBF24' : '#0F172A',
      metalness: 0.7,
      roughness: 0.25,
    });
    if (avatar.glasses === 'visor') {
      const visor = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.1, 0.06),
        new THREE.MeshStandardMaterial({
          color: '#38BDF8',
          emissive: '#0284C7',
          emissiveIntensity: 0.45,
          roughness: 0.1,
          metalness: 0.85,
        })
      );
      visor.position.set(0, 0.04, 0.24);
      headPivot.add(visor);
    } else if (avatar.glasses === 'monocle') {
      const lens = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.014, 8, 16), frameMat);
      lens.position.set(0.09, 0.035, 0.245);
      headPivot.add(lens);
    } else {
      const lensMat = new THREE.MeshStandardMaterial({
        color: avatar.glasses === 'shades' ? '#09090B' : '#BAE6FD',
        roughness: 0.15,
        metalness: 0.5,
      });
      for (const xSign of [-1, 1]) {
        const rim = new THREE.Mesh(
          avatar.glasses === 'shades'
            ? new THREE.BoxGeometry(0.13, 0.09, 0.03)
            : new THREE.TorusGeometry(0.062, 0.012, 8, 16),
          avatar.glasses === 'shades' ? lensMat : frameMat
        );
        rim.position.set(xSign * 0.088, 0.035, 0.245);
        headPivot.add(rim);
      }
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.018, 0.02), frameMat);
      bridge.position.set(0, 0.04, 0.245);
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
  shieldRing.position.y = 0.55;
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
  snakeWardRing.position.y = 0.22;
  snakeWardRing.visible = false;
  root.add(snakeWardRing);

  // Floating 1st-Place Leader Crown above the player's head (clear of tall hats)
  const leaderCrown = new THREE.Group();
  leaderCrown.position.set(0, 1.66, 0);
  leaderCrown.visible = false;
  const leaderGoldMat = new THREE.MeshStandardMaterial({
    color: '#FACC15',
    emissive: '#D97706',
    emissiveIntensity: 0.42,
    metalness: 0.88,
    roughness: 0.18,
  });
  const crownRim = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.145, 0.085, 14), leaderGoldMat);
  leaderCrown.add(crownRim);
  for (let i = 0; i < 5; i++) {
    const pt = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.1, 5), leaderGoldMat);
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
    headPivot,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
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
  rig.headPivot.rotation.set(0, 0, 0);
  rig.leftArm.rotation.set(0, 0, 0);
  rig.rightArm.rotation.set(0, 0, 0);
  rig.leftLeg.rotation.set(0, 0, 0);
  rig.rightLeg.rotation.set(0, 0, 0);

  if (rig.shieldRing.visible) {
    rig.shieldRing.rotation.z = t * 1.8;
    rig.shieldRing.position.y = 0.55 + Math.sin(t * 3) * 0.06;
  }
  if (rig.snakeWardRing.visible) {
    rig.snakeWardRing.rotation.z = -t * 1.4;
  }
  if (rig.leaderCrown.visible) {
    rig.leaderCrown.rotation.y = t * 1.5;
    rig.leaderCrown.position.y = 1.66 + Math.sin(t * 2.8) * 0.05;
  }

  switch (mode) {
    case 'idle': {
      rig.bodyPivot.position.y = Math.sin(t * 2.4) * 0.02;
      rig.headPivot.rotation.y = Math.sin(t * 1.1) * 0.14;
      rig.leftArm.rotation.z = 0.12 + Math.sin(t * 2.4) * 0.04;
      rig.rightArm.rotation.z = -0.12 - Math.sin(t * 2.4) * 0.04;
      break;
    }
    case 'walk': {
      const freq = 11.5;
      const s = Math.sin(t * freq);
      const hop = Math.abs(s);
      rig.bodyPivot.position.y = hop * 0.14;
      rig.bodyPivot.scale.set(1 - hop * 0.06, 1 + hop * 0.08, 1 - hop * 0.06);
      rig.leftLeg.rotation.x = s * 0.65;
      rig.rightLeg.rotation.x = -s * 0.65;
      rig.leftArm.rotation.x = -s * 0.55;
      rig.rightArm.rotation.x = s * 0.55;
      rig.leftArm.rotation.z = 0.18;
      rig.rightArm.rotation.z = -0.18;
      break;
    }
    case 'climb': {
      const s = Math.sin(t * 14);
      const c = Math.cos(t * 14);
      rig.bodyPivot.rotation.x = -0.28;
      rig.bodyPivot.rotation.z = c * 0.08;
      rig.headPivot.rotation.x = -0.22;
      rig.leftArm.rotation.x = -1.95 + s * 0.85;
      rig.rightArm.rotation.x = -1.95 - s * 0.85;
      rig.leftArm.rotation.z = 0.16;
      rig.rightArm.rotation.z = -0.16;
      rig.leftLeg.rotation.x = -0.25 - s * 0.72;
      rig.rightLeg.rotation.x = -0.25 + s * 0.72;
      break;
    }
    case 'slide': {
      rig.bodyPivot.rotation.x = -0.45;
      rig.bodyPivot.rotation.z = Math.sin(t * 14) * 0.16;
      rig.leftArm.rotation.z = 1.1;
      rig.rightArm.rotation.z = -1.1;
      rig.leftLeg.rotation.x = -0.45;
      rig.rightLeg.rotation.x = -0.35;
      break;
    }
    case 'eaten': {
      // Frantic panic flailing while snapped up and swallowed down the snake
      const s = Math.sin(t * 24);
      const c = Math.cos(t * 19);
      rig.bodyPivot.rotation.x = -0.4 + s * 0.25;
      rig.bodyPivot.rotation.z = c * 0.35;
      rig.bodyPivot.rotation.y = Math.sin(t * 11) * 0.45;
      rig.headPivot.rotation.y = Math.sin(t * 28) * 0.45;
      rig.headPivot.rotation.x = -0.25 + c * 0.2;
      rig.leftArm.rotation.z = 2.1 + s * 0.65;
      rig.rightArm.rotation.z = -2.1 + s * 0.65;
      rig.leftArm.rotation.x = c * 0.9;
      rig.rightArm.rotation.x = -c * 0.9;
      rig.leftLeg.rotation.x = s * 0.95;
      rig.rightLeg.rotation.x = -s * 0.95;
      break;
    }
    case 'emote': {
      if (rig.emoteMode === 'wave') {
        const hop = Math.abs(Math.sin(t * 5.5));
        rig.bodyPivot.position.y = hop * 0.14;
        rig.bodyPivot.rotation.z = -0.1;
        rig.headPivot.rotation.z = 0.18;
        rig.headPivot.rotation.y = Math.sin(t * 4) * 0.22;
        rig.rightArm.rotation.z = -2.65 + Math.sin(t * 14) * 0.55;
        rig.rightArm.rotation.x = -0.35;
        rig.leftArm.rotation.z = 0.45;
      } else if (rig.emoteMode === 'cheer') {
        const hop = Math.abs(Math.sin(t * 8.5));
        rig.bodyPivot.position.y = hop * 0.36;
        rig.bodyPivot.rotation.y = Math.sin(t * 4.2) * 0.38;
        rig.headPivot.rotation.x = -0.18;
        rig.leftArm.rotation.z = 2.55 + Math.sin(t * 14) * 0.32;
        rig.rightArm.rotation.z = -2.55 - Math.sin(t * 14) * 0.32;
        rig.leftLeg.rotation.x = hop * 0.35;
        rig.rightLeg.rotation.x = -hop * 0.35;
      } else if (rig.emoteMode === 'laugh') {
        const cackle = Math.sin(t * 16);
        rig.bodyPivot.position.y = Math.abs(cackle) * 0.08;
        rig.bodyPivot.rotation.x = 0.2 + cackle * 0.22;
        rig.bodyPivot.rotation.z = Math.sin(t * 7) * 0.12;
        rig.headPivot.rotation.x = -0.35 + cackle * 0.22;
        rig.rightArm.rotation.x = -0.8 + cackle * 0.35;
        rig.rightArm.rotation.z = -0.35;
        rig.leftArm.rotation.z = 0.45;
        rig.leftLeg.rotation.x = -0.25;
        rig.rightLeg.rotation.x = -0.25;
      } else {
        // flex
        const pump = (Math.sin(t * 7.5) + 1) * 0.5;
        rig.bodyPivot.scale.set(1.12 + pump * 0.08, 1.04, 1.12 + pump * 0.08);
        rig.bodyPivot.rotation.y = Math.sin(t * 3) * 0.28;
        rig.headPivot.rotation.x = -0.12;
        rig.leftArm.rotation.z = 1.75;
        rig.rightArm.rotation.z = -1.75;
        rig.leftArm.rotation.x = -0.85 - pump * 0.45;
        rig.rightArm.rotation.x = -0.85 - pump * 0.45;
      }
      break;
    }
    case 'victory': {
      if (rig.victoryMode === 'spin_jump') {
        const hop = Math.abs(Math.sin(t * 5.5));
        rig.bodyPivot.position.y = hop * 0.42;
        rig.bodyPivot.rotation.y = t * 5;
        rig.leftArm.rotation.z = 2.4;
        rig.rightArm.rotation.z = -2.4;
      } else if (rig.victoryMode === 'disco') {
        rig.bodyPivot.position.y = Math.abs(Math.sin(t * 6)) * 0.15;
        rig.bodyPivot.rotation.z = Math.sin(t * 3) * 0.18;
        rig.rightArm.rotation.z = -2.3;
        rig.rightArm.rotation.x = Math.sin(t * 6) * 0.35;
        rig.leftArm.rotation.z = 0.4;
      } else if (rig.victoryMode === 'flip') {
        const jump = Math.abs(Math.sin(t * 3.5));
        rig.bodyPivot.position.y = jump * 0.55;
        rig.bodyPivot.rotation.x = t * 6.28;
      } else {
        // royal_bow
        rig.bodyPivot.rotation.x = (Math.sin(t * 2.5) + 1) * 0.28;
        rig.rightArm.rotation.x = -0.7;
        rig.leftArm.rotation.z = 0.5;
      }
      break;
    }
  }
}
