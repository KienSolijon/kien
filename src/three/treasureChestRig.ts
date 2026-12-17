import * as THREE from 'three';

interface FlyingCoin {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  spin: number;
  age: number;
}

const MAX_COINS = 48;
const _dummy = new THREE.Object3D();

export class TreasureChestRig3D {
  public readonly root = new THREE.Group();
  private chestGroup = new THREE.Group();
  private lidPivot = new THREE.Group();
  private coinMound: THREE.Mesh;
  private glowMesh: THREE.Mesh;
  private coinInst: THREE.InstancedMesh;
  private coins: FlyingCoin[] = [];
  private disposables: Array<{ dispose(): void }> = [];

  private active = false;
  private elapsed = 0;
  private nextWaveAt = 0;

  constructor(shadowsEnabled: boolean) {
    this.root.visible = false;

    const woodMat = new THREE.MeshStandardMaterial({
      color: '#78350F',
      roughness: 0.45,
      metalness: 0.14,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: '#FBBF24',
      emissive: '#B45309',
      emissiveIntensity: 0.35,
      roughness: 0.22,
      metalness: 0.88,
    });
    const glowMat = new THREE.MeshBasicMaterial({
      color: '#FDE047',
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    // Chest base box
    const baseGeo = new THREE.BoxGeometry(1.18, 0.62, 0.78);
    const base = new THREE.Mesh(baseGeo, woodMat);
    base.position.y = 0.31;
    base.castShadow = shadowsEnabled;
    this.chestGroup.add(base);

    // Gold base straps & front lockplate
    const strapGeo = new THREE.BoxGeometry(0.11, 0.64, 0.81);
    for (const sx of [-0.42, 0.42]) {
      const strap = new THREE.Mesh(strapGeo, goldMat);
      strap.position.set(sx, 0.31, 0);
      this.chestGroup.add(strap);
    }
    const lockGeo = new THREE.BoxGeometry(0.22, 0.24, 0.08);
    const lockPlate = new THREE.Mesh(lockGeo, goldMat);
    lockPlate.position.set(0, 0.44, 0.41);
    this.chestGroup.add(lockPlate);

    // Overflowing gold coin mound inside chest
    const moundGeo = new THREE.SphereGeometry(0.42, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55);
    this.coinMound = new THREE.Mesh(moundGeo, goldMat);
    this.coinMound.scale.set(1.25, 0.45, 0.82);
    this.coinMound.position.set(0, 0.56, 0);
    this.chestGroup.add(this.coinMound);

    // Golden treasure glow halo inside lid
    const glowGeo = new THREE.CircleGeometry(0.66, 20);
    this.glowMesh = new THREE.Mesh(glowGeo, glowMat);
    this.glowMesh.rotation.x = -Math.PI / 2;
    this.glowMesh.position.set(0, 0.66, 0);
    this.chestGroup.add(this.glowMesh);

    // Hinged lid at back edge (z = -0.39, y = 0.62)
    this.lidPivot.position.set(0, 0.62, -0.39);
    const lidGeo = new THREE.CylinderGeometry(0.39, 0.39, 1.18, 14, 1, false, 0, Math.PI);
    lidGeo.rotateZ(Math.PI / 2);
    lidGeo.rotateX(Math.PI / 2);
    const lid = new THREE.Mesh(lidGeo, woodMat);
    lid.position.set(0, 0, 0.39);
    lid.castShadow = shadowsEnabled;
    this.lidPivot.add(lid);

    const lidRimGeo = new THREE.CylinderGeometry(0.415, 0.415, 0.11, 14, 1, false, 0, Math.PI);
    lidRimGeo.rotateZ(Math.PI / 2);
    lidRimGeo.rotateX(Math.PI / 2);
    for (const sx of [-0.42, 0.42]) {
      const rim = new THREE.Mesh(lidRimGeo, goldMat);
      rim.position.set(sx, 0, 0.39);
      this.lidPivot.add(rim);
    }

    this.chestGroup.add(this.lidPivot);
    this.root.add(this.chestGroup);

    // Instanced 3D gold coins erupting from the open chest
    const coinGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.04, 14);
    coinGeo.rotateX(Math.PI / 2);
    const coinMat = new THREE.MeshStandardMaterial({
      color: '#FACC15',
      emissive: '#D97706',
      emissiveIntensity: 0.45,
      roughness: 0.18,
      metalness: 0.92,
    });
    this.coinInst = new THREE.InstancedMesh(coinGeo, coinMat, MAX_COINS);
    this.coinInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.coinInst.frustumCulled = false;
    for (let i = 0; i < MAX_COINS; i++) {
      this.coins.push({ active: false, x: 0, y: -10, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, age: 0 });
      _dummy.position.set(0, -20, 0);
      _dummy.scale.setScalar(0.001);
      _dummy.updateMatrix();
      this.coinInst.setMatrixAt(i, _dummy.matrix);
    }
    this.coinInst.instanceMatrix.needsUpdate = true;
    this.root.add(this.coinInst);

    this.disposables.push(
      woodMat,
      goldMat,
      glowMat,
      baseGeo,
      strapGeo,
      lockGeo,
      moundGeo,
      glowGeo,
      lidGeo,
      lidRimGeo,
      coinGeo,
      coinMat
    );
  }

  public triggerOpen(tile100X: number, tile100Z: number) {
    this.active = true;
    this.elapsed = 0;
    this.nextWaveAt = 0.52;
    this.root.visible = true;
    // Place chest prominently on the Tile 100 finish stage facing toward the board front
    this.chestGroup.position.set(tile100X + 0.15, 0.05, tile100Z - 0.65);
    this.chestGroup.rotation.y = 0.25;
    this.chestGroup.scale.setScalar(0.01);
    this.lidPivot.rotation.x = 0;
    (this.glowMesh.material as THREE.MeshBasicMaterial).opacity = 0;
  }

  public reset() {
    this.active = false;
    this.elapsed = 0;
    this.root.visible = false;
    this.lidPivot.rotation.x = 0;
    for (let i = 0; i < MAX_COINS; i++) {
      this.coins[i].active = false;
      _dummy.position.set(0, -20, 0);
      _dummy.scale.setScalar(0.001);
      _dummy.updateMatrix();
      this.coinInst.setMatrixAt(i, _dummy.matrix);
    }
    this.coinInst.instanceMatrix.needsUpdate = true;
  }

  private spawnCoins(count: number) {
    const cx = this.chestGroup.position.x;
    const cy = this.chestGroup.position.y + 0.65;
    const cz = this.chestGroup.position.z;
    let spawned = 0;
    for (const c of this.coins) {
      if (c.active) continue;
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.1 + Math.random() * 2.4;
      c.active = true;
      c.x = cx + (Math.random() - 0.5) * 0.45;
      c.y = cy;
      c.z = cz + (Math.random() - 0.5) * 0.3;
      c.vx = Math.cos(ang) * spd;
      c.vy = 4.5 + Math.random() * 3.8;
      c.vz = Math.sin(ang) * spd;
      c.spin = (Math.random() - 0.5) * 14;
      c.age = 0;
      spawned++;
      if (spawned >= count) break;
    }
  }

  public update(dt: number) {
    if (!this.active) return;
    this.elapsed += dt;

    // 1. Pop chest onto the finish line with elastic bounce
    const popT = Math.min(1, this.elapsed / 0.42);
    const scale = popT < 1 ? Math.sin(popT * Math.PI * 0.72) * 1.15 : 1.02;
    this.chestGroup.scale.setScalar(Math.max(0.01, scale));

    // 2. Automatically swing lid open after 0.45s
    if (this.elapsed > 0.45) {
      const openT = Math.min(1, (this.elapsed - 0.45) / 0.48);
      const eased = 1 - Math.pow(1 - openT, 3);
      this.lidPivot.rotation.x = -1.78 * eased;
      (this.glowMesh.material as THREE.MeshBasicMaterial).opacity =
        0.55 * eased + Math.sin(this.elapsed * 6) * 0.1;
    }

    // 3. Erupt 3D gold coin fountain bursts
    if (this.elapsed >= this.nextWaveAt && this.elapsed < 6.5) {
      this.spawnCoins(16);
      this.nextWaveAt = this.elapsed + 0.62;
    }

    let dirty = false;
    for (let i = 0; i < MAX_COINS; i++) {
      const c = this.coins[i];
      if (!c.active) continue;
      dirty = true;
      c.age += dt;
      c.vy -= 11.5 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.z += c.vz * dt;
      if (c.y <= 0.14) {
        c.y = 0.14;
        c.vy = Math.abs(c.vy) * 0.42;
        c.vx *= 0.78;
        c.vz *= 0.78;
      }
      const fadeOut = c.age > 2.4 ? Math.max(0.001, 1 - (c.age - 2.4) / 0.5) : 1;
      if (c.age > 2.9) {
        c.active = false;
        _dummy.position.set(0, -20, 0);
        _dummy.scale.setScalar(0.001);
      } else {
        _dummy.position.set(c.x, c.y, c.z);
        _dummy.rotation.set(c.age * 4, c.age * c.spin, 0);
        _dummy.scale.setScalar(fadeOut);
      }
      _dummy.updateMatrix();
      this.coinInst.setMatrixAt(i, _dummy.matrix);
    }
    if (dirty) {
      this.coinInst.instanceMatrix.needsUpdate = true;
    }
  }

  public dispose() {
    this.disposables.forEach((d) => d.dispose());
  }
}
