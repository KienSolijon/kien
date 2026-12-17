import * as THREE from 'three';

export type WeatherKind = 'none' | 'petals' | 'snow' | 'leaves' | 'rain' | 'storm';

interface WeatherParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  phase: number;
  scale: number;
}

const MAX_WEATHER_PARTICLES = 240;
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

export class WeatherRig3D {
  public readonly root = new THREE.Group();
  private mesh: THREE.InstancedMesh;
  private geo: THREE.BufferGeometry;
  private mat: THREE.MeshBasicMaterial;
  private particles: WeatherParticle[] = [];
  private kind: WeatherKind = 'none';
  private activeVisualKind: WeatherKind = 'none';
  private queuedKind: Exclude<WeatherKind, 'none'> | null = null;
  private activeCount = 0;
  private targetOpacity = 0;
  private currentOpacity = 0;
  private nextLightningAt = 3.5;
  public lightningFlash = 0;

  constructor() {
    this.geo = new THREE.BoxGeometry(1, 1, 1);
    this.mat = new THREE.MeshBasicMaterial({
      color: '#FFFFFF',
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.mesh = new THREE.InstancedMesh(this.geo, this.mat, MAX_WEATHER_PARTICLES);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.root.add(this.mesh);

    for (let i = 0; i < MAX_WEATHER_PARTICLES; i++) {
      this.particles.push({
        x: (Math.random() - 0.5) * 44,
        y: Math.random() * 18 + 1,
        z: (Math.random() - 0.5) * 44,
        vx: 0,
        vy: -5,
        vz: 0,
        phase: Math.random() * Math.PI * 2,
        scale: 0.8 + Math.random() * 0.5,
      });
    }
  }

  private getTargetOpacityForKind(kind: WeatherKind): number {
    if (kind === 'snow') return 0.78;
    if (kind === 'petals' || kind === 'leaves') return 0.86;
    if (kind === 'rain') return 0.4;
    if (kind === 'storm') return 0.46;
    return 0;
  }

  private activateWeather(kind: Exclude<WeatherKind, 'none'>) {
    this.activeVisualKind = kind;
    this.activeCount = kind === 'rain' ? 190 : kind === 'storm' ? 240 : 150;
    this.mesh.count = this.activeCount;
    this.mesh.visible = true;
    this.currentOpacity = 0;
    this.mat.opacity = 0;
    this.targetOpacity = this.getTargetOpacityForKind(kind);

    const fallColors = [0xea580c, 0xd97706, 0xdc2626, 0xfacc15];
    const petalColors = [0xf472b6, 0xfbcfe8, 0xfdf2f8, 0xf9a8d4];

    if (kind === 'rain') {
      this.mat.color.set('#CBD5E1');
    } else if (kind === 'storm') {
      this.mat.color.set('#E2E8F0');
    } else {
      this.mat.color.set('#FFFFFF');
    }

    for (let i = 0; i < MAX_WEATHER_PARTICLES; i++) {
      const p = this.particles[i];
      p.x = (Math.random() - 0.5) * 42;
      p.y = Math.random() * 18 + 0.5;
      p.z = (Math.random() - 0.5) * 42;
      if (kind === 'snow') {
        p.vx = (Math.random() - 0.5) * 0.9;
        p.vy = -(1.6 + Math.random() * 1.4);
        p.vz = (Math.random() - 0.5) * 0.9;
        _color.setHex(0xffffff);
      } else if (kind === 'petals') {
        p.vx = 0.55 + Math.random() * 0.75;
        p.vy = -(1.1 + Math.random() * 0.9);
        p.vz = (Math.random() - 0.5) * 0.65;
        _color.setHex(petalColors[i % petalColors.length]);
      } else if (kind === 'leaves') {
        p.vx = 0.8 + Math.random() * 1.1;
        p.vy = -(1.4 + Math.random() * 1.2);
        p.vz = (Math.random() - 0.5) * 0.8;
        _color.setHex(fallColors[i % fallColors.length]);
      } else if (kind === 'rain') {
        p.vx = -2.0;
        p.vy = -(14.0 + Math.random() * 5.0);
        p.vz = 1.1;
        _color.setHex(0xcbd5e1);
      } else {
        // storm
        p.vx = -4.5;
        p.vy = -(19.0 + Math.random() * 6.0);
        p.vz = 2.2;
        _color.setHex(0xe2e8f0);
      }
      this.mesh.setColorAt(i, _color);
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  public setWeather(kind: WeatherKind) {
    if (this.kind === kind) return;
    this.kind = kind;
    this.lightningFlash = 0;

    if (kind === 'none') {
      this.queuedKind = null;
      this.targetOpacity = 0;
      return;
    }

    if (this.mesh.visible && this.currentOpacity > 0.02) {
      if (this.activeVisualKind === kind) {
        this.queuedKind = null;
        this.targetOpacity = this.getTargetOpacityForKind(kind);
      } else {
        this.queuedKind = kind;
        this.targetOpacity = 0;
      }
      return;
    }

    this.queuedKind = null;
    this.activateWeather(kind);
  }

  public update(dt: number, elapsed: number, onLightning?: () => void) {
    if (!this.mesh.visible && this.targetOpacity <= 0 && this.queuedKind === null) return;

    const fadeRate = this.targetOpacity > this.currentOpacity ? 1.1 : 1.75;
    const fadeAlpha = 1 - Math.exp(-fadeRate * dt);
    this.currentOpacity = THREE.MathUtils.lerp(this.currentOpacity, this.targetOpacity, fadeAlpha);
    this.mat.opacity = this.currentOpacity;

    if (this.targetOpacity === 0 && this.currentOpacity <= 0.015) {
      if (this.queuedKind !== null) {
        const next = this.queuedKind;
        this.queuedKind = null;
        this.activateWeather(next);
      } else {
        this.currentOpacity = 0;
        this.mat.opacity = 0;
        this.activeCount = 0;
        this.mesh.count = 0;
        this.mesh.visible = false;
        return;
      }
    }

    if (this.activeCount === 0) return;

    const visualKind = this.activeVisualKind;
    if (visualKind === 'storm' && this.kind === 'storm') {
      if (this.lightningFlash > 0) {
        this.lightningFlash = Math.max(0, this.lightningFlash - dt * 3.4);
      }
      if (elapsed >= this.nextLightningAt) {
        this.lightningFlash = 1;
        this.nextLightningAt = elapsed + 4.2 + Math.random() * 5.5;
        onLightning?.();
      }
    } else if (this.lightningFlash > 0) {
      this.lightningFlash = Math.max(0, this.lightningFlash - dt * 3.4);
    }

    const activeCount = this.activeCount;
    for (let i = 0; i < activeCount; i++) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;

      if (visualKind === 'snow') {
        p.x += Math.sin(elapsed * 1.6 + p.phase) * 0.55 * dt;
        _dummy.rotation.set(elapsed + p.phase, elapsed * 0.7, p.phase);
        const s = 0.14 * p.scale;
        _dummy.scale.set(s, s, s);
      } else if (visualKind === 'petals') {
        p.x += Math.sin(elapsed * 2.0 + p.phase) * 0.9 * dt;
        p.z += Math.cos(elapsed * 1.5 + p.phase) * 0.55 * dt;
        _dummy.rotation.set(elapsed * 2.6 + p.phase, elapsed * 2.1, Math.sin(elapsed + p.phase));
        _dummy.scale.set(0.18 * p.scale, 0.03, 0.14 * p.scale);
      } else if (visualKind === 'leaves') {
        p.x += Math.sin(elapsed * 2.1 + p.phase) * 1.1 * dt;
        _dummy.rotation.set(elapsed * 2.3 + p.phase, elapsed * 1.8, Math.sin(elapsed + p.phase));
        _dummy.scale.set(0.22 * p.scale, 0.04, 0.14 * p.scale);
      } else {
        // Diagonal rain streak
        _dummy.rotation.set(0.12, 0, visualKind === 'storm' ? -0.24 : -0.14);
        _dummy.scale.set(0.032, visualKind === 'storm' ? 0.92 : 0.72, 0.032);
      }

      if (p.y < -1.5) {
        p.y = 17 + Math.random() * 4;
        p.x = (Math.random() - 0.5) * 42;
        p.z = (Math.random() - 0.5) * 42;
      }
      if (p.x < -24) p.x = 24;
      if (p.x > 24) p.x = -24;

      _dummy.position.set(p.x, p.y, p.z);
      _dummy.updateMatrix();
      this.mesh.setMatrixAt(i, _dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  public dispose() {
    this.geo.dispose();
    this.mat.dispose();
  }
}
