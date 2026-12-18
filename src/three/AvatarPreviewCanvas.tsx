import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { AvatarConfig } from '../game/types';
import {
  animateCharacterRig,
  buildCharacterRig,
  disposeCharacterRig,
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
    pedestalMat: THREE.MeshPhysicalMaterial;
    pedestalBaseMat: THREE.MeshPhysicalMaterial;
    glowRingMat: THREE.MeshStandardMaterial;
    rig: CharacterRig;
    shadowTex: THREE.CanvasTexture;
    elapsed: number;
    turntableAngle: number;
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
    renderer.toneMappingExposure = 0.98;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));

    const w = container.clientWidth || 320;
    const h = container.clientHeight || 340;
    renderer.setSize(w, h);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 30);
    camera.position.set(0, 1.08, 3.05);
    camera.lookAt(0, 0.72, 0);

    // 3-Point Vinyl Toy Studio Rig (warm peach key, cool sky hemisphere, crisp rim light)
    const hemi = new THREE.HemisphereLight('#E0F2FE', '#FED7AA', 0.78);
    const key = new THREE.DirectionalLight('#FFF7ED', 1.32);
    key.position.set(-2.4, 3.8, 3.2);
    const rim = new THREE.DirectionalLight('#BAE6FD', 0.72);
    rim.position.set(2.6, 2.5, -2.6);
    scene.add(hemi, key, rim);

    // Sleek Glowing Rimmed Circular Toy Pedestal tinted to character theme
    const pedestalGroup = new THREE.Group();
    const baseTheme = new THREE.Color(avatarRef.current.outfitColor || '#38BDF8');
    const pedestalMat = new THREE.MeshPhysicalMaterial({
      color: baseTheme.clone().lerp(new THREE.Color('#E2E8F0'), 0.25),
      roughness: 0.28,
      metalness: 0.14,
      clearcoat: 0.35,
      clearcoatRoughness: 0.25,
    });
    const pedestalBaseMat = new THREE.MeshPhysicalMaterial({
      color: baseTheme,
      roughness: 0.32,
      metalness: 0.18,
      clearcoat: 0.28,
    });
    const glowRingMat = new THREE.MeshStandardMaterial({
      color: '#F8FAFC',
      emissive: baseTheme.clone().lerp(new THREE.Color('#38BDF8'), 0.35),
      emissiveIntensity: 1.35,
      roughness: 0.15,
      metalness: 0.1,
    });

    const lowerDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.88, 0.08, 40), pedestalBaseMat);
    lowerDisc.position.y = -0.1;
    const upperDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.82, 0.075, 40), pedestalMat);
    upperDisc.position.y = -0.036;
    const midGlowRim = new THREE.Mesh(new THREE.TorusGeometry(0.835, 0.017, 12, 48), glowRingMat);
    midGlowRim.rotation.x = Math.PI / 2;
    midGlowRim.position.y = -0.068;
    const topGlowRing = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.012, 10, 44), glowRingMat);
    topGlowRing.rotation.x = Math.PI / 2;
    topGlowRing.position.y = 0.002;
    pedestalGroup.add(lowerDisc, upperDisc, midGlowRim, topGlowRing);
    scene.add(pedestalGroup);

    const shadowTex = createContactShadowTexture();
    const rig = buildCharacterRig(avatarRef.current, shadowTex, false);
    scene.add(rig.root);
    sceneCtxRef.current = {
      scene,
      camera,
      renderer,
      pedestalMat,
      pedestalBaseMat,
      glowRingMat,
      rig,
      shadowTex,
      elapsed: 0,
      turntableAngle: 0.22,
    };

    let disposed = false;
    let frameId = 0;
    let lastMs = performance.now();

    function afterDraw(cb: () => void) {
      const glCtx = renderer.getContext() as WebGL2RenderingContext;
      const sync = glCtx.fenceSync?.(glCtx.SYNC_GPU_COMMANDS_COMPLETE, 0);
      glCtx.flush();
      const poll = () => {
        if (disposed) {
          if (sync) glCtx.deleteSync(sync);
          return;
        }
        const state = sync && glCtx.getSyncParameter(sync, glCtx.SYNC_STATUS);
        if (state === glCtx.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) glCtx.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastMs) / 1000, 0.05);
      lastMs = now;
      const ctx = sceneCtxRef.current;
      if (ctx) {
        ctx.elapsed += dt;
        const mode = animRef.current;
        const targetAngle =
          mode === 'emote' || mode === 'victory'
            ? Math.sin(ctx.elapsed * 0.8) * 0.16
            : Math.sin(ctx.elapsed * 0.62) * 0.42 + 0.15;
        ctx.turntableAngle = THREE.MathUtils.damp(ctx.turntableAngle, targetAngle, 5.5, dt);
        ctx.rig.root.rotation.y = ctx.turntableAngle;
        animateCharacterRig(ctx.rig, mode, ctx.elapsed);
      }
      renderer.render(scene, camera);
      if (isSoftwareGl) {
        afterDraw(tick);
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
      const nw = container.clientWidth || 320;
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
      if (sceneCtxRef.current) {
        disposeCharacterRig(sceneCtxRef.current.rig);
      }
      pedestalGroup.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
        }
      });
      pedestalMat.dispose();
      pedestalBaseMat.dispose();
      glowRingMat.dispose();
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
    const nextColor = new THREE.Color(avatar.outfitColor || '#38BDF8');
    ctx.pedestalMat.color.copy(nextColor).lerp(new THREE.Color('#E2E8F0'), 0.25);
    ctx.pedestalBaseMat.color.copy(nextColor);
    ctx.glowRingMat.emissive.copy(nextColor).lerp(new THREE.Color('#38BDF8'), 0.35);

    ctx.scene.remove(ctx.rig.root);
    disposeCharacterRig(ctx.rig);
    const nextRig = buildCharacterRig(avatar, ctx.shadowTex, false);
    ctx.scene.add(nextRig.root);
    ctx.rig = nextRig;
    ctx.rig.root.rotation.y = ctx.turntableAngle;
    animateCharacterRig(ctx.rig, animRef.current, ctx.elapsed);
    ctx.renderer.render(ctx.scene, ctx.camera);
  }, [avatar]);

  return (
    <div
      ref={mountRef}
      data-testid="avatar-preview-canvas"
      className="w-full h-72 rounded-xl bg-gradient-to-br from-amber-50 via-slate-50 to-sky-100 border border-slate-200 overflow-hidden"
    />
  );
}
