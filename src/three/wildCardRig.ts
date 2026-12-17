import * as THREE from 'three';
import type { WildCard } from '../game/types';
import {
  createWildCardBackTexture,
  createWildCardFrontTexture,
} from './proceduralTextures';

interface CardSlot {
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  frontMat: THREE.MeshStandardMaterial;
  backMat: THREE.MeshStandardMaterial;
  edgeMat: THREE.MeshStandardMaterial;
  frontTex: THREE.CanvasTexture | null;
  backTex: THREE.CanvasTexture;
}

export class WildCardRig3D {
  public readonly root = new THREE.Group();
  public readonly hitMeshes: THREE.Mesh[] = [];
  private slots: CardSlot[] = [];
  private maxAnisotropy: number;

  public visible = false;
  public hoveredIndex: number | null = null;
  public selectedIndex: number | null = null;
  public revealScale = 1.24;
  private revealElapsed = 0;
  private appearElapsed = 0;

  constructor(maxAnisotropy: number) {
    this.maxAnisotropy = maxAnisotropy;
    this.root.visible = false;

    const cardGeo = new THREE.BoxGeometry(1.75, 2.55, 0.08);

    for (let i = 0; i < 3; i++) {
      const group = new THREE.Group();
      const backTex = createWildCardBackTexture(
        i === 0 ? 'sunburst' : i === 1 ? 'serpent' : 'prism',
        maxAnisotropy
      );
      const backMat = new THREE.MeshStandardMaterial({
        color: '#ffffff',
        map: backTex,
        roughness: 0.32,
        metalness: 0.16,
      });
      const frontMat = new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.28,
        metalness: 0.14,
      });
      const edgeMat = new THREE.MeshStandardMaterial({
        color: '#FBBF24',
        emissive: '#B45309',
        emissiveIntensity: 0.18,
        roughness: 0.22,
        metalness: 0.82,
      });

      // BoxGeometry material order: +X, -X, +Y, -Y, +Z (front/back), -Z
      // Initially back faces camera (+Z) so backMat is at index 4 and frontMat is at index 5 (revealed on Y += PI flip)
      const mesh = new THREE.Mesh(cardGeo, [
        edgeMat,
        edgeMat,
        edgeMat,
        edgeMat,
        backMat,
        frontMat,
      ]);
      mesh.userData.cardIndex = i;
      group.add(mesh);
      this.root.add(group);
      this.hitMeshes.push(mesh);

