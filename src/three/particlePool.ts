import * as THREE from 'three';

interface ParticleSlot {
  active: boolean;
  life: number;
  maxLife: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  gravity: number;
  rotSpeed: number;
}

const POOL_SIZE = 200;
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

export class ParticlePool {
  public readonly mesh: THREE.InstancedMesh;
  private slots: ParticleSlot[] = [];
  private cursor = 0;
  private activeCount = 0;

  constructor() {
    const geom = new THREE.BoxGeometry(0.16, 0.16, 0.16);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.4,
      metalness: 0.1,
    });
    this.mesh = new THREE.InstancedMesh(geom, mat, POOL_SIZE);
    this.mesh.frustumCulled = false;

    for (let i = 0; i < POOL_SIZE; i++) {
      this.slots.push({
        active: false,
        life: 0,
        maxLife: 1,
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        size: 1,
        gravity: 9.8,
        rotSpeed: 4,
      });
      _dummy.position.set(0, -50, 0);
      _dummy.scale.set(0.001, 0.001, 0.001);
      _dummy.updateMatrix();
      this.mesh.setMatrixAt(i, _dummy.matrix);
      this.mesh.setColorAt(i, _color.setHex(0xffffff));
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  public burst(
    x: number,
    y: number,
    z: number,
    count: number,
    colors: number[],
    speed = 4.5,
    gravity = 10
  ) {
    for (let i = 0; i < count; i++) {
      const slot = this.slots[this.cursor];
      this.cursor = (this.cursor + 1) % POOL_SIZE;

      const angle = Math.random() * Math.PI * 2;
      const up = 0.4 + Math.random() * 0.9;
      const spd = speed * (0.45 + Math.random() * 0.8);

      if (!slot.active) {
        this.activeCount++;
      }
      slot.active = true;
      slot.life = 0;
      slot.maxLife = 0.55 + Math.random() * 0.65;
      slot.x = x + (Math.random() - 0.5) * 0.3;
      slot.y = y + Math.random() * 0.25;
      slot.z = z + (Math.random() - 0.5) * 0.3;
      slot.vx = Math.cos(angle) * spd;
      slot.vy = up * spd * 1.15;
      slot.vz = Math.sin(angle) * spd;
      slot.size = 0.6 + Math.random() * 0.9;
      slot.gravity = gravity;
      slot.rotSpeed = (Math.random() - 0.5) * 12;

      const hex = colors[i % colors.length] ?? 0xfbbf24;
      this.mesh.setColorAt(
        (this.cursor - 1 + POOL_SIZE) % POOL_SIZE,
        _color.setHex(hex)
      );
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  public update(dt: number) {
    if (this.activeCount === 0) return;
    let dirty = false;
    for (let i = 0; i < POOL_SIZE; i++) {
      const s = this.slots[i];
      if (!s.active) continue;
      dirty = true;
      s.life += dt;
      if (s.life >= s.maxLife) {
        s.active = false;
        this.activeCount = Math.max(0, this.activeCount - 1);
        _dummy.position.set(0, -50, 0);
        _dummy.scale.set(0.001, 0.001, 0.001);
        _dummy.updateMatrix();
        this.mesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }

      s.vy -= s.gravity * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
      if (s.y < 0.08) {
        s.y = 0.08;
        s.vy *= -0.45;
      }

      const t = s.life / s.maxLife;
      const scale = s.size * (1 - t * 0.85);
      _dummy.position.set(s.x, s.y, s.z);
      _dummy.rotation.set(s.life * s.rotSpeed, s.life * s.rotSpeed * 0.7, 0);
      _dummy.scale.setScalar(Math.max(0.01, scale));
      _dummy.updateMatrix();
      this.mesh.setMatrixAt(i, _dummy.matrix);
    }
    if (dirty) {
      this.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  public dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}
