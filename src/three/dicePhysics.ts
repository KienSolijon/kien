import * as THREE from 'three';
import { createDiceFaceTexture } from './proceduralTextures';

const Y_AXIS = new THREE.Vector3(0, 1, 0);
const _targetQuat = new THREE.Quaternion();
const _yawQuat = new THREE.Quaternion();

function getFaceUpQuaternion(value: number, yaw: number): THREE.Quaternion {
  const faceQuat = new THREE.Quaternion();
  switch (value) {
    case 1:
      faceQuat.setFromEuler(new THREE.Euler(0, 0, 0));
      break;
    case 6:
      faceQuat.setFromEuler(new THREE.Euler(Math.PI, 0, 0));
      break;
    case 2:
      faceQuat.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
      break;
    case 5:
      faceQuat.setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0));
      break;
    case 3:
      faceQuat.setFromEuler(new THREE.Euler(0, 0, Math.PI / 2));
      break;
    case 4:
      faceQuat.setFromEuler(new THREE.Euler(0, 0, -Math.PI / 2));
      break;
    default:
      faceQuat.identity();
  }
  _yawQuat.setFromAxisAngle(Y_AXIS, yaw);
  return _yawQuat.clone().multiply(faceQuat);
}

export class DicePhysicsActor {
  public readonly mesh: THREE.Mesh;
  private textures: THREE.CanvasTexture[] = [];
  private materials: THREE.MeshStandardMaterial[] = [];

  public active = false;
  private elapsed = 0;
  private targetValue = 1;
  private targetQuat = new THREE.Quaternion();
  private vel = new THREE.Vector3();
  private angVel = new THREE.Vector3();
  private bounceCount = 0;
  private settled = false;
  private fadeTimer = 0;

  public get isRolling(): boolean {
    return this.active && !this.settled;
  }

  constructor(maxAnisotropy: number, castShadow: boolean) {
    // Three.js BoxGeometry material order: +X, -X, +Y, -Y, +Z, -Z
    const faceOrder = [3, 4, 1, 6, 2, 5];
    for (const v of faceOrder) {
      const tex = createDiceFaceTexture(v, maxAnisotropy);
      this.textures.push(tex);
      this.materials.push(
        new THREE.MeshStandardMaterial({
          color: '#ffffff',
          map: tex,
          roughness: 0.24,
          metalness: 0.05,
        })
      );
    }

    const geo = new THREE.BoxGeometry(0.76, 0.76, 0.76);
    this.mesh = new THREE.Mesh(geo, this.materials);
    this.mesh.castShadow = castShadow;
    this.mesh.visible = false;
  }

  public launch(value: number, originX: number, originZ: number) {
    this.targetValue = Math.max(1, Math.min(6, value));
    this.active = true;
    this.settled = false;
    this.elapsed = 0;
    this.fadeTimer = 0;
    this.bounceCount = 0;
    this.mesh.visible = true;
    this.mesh.scale.setScalar(1);

    // Spawn above the board near active player and toss toward center
    const startX = THREE.MathUtils.clamp(originX * 0.55, -4.0, 4.0);
    const startZ = THREE.MathUtils.clamp(originZ * 0.55, -4.0, 4.0);
    this.mesh.position.set(startX, 4.6, startZ);

    const toCenterX = -startX * 0.65 + (Math.random() - 0.5) * 2.8;
    const toCenterZ = -startZ * 0.65 + (Math.random() - 0.5) * 2.8;
    this.vel.set(toCenterX, 1.8, toCenterZ);
    this.angVel.set(
      (Math.random() > 0.5 ? 1 : -1) * (10 + Math.random() * 6),
      (Math.random() - 0.5) * 10,
      (Math.random() > 0.5 ? 1 : -1) * (10 + Math.random() * 6)
    );

    this.mesh.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    this.targetQuat.copy(getFaceUpQuaternion(this.targetValue, (Math.random() - 0.5) * 0.8));
  }

  public update(
    dt: number,
    onBounce: (intensity: number, x: number, z: number) => void,
    onSettled: (value: number, x: number, z: number) => void
  ) {
    if (!this.active) return;

    if (this.settled) {
      this.fadeTimer += dt;
      if (this.fadeTimer > 1.8) {
        const shrink = Math.max(0, 1 - (this.fadeTimer - 1.8) * 3.2);
        this.mesh.scale.setScalar(Math.max(0.01, shrink));
        if (shrink <= 0.02) {
          this.active = false;
          this.mesh.visible = false;
        }
      }
      return;
    }

    const steps = Math.max(1, Math.ceil(dt / 0.025));
    const subDt = dt / steps;
    const floorY = 0.42;

    for (let s = 0; s < steps; s++) {
      this.elapsed += subDt;

      // Gravity & integration
      this.vel.y -= 32 * subDt;
      this.mesh.position.addScaledVector(this.vel, subDt);

      // Board rim bounds
      if (this.mesh.position.x > 6.6) {
        this.mesh.position.x = 6.6;
        this.vel.x *= -0.65;
      } else if (this.mesh.position.x < -6.6) {
        this.mesh.position.x = -6.6;
        this.vel.x *= -0.65;
      }
      if (this.mesh.position.z > 6.6) {
        this.mesh.position.z = 6.6;
        this.vel.z *= -0.65;
      } else if (this.mesh.position.z < -6.6) {
        this.mesh.position.z = -6.6;
        this.vel.z *= -0.65;
      }

      // Ground plane bounce
      if (this.mesh.position.y <= floorY) {
        this.mesh.position.y = floorY;
        const impact = Math.abs(this.vel.y);
        if (impact > 1.4 && this.bounceCount < 4) {
          this.vel.y = impact * 0.52;
          this.vel.x *= 0.72;
          this.vel.z *= 0.72;
          this.angVel.multiplyScalar(0.55);
          this.bounceCount++;
          onBounce(Math.min(1, impact / 12), this.mesh.position.x, this.mesh.position.z);
        } else {
          this.vel.set(0, 0, 0);
        }
      }

      // Spin & smoothly align to the authoritative face-up quaternion
      if (this.elapsed < 0.72) {
        this.mesh.rotation.x += this.angVel.x * subDt;
        this.mesh.rotation.y += this.angVel.y * subDt;
        this.mesh.rotation.z += this.angVel.z * subDt;
      } else {
        const alpha = 1 - Math.exp(-14 * subDt);
        _targetQuat.copy(this.targetQuat);
        this.mesh.quaternion.slerp(_targetQuat, alpha);
      }

      if (this.elapsed >= 1.15) {
        this.mesh.position.y = floorY;
        this.mesh.quaternion.copy(this.targetQuat);
        this.settled = true;
        onSettled(this.targetValue, this.mesh.position.x, this.mesh.position.z);
        break;
      }
    }
  }

  public dispose() {
    this.mesh.geometry.dispose();
    this.materials.forEach((m) => m.dispose());
    this.textures.forEach((t) => t.dispose());
  }
}