      this.slots.push({
        group,
        hitMesh: mesh,
        frontMat,
        backMat,
        edgeMat,
        frontTex: null,
        backTex,
      });
    }
  }

  public show(choices: WildCard[], anchorX: number, anchorZ: number, cameraPos: THREE.Vector3) {
    this.visible = true;
    this.root.visible = true;
    this.hoveredIndex = null;
    this.selectedIndex = null;
    this.revealElapsed = 0;
    this.appearElapsed = 0;

    // Place 3 floating cards in front of the player's character facing the camera
    this.root.position.set(
      THREE.MathUtils.clamp(anchorX, -4.5, 4.5),
      2.65,
      THREE.MathUtils.clamp(anchorZ, -4.5, 4.5)
    );
    this.root.lookAt(cameraPos.x, 2.65, cameraPos.z);

    choices.forEach((card, i) => {
      const slot = this.slots[i];
      if (!slot) return;
      const newBack = createWildCardBackTexture(card.backStyle, this.maxAnisotropy);
      slot.backTex.dispose();
      slot.backTex = newBack;
      slot.backMat.map = newBack;
      slot.backMat.needsUpdate = true;

      slot.edgeMat.color.set('#FBBF24');
      slot.edgeMat.emissive.set('#B45309');
      slot.edgeMat.emissiveIntensity = 0.18;
      slot.group.position.set((i - 1) * 2.02, 0, 0);
      slot.group.rotation.set(0, 0, 0);
      slot.group.scale.setScalar(0.01);
    });
  }

  public reveal(selectedIndex: number, card: WildCard, blockedByShield: boolean) {
    this.selectedIndex = selectedIndex;
    this.revealElapsed = 0;
    const slot = this.slots[selectedIndex];
    if (!slot) return;

    const frontTex = createWildCardFrontTexture(card, blockedByShield, this.maxAnisotropy);
    if (slot.frontTex) slot.frontTex.dispose();
    slot.frontTex = frontTex;
    slot.frontMat.map = frontTex;
    slot.frontMat.needsUpdate = true;

    const isGood = blockedByShield || card.polarity === 'good';
    slot.edgeMat.color.set(isGood ? '#FACC15' : '#EF4444');
    slot.edgeMat.emissive.set(isGood ? '#10B981' : '#7F1D1D');
    slot.edgeMat.emissiveIntensity = 0.75;
  }

  public hide() {
    this.visible = false;
    this.root.visible = false;
    this.selectedIndex = null;
    this.hoveredIndex = null;
  }

  public update(dt: number, elapsed: number, cameraPos?: THREE.Vector3) {
    if (!this.visible) return;
    this.appearElapsed += dt;
    if (this.selectedIndex !== null) {
      this.revealElapsed += dt;
    } else if (cameraPos) {
      // Keep cards squared directly toward the player's camera as it zooms in
      this.root.lookAt(cameraPos.x, this.root.position.y, cameraPos.z);
    }

    for (let i = 0; i < 3; i++) {
      const slot = this.slots[i];
      const baseX = (i - 1) * 2.02;
      const appearScale = Math.min(1, this.appearElapsed * 4.5);

      if (this.selectedIndex === null) {
        const isHover = this.hoveredIndex === i;
        const targetY = Math.sin(elapsed * 2.4 + i * 1.1) * 0.14 + (isHover ? 0.36 : 0);
        const targetZ = isHover ? 0.55 : 0;
        const targetScale = appearScale * (isHover ? 1.16 : 1.0);
        const targetRotY = isHover ? 0 : Math.sin(elapsed * 1.4 + i) * 0.12;

        slot.edgeMat.emissive.set(isHover ? '#FACC15' : '#B45309');
        slot.edgeMat.emissiveIntensity = isHover ? 0.9 : 0.18;

        const damp = 1 - Math.exp(-11 * dt);
        slot.group.position.x = THREE.MathUtils.lerp(slot.group.position.x, baseX, damp);
        slot.group.position.y = THREE.MathUtils.lerp(slot.group.position.y, targetY, damp);
        slot.group.position.z = THREE.MathUtils.lerp(slot.group.position.z, targetZ, damp);
        slot.group.rotation.y = THREE.MathUtils.lerp(slot.group.rotation.y, targetRotY, damp);
        slot.group.scale.setScalar(THREE.MathUtils.lerp(slot.group.scale.x, targetScale, damp));
      } else if (this.selectedIndex === i) {
        // Selected card moves gently forward and flips 180 deg clearly for comfortable reading
        const damp = 1 - Math.exp(-3.6 * dt);
        slot.group.position.x = THREE.MathUtils.lerp(slot.group.position.x, 0, damp);
        slot.group.position.y = THREE.MathUtils.lerp(slot.group.position.y, 0.12, damp);
        slot.group.position.z = THREE.MathUtils.lerp(slot.group.position.z, 0.65, damp);
        slot.group.rotation.y = THREE.MathUtils.lerp(slot.group.rotation.y, Math.PI, damp);
        slot.group.scale.setScalar(THREE.MathUtils.lerp(slot.group.scale.x, this.revealScale, damp));
      } else {
        // Non-selected cards sink & shrink away smoothly
        const damp = 1 - Math.exp(-6.5 * dt);
        slot.group.position.y = THREE.MathUtils.lerp(slot.group.position.y, -1.2, damp);
        slot.group.scale.setScalar(THREE.MathUtils.lerp(slot.group.scale.x, 0.01, damp));
      }
    }
  }

  public dispose() {
    for (const s of this.slots) {
      s.hitMesh.geometry.dispose();
      s.frontMat.dispose();
      s.backMat.dispose();
      s.edgeMat.dispose();
      s.backTex.dispose();
      s.frontTex?.dispose();
    }
  }
}
