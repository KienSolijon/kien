import * as THREE from 'three';
import { tileToWorld3D } from '../game/boardData';
import type { NaturalDisasterEvent, NaturalDisasterId } from '../game/types';

export class DisasterEffectsRig3D {
  public readonly root = new THREE.Group();
  public boardShakeOffset = { x: 0, y: 0, z: 0 };
  public skyFlash = 0;

  private activeType: NaturalDisasterId | null = null;
  private timer = 0;
  private duration = 2.6;
  private targetCoords: Array<{ x: number; z: number }> = [];

  // Lightning strike bolts (up to 3 simultaneous target tiles)
  private bolts: THREE.Group[] = [];
  private boltRings: THREE.Mesh[] = [];
  private boltGeo: THREE.CylinderGeometry;
  private boltMat: THREE.MeshBasicMaterial;
  private ringGeo: THREE.RingGeometry;
  private ringMat: THREE.MeshBasicMaterial;

  // Tsunami sweeping water wave
  private tsunamiGroup = new THREE.Group();
  private waveBodyGeo: THREE.BoxGeometry;
  private waveCrestGeo: THREE.CylinderGeometry;
  private waveMat: THREE.MeshStandardMaterial;
  private foamMat: THREE.MeshBasicMaterial;

  // Tornado spinning funnel
  private tornadoGroup = new THREE.Group();
  private funnelRings: THREE.Mesh[] = [];
  private funnelGeo: THREE.TorusGeometry;
  private funnelMat: THREE.MeshStandardMaterial;

  // Meteor shower (up to 4 streaking fireballs)
  private meteors: THREE.Group[] = [];
  private meteorGeo: THREE.DodecahedronGeometry;
  private meteorMat: THREE.MeshStandardMaterial;
  private meteorTailGeo: THREE.ConeGeometry;
  private meteorTailMat: THREE.MeshBasicMaterial;

  // Blizzard frost ring overlay
  private blizzardGroup = new THREE.Group();
  private frostRing: THREE.Mesh;
  private frostMat: THREE.MeshBasicMaterial;

