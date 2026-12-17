import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { AvatarConfig } from '../game/types';
import {
  animateCharacterRig,
  buildCharacterRig,
  type CharacterAnimMode,
  type CharacterRig,
} from './characterBuilder';
import { createContactShadowTexture } from './proceduralTextures';

interface AvatarPreviewCanvasProps {
  avatar: AvatarConfig;
  previewAnim: CharacterAnimMode;
  onReady?: () => void;
}

export function AvatarPreviewCanvas({ avatar, previewAnim, onReady }: AvatarPreviewCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const avatarRef = useRef(avatar);
  const animRef = useRef(previewAnim);
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;
  const sceneCtxRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    rig: CharacterRig;
    shadowTex: THREE.CanvasTexture;
    elapsed: number;
  } | null>(null);

  avatarRef.current = avatar;
  animRef.current = previewAnim;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2');
    let isSoftwareGl = !gl;
    if (gl) {
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    }

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
      stencil: false,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.5));

    const w = container.clientWidth || 300;
    const h = container.clientHeight || 340;
    renderer.setSize(w, h);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 30);
    camera.position.set(0, 1.15, 2.75);
    camera.lookAt(0, 0.72, 0);

    const hemi = new THREE.HemisphereLight('#E0F2FE', '#FDE68A', 0.9);
    const key = new THREE.DirectionalLight('#FFFBEB', 1.6);
    key.position.set(2.5, 4, 3);
    scene.add(hemi, key);

    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 0.85, 0.16, 28),
      new THREE.MeshStandardMaterial({ color: '#0EA5E9', roughness: 0.35, metalness: 0.25 })
    );
    pedestal.position.y = -0.08;
    scene.add(pedestal);

    const shadowTex = createContactShadowTexture();
    const rig = buildCharacterRig(avatarRef.current, shadowTex, false);
    scene.add(rig.root);
    sceneCtxRef.current = { scene, camera, renderer, rig, shadowTex, elapsed: 0 };

    let disposed = false;
    let frameId = 0;
    let lastMs = performance.now();

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastMs) / 1000, 0.05);
      lastMs = now;
      const ctx = sceneCtxRef.current;
      if (ctx) {
        ctx.elapsed += dt;
        ctx.rig.root.rotation.y = Math.sin(ctx.elapsed * 0.75) * 0.55;
        animateCharacterRig(ctx.rig, animRef.current, ctx.elapsed);
      }
      renderer.render(scene, camera);
      if (isSoftwareGl) {
        frameId = window.setTimeout(tick, 48);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };
    tick();
    const readyRaf = requestAnimationFrame(() => {
      if (!disposed) {
        onReadyRef.current?.();
      }
    });

    const onResize = () => {
      if (!container || disposed) return;
      const nw = container.clientWidth || 300;
      const nh = container.clientHeight || 340;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', onResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(readyRaf);
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      pedestal.geometry.dispose();
      (pedestal.material as THREE.Material).dispose();
      shadowTex.dispose();
      scene.environment?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx) return;
    ctx.scene.remove(ctx.rig.root);
    const nextRig = buildCharacterRig(avatar, ctx.shadowTex, false);
    ctx.scene.add(nextRig.root);
    ctx.rig = nextRig;
    ctx.rig.root.rotation.y = Math.sin(ctx.elapsed * 0.75) * 0.55;
    animateCharacterRig(ctx.rig, animRef.current, ctx.elapsed);
    ctx.renderer.render(ctx.scene, ctx.camera);
  }, [avatar]);

  return (
    <div
      ref={mountRef}
      data-testid="avatar-preview-canvas"
      className="w-full h-72 rounded-xl bg-gradient-to-b from-sky-100 to-amber-50 border border-slate-200 overflow-hidden"
    />
  );
}