  constructor() {
    this.boltGeo = new THREE.CylinderGeometry(0.11, 0.16, 4.2, 6);
    this.boltMat = new THREE.MeshBasicMaterial({ color: '#E0F2FE', transparent: true, opacity: 0.95 });
    this.ringGeo = new THREE.RingGeometry(0.35, 0.92, 24);
    this.ringMat = new THREE.MeshBasicMaterial({
      color: '#38BDF8',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });

    for (let i = 0; i < 3; i++) {
      const bolt = new THREE.Group();
      for (let seg = 0; seg < 4; seg++) {
        const piece = new THREE.Mesh(this.boltGeo, this.boltMat);
        piece.position.set((seg % 2 === 0 ? 1 : -1) * 0.35, seg * 3.6 + 1.8, (seg % 2 === 0 ? -1 : 1) * 0.25);
        piece.rotation.z = (seg % 2 === 0 ? 1 : -1) * 0.22;
        bolt.add(piece);
      }
      bolt.visible = false;
      this.bolts.push(bolt);
      this.root.add(bolt);

      const ring = new THREE.Mesh(this.ringGeo, this.ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.09;
      ring.visible = false;
      this.boltRings.push(ring);
      this.root.add(ring);
    }

    // Tsunami
    this.waveBodyGeo = new THREE.BoxGeometry(17.2, 2.6, 2.4);
    this.waveCrestGeo = new THREE.CylinderGeometry(0.95, 0.95, 17.2, 16);
    this.waveMat = new THREE.MeshStandardMaterial({
      color: '#0284C7',
      emissive: '#0369A1',
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.78,
      roughness: 0.15,
    });
    this.foamMat = new THREE.MeshBasicMaterial({
      color: '#E0F2FE',
      transparent: true,
      opacity: 0.88,
    });
    const waveBody = new THREE.Mesh(this.waveBodyGeo, this.waveMat);
    waveBody.position.y = 1.1;
    const waveCrest = new THREE.Mesh(this.waveCrestGeo, this.foamMat);
    waveCrest.rotation.z = Math.PI / 2;
    waveCrest.position.set(0, 2.35, 0.75);
    this.tsunamiGroup.add(waveBody, waveCrest);
    this.tsunamiGroup.visible = false;
    this.root.add(this.tsunamiGroup);

    // Tornado
    this.funnelGeo = new THREE.TorusGeometry(0.85, 0.22, 8, 22);
    this.funnelMat = new THREE.MeshStandardMaterial({
      color: '#CBD5E1',
      transparent: true,
      opacity: 0.72,
      roughness: 0.7,
    });
    for (let r = 0; r < 9; r++) {
      const ring = new THREE.Mesh(this.funnelGeo, this.funnelMat);
      ring.rotation.x = Math.PI / 2;
      const sc = 0.45 + r * 0.28;
      ring.scale.set(sc, sc, 0.85);
      ring.position.y = 0.35 + r * 0.95;
      this.funnelRings.push(ring);
      this.tornadoGroup.add(ring);
    }
    this.tornadoGroup.visible = false;
    this.root.add(this.tornadoGroup);

    // Meteor Shower
    this.meteorGeo = new THREE.DodecahedronGeometry(0.52, 0);
    this.meteorMat = new THREE.MeshStandardMaterial({
      color: '#EA580C',
      emissive: '#F97316',
      emissiveIntensity: 1.8,
      roughness: 0.35,
    });
    this.meteorTailGeo = new THREE.ConeGeometry(0.45, 2.4, 8);
    this.meteorTailMat = new THREE.MeshBasicMaterial({
      color: '#FACC15',
      transparent: true,
      opacity: 0.82,
    });
    for (let m = 0; m < 4; m++) {
      const meteor = new THREE.Group();
      const rock = new THREE.Mesh(this.meteorGeo, this.meteorMat);
      const tail = new THREE.Mesh(this.meteorTailGeo, this.meteorTailMat);
      tail.position.y = 1.45;
      meteor.add(rock, tail);
      meteor.visible = false;
      this.meteors.push(meteor);
      this.root.add(meteor);
    }

    // Blizzard frost ring
    this.frostMat = new THREE.MeshBasicMaterial({
      color: '#BAE6FD',
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.frostRing = new THREE.Mesh(new THREE.RingGeometry(1.4, 9.2, 32), this.frostMat);
    this.frostRing.rotation.x = -Math.PI / 2;
    this.frostRing.position.y = 0.11;
    this.blizzardGroup.add(this.frostRing);
    this.blizzardGroup.visible = false;
    this.root.add(this.blizzardGroup);
  }

  public trigger(disaster: NaturalDisasterEvent) {
    this.hideAll();
    this.activeType = disaster.type;
    this.timer = 0;
    this.duration = 2.6;
    this.targetCoords = disaster.targetTiles.slice(0, 4).map((t) => tileToWorld3D(t));
    if (this.targetCoords.length === 0) {
      this.targetCoords = [{ x: 0, z: 0 }];
    }

    if (disaster.type === 'lightning_strike') {
      this.skyFlash = 1;
      for (let i = 0; i < Math.min(3, this.targetCoords.length); i++) {
        const pt = this.targetCoords[i];
        this.bolts[i].position.set(pt.x, 0, pt.z);
        this.bolts[i].visible = true;
        this.boltRings[i].position.set(pt.x, 0.09, pt.z);
        this.boltRings[i].visible = true;
      }
    } else if (disaster.type === 'tsunami') {
      this.tsunamiGroup.visible = true;
      this.tsunamiGroup.position.set(0, 0, -10.5);
    } else if (disaster.type === 'tornado') {
      this.tornadoGroup.visible = true;
      const pt = this.targetCoords[0];
      this.tornadoGroup.position.set(pt.x, 0, pt.z);
    } else if (disaster.type === 'meteor_shower') {
      for (let i = 0; i < Math.min(4, this.targetCoords.length); i++) {
        this.meteors[i].visible = true;
      }
    } else if (disaster.type === 'blizzard') {
      this.blizzardGroup.visible = true;
      this.skyFlash = 0.65;
    } else if (disaster.type === 'earthquake') {
      this.skyFlash = 0.25;
    }
  }

  private hideAll() {
    for (const b of this.bolts) b.visible = false;
    for (const r of this.boltRings) r.visible = false;
    this.tsunamiGroup.visible = false;
    this.tornadoGroup.visible = false;
    for (const m of this.meteors) m.visible = false;
    this.blizzardGroup.visible = false;
    this.boardShakeOffset.x = 0;
    this.boardShakeOffset.y = 0;
    this.boardShakeOffset.z = 0;
    this.skyFlash = 0;
  }

  public update(dt: number, elapsed: number) {
    if (!this.activeType) return;
    this.timer += dt;
    const p = Math.min(1, this.timer / this.duration);
    if (this.skyFlash > 0) {
      this.skyFlash = Math.max(0, this.skyFlash - dt * 2.2);
    }

    if (this.activeType === 'earthquake') {
      const env = Math.sin(p * Math.PI);
      this.boardShakeOffset.x = Math.sin(elapsed * 52) * 0.26 * env;
      this.boardShakeOffset.y = Math.cos(elapsed * 64) * 0.12 * env;
      this.boardShakeOffset.z = Math.cos(elapsed * 47) * 0.22 * env;
    } else if (this.activeType === 'lightning_strike') {
      const visibleFlicker = p < 0.55 && Math.sin(elapsed * 48) > -0.35;
      for (let i = 0; i < this.bolts.length; i++) {
        if (i < this.targetCoords.length) {
          this.bolts[i].visible = visibleFlicker;
          this.boltRings[i].visible = p < 0.85;
          const sc = 0.7 + p * 1.4;
          this.boltRings[i].scale.set(sc, sc, 1);
        }
      }
      this.ringMat.opacity = Math.max(0, 0.9 * (1 - p));
    } else if (this.activeType === 'tsunami') {
      this.tsunamiGroup.position.z = THREE.MathUtils.lerp(-10.5, 10.5, p);
      this.tsunamiGroup.position.y = Math.sin(p * Math.PI) * 0.45;
      this.waveMat.opacity = Math.sin(p * Math.PI) * 0.82;
      this.foamMat.opacity = Math.sin(p * Math.PI) * 0.92;
    } else if (this.activeType === 'tornado') {
      const start = this.targetCoords[0];
      const end = this.targetCoords[this.targetCoords.length - 1];
      const sweepX = THREE.MathUtils.lerp(start.x, end.x, p) + Math.sin(elapsed * 4.5) * 1.4;
      const sweepZ = THREE.MathUtils.lerp(start.z, end.z, p) + Math.cos(elapsed * 4.5) * 1.4;
      this.tornadoGroup.position.set(sweepX, 0, sweepZ);
      this.tornadoGroup.rotation.y = elapsed * 14;
      for (let r = 0; r < this.funnelRings.length; r++) {
        this.funnelRings[r].position.x = Math.sin(elapsed * 8 + r * 0.6) * (0.12 + r * 0.05);
      }
      this.tornadoGroup.scale.setScalar(Math.sin(p * Math.PI) * 1.15);
    } else if (this.activeType === 'meteor_shower') {
      for (let i = 0; i < Math.min(4, this.targetCoords.length); i++) {
        const pt = this.targetCoords[i];
        const delay = i * 0.14;
        const localP = THREE.MathUtils.clamp((p - delay) / 0.52, 0, 1);
        const meteor = this.meteors[i];
        if (localP <= 0 || localP >= 1) {
          meteor.visible = false;
        } else {
          meteor.visible = true;
          meteor.position.set(
            THREE.MathUtils.lerp(pt.x - 4.5, pt.x, localP),
            THREE.MathUtils.lerp(14.5, 0.15, localP),
            THREE.MathUtils.lerp(pt.z - 2.5, pt.z, localP)
          );
          meteor.rotation.set(elapsed * 7, elapsed * 5, 0);
        }
      }
    } else if (this.activeType === 'blizzard') {
      this.frostRing.rotation.z = elapsed * 1.8;
      this.frostMat.opacity = Math.sin(p * Math.PI) * 0.58;
    }

    if (p >= 1) {
      this.activeType = null;
      this.hideAll();
    }
  }

  public dispose() {
    this.boltGeo.dispose();
    this.boltMat.dispose();
    this.ringGeo.dispose();
    this.ringMat.dispose();
    this.waveBodyGeo.dispose();
    this.waveCrestGeo.dispose();
    this.waveMat.dispose();
    this.foamMat.dispose();
    this.funnelGeo.dispose();
    this.funnelMat.dispose();
    this.meteorGeo.dispose();
    this.meteorMat.dispose();
    this.meteorTailGeo.dispose();
    this.meteorTailMat.dispose();
    this.frostRing.geometry.dispose();
    this.frostMat.dispose();
  }
}
