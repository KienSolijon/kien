import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  LADDERS,
  SNAKES,
  getSlotOffsetOnTile,
  getWildTilesForMode,
  tileToWorld3D,
} from '../game/boardData';
import type {
  AvatarConfig,
  BoardLink,
  GameMode,
  MapTheme,
  MoveSequence,
  NaturalDisasterEvent,
  PlayerState,
  RoomState,
  WildCard,
} from '../game/types';
import { soundEngine } from '../audio/soundEngine';
import { buildBoardEnvironment, type BoardVisuals } from './boardBuilder';
import {
  animateCharacterRig,
  buildCharacterRig,
  disposeCharacterRig,
  getAvatarConfigKey,
  type CharacterAnimMode,
  type CharacterRig,
} from './characterBuilder';
import { DicePhysicsActor } from './dicePhysics';
import { MAP_THEME_PRESETS } from './mapThemes';
import { ParticlePool } from './particlePool';
import { createContactShadowTexture } from './proceduralTextures';
import { WildCardRig3D } from './wildCardRig';
import { TreasureChestRig3D } from './treasureChestRig';
import { WeatherRig3D } from './weatherRig';
import { DisasterEffectsRig3D } from './disasterEffects';

export type CameraPreset = 'free' | 'overview' | 'follow';

export interface SceneCallbacks {
  onPickWildCard: (index: number) => void;
  onLobbyMove: (x: number, z: number, rotY: number) => void;
  onDiceSettled?: (value: number) => void;
}

interface PlayerActor {
  playerId: string;
  rig: CharacterRig;
  x: number;
  y: number;
  z: number;
  rotY: number;
  animMode: CharacterAnimMode;
  animQueue: Array<{
    type: 'walk' | 'climb' | 'slide' | 'swap';
    fromX: number;
    fromY: number;
    fromZ: number;
    toX: number;
    toY: number;
    toZ: number;
    duration: number;
    elapsed: number;
    stepNum?: number;
    toTile?: number;
    isBounceBack?: boolean;
    snakeFromTile?: number;
    ladderFromTile?: number;
  }>;
  emoteUntil: number;
  lastEmoteAt: number;
  activeEmote?: PlayerState['avatar']['emote'];
}

export interface ScreenLabelProjection {
  id: string;
  name: string;
  tile: number;
  color: string;
  isCurrentTurn: boolean;
  isMe: boolean;
  x: number;
  y: number;
  visible: boolean;
}

const _vec3 = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _camPos = new THREE.Vector3();
const _curvePt = new THREE.Vector3();
const _haloDummy = new THREE.Object3D();
const _tmpQuat = new THREE.Quaternion();
const _strikeEuler = new THREE.Euler();
const _flashColor = new THREE.Color('#D1E7FF');
const _targetBg = new THREE.Color();
const _targetFog = new THREE.Color();
const _targetHemiSky = new THREE.Color();
const _targetHemiGround = new THREE.Color();
const _targetKeyColor = new THREE.Color();
const _targetRimColor = new THREE.Color();

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class GameSceneManager {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private isSoftwareGl: boolean;
  private maxAnisotropy: number;

  private boardVisuals: BoardVisuals | null = null;
  private currentBoardKey = '';
  private currentMapTheme: MapTheme = 'summer';
  private targetMapTheme: MapTheme = 'summer';
  private previewMapTheme: MapTheme = 'summer';
  private lightingInitialized = false;
  private currentKeyBaseIntensity = 1.65;
  private currentRimBaseIntensity = 0.65;
  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private shadowTex: THREE.CanvasTexture;
  private dice: DicePhysicsActor;
  private particles: ParticlePool;
  private wildCards: WildCardRig3D;
  private treasureChest: TreasureChestRig3D;
  private weatherRig: WeatherRig3D;
  private disasterRig: DisasterEffectsRig3D;

  private actors = new Map<string, PlayerActor>();
  private room: RoomState | null = null;
  private localPlayerId: string | null = null;
  private appScreen: 'title' | 'lobby' | 'playing' | 'paused' | 'gameover' = 'title';
  private cameraPreset: CameraPreset = 'free';
  private cameraGoalActive = false;
  private userControllingCamera = false;
  private userMovedCamera = false;
  private titleManualControlUntil = 0;
  private activePointers = new Set<number>();
  private pointerDownClient = { id: -1, x: 0, y: 0 };
  private wildCardFocusActive = false;
  private returningCameraToSaved = false;
  private savedUserCamera: { pos: THREE.Vector3; target: THREE.Vector3 } | null = null;
  private wildCardCamPos = new THREE.Vector3();
  private wildCardCamTarget = new THREE.Vector3();

  private callbacks: SceneCallbacks;
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private keysPressed = new Set<string>();
  private lastLobbyEmitAt = 0;
  private localLobbyPos = { x: 0, z: 11.5, rotY: Math.PI };
  private lobbyWalkTarget: { x: number; z: number } | null = null;
  private lastWildCardKey = '';
  private lastMoveId = '';
  private pendingDiceMove: { move: MoveSequence; diceValue: number } | null = null;
  private labelOverlayHost: HTMLElement | null = null;
  private labelNodes = new Map<string, HTMLDivElement>();
  private labelCache = new Map<
    string,
    { text: string; bg: string; color: string; border: string; z: string; sx: number; sy: number; visible: boolean }
  >();
  private lastLabelTick = 0;

  private frameId = 0;
  private disposed = false;
  private suspended = false;
  private lastFrameMs = performance.now();
  private elapsed = 0;
  private cameraShake = 0;
  private currentOceanSpeed = 1.0;
  private waterOffsetX = 0;
  private waterOffsetY = 0;
  private foamPhase = 0;
  private lastHoverCheckMs = 0;
  private nextFireworkAt = 0;
  private celebrationTriggeredForWinner: string | null = null;

  constructor(
    container: HTMLElement,
    callbacks: SceneCallbacks,
    labelOverlayHost: HTMLElement | null
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.labelOverlayHost = labelOverlayHost;
    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      stencil: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.5));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    this.renderer.setSize(width, height);
    this.container.style.touchAction = 'none';
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';

    const domEl = this.renderer.domElement;
    const origSetCapture = domEl.setPointerCapture?.bind(domEl);
    const origReleaseCapture = domEl.releasePointerCapture?.bind(domEl);
    if (origSetCapture) {
      domEl.setPointerCapture = (id: number) => {
        try {
          origSetCapture(id);
        } catch {
          // Ignore interrupted/synthetic pointer capture errors on mobile browsers
        }
      };
    }
    if (origReleaseCapture) {
      domEl.releasePointerCapture = (id: number) => {
        try {
          if (domEl.hasPointerCapture?.(id)) {
            origReleaseCapture(id);
          }
        } catch {
          // Ignore already-released capture errors on Android pointercancel
        }
      };
    }

    container.appendChild(this.renderer.domElement);

    this.maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#BAE6FD');
    this.scene.fog = new THREE.Fog('#BAE6FD', 34, 88);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 160);
    this.getOverviewPose(false, _camPos, _camTarget);
    this.camera.position.copy(_camPos);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.copy(_camTarget);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.08;
    this.controls.rotateSpeed = 0.9;
    this.controls.zoomSpeed = 1.1;
    this.controls.panSpeed = 0.85;
    this.controls.screenSpacePanning = false;
    this.controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };
    this.controls.maxPolarAngle = Math.PI / 2.18;
    this.controls.minPolarAngle = 0.22;
    this.controls.minDistance = 5.5;
    this.controls.maxDistance = 74;
    this.controls.addEventListener('start', () => {
      this.userControllingCamera = true;
      if (this.appScreen === 'title') {
        this.titleManualControlUntil = this.elapsed + 5.0;
      } else {
        this.userMovedCamera = true;
      }
      // Player moved/zoomed manually: lock camera rock-still wherever they place it
      this.cameraGoalActive = false;
      this.returningCameraToSaved = false;
      if (this.cameraPreset !== 'free') {
        this.cameraPreset = 'free';
      }
    });
    this.controls.addEventListener('end', () => {
      this.userControllingCamera = false;
    });

    // Studio 3-point + Hemisphere lighting
    this.hemiLight = new THREE.HemisphereLight('#E0F2FE', '#FDE68A', 0.85);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight('#FFFBEB', 1.65);
    this.keyLight.position.set(14, 22, 12);
    if (!this.isSoftwareGl) {
      this.keyLight.castShadow = true;
      this.keyLight.shadow.mapSize.set(1024, 1024);
      this.keyLight.shadow.camera.near = 2;
      this.keyLight.shadow.camera.far = 55;
      this.keyLight.shadow.camera.left = -16;
      this.keyLight.shadow.camera.right = 16;
      this.keyLight.shadow.camera.top = 16;
      this.keyLight.shadow.camera.bottom = -16;
      this.keyLight.shadow.bias = -0.0005;
      this.keyLight.shadow.normalBias = 0.02;
    }
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight('#7DD3FC', 0.65);
    this.rimLight.position.set(-14, 10, -14);
    this.scene.add(this.rimLight);

    this.shadowTex = createContactShadowTexture();
    this.dice = new DicePhysicsActor(this.maxAnisotropy, !this.isSoftwareGl);
    this.particles = new ParticlePool();
    this.wildCards = new WildCardRig3D(this.maxAnisotropy);
    this.treasureChest = new TreasureChestRig3D(!this.isSoftwareGl);
    this.weatherRig = new WeatherRig3D();
    this.disasterRig = new DisasterEffectsRig3D();

    this.scene.add(
      this.dice.mesh,
      this.particles.mesh,
      this.wildCards.root,
      this.treasureChest.root,
      this.weatherRig.root,
      this.disasterRig.root
    );

    this.rebuildBoard('wild', 'summer', LADDERS, SNAKES, getWildTilesForMode('wild'));

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.tick();
  }

  public setCallbacks(cb: SceneCallbacks) {
    this.callbacks = cb;
  }

  public setPreviewMapTheme(theme: MapTheme) {
    this.previewMapTheme = theme;
    if (!this.room) {
      this.rebuildBoard('wild', theme, LADDERS, SNAKES, getWildTilesForMode('wild'));
    }
  }

  public setCameraPreset(preset: CameraPreset) {
    this.cameraPreset = preset;
    this.returningCameraToSaved = false;
    this.cameraGoalActive = preset === 'overview';
  }

  public setSuspended(suspended: boolean) {
    if (this.suspended === suspended || this.disposed) return;
    this.suspended = suspended;
    if (suspended) {
      cancelAnimationFrame(this.frameId);
      clearTimeout(this.frameId);
      this.frameId = 0;
    } else {
      this.lastFrameMs = performance.now();
      this.tick();
    }
  }

  private getOverviewPose(isLobby: boolean, outPos: THREE.Vector3, outTarget: THREE.Vector3) {
    const aspect = Math.max(0.35, this.camera.aspect || 1);
    const isHubWaiting = isLobby && !this.room;
    const isTabletOrDesktop = (this.renderer.domElement.clientWidth || 0) >= 740;
    const hubShiftX = isHubWaiting && isTabletOrDesktop ? (aspect < 0.95 ? -2.9 : -3.8) : 0;

    if (aspect >= 0.95) {
      if (isLobby) {
        outPos.set(hubShiftX, 17.5, 22.5);
        outTarget.set(hubShiftX, 0, isHubWaiting ? 0.5 : 1.5);
      } else {
        outPos.set(0, 15.5, 19.5);
        outTarget.set(0, 0, 0);
      }
      return;
    }
    // Narrow/portrait viewports (phones & portrait tablets): frame all 100 tiles + wooden frame cleanly
    const vTan = Math.tan(THREE.MathUtils.degToRad(this.camera.fov * 0.5));
    const hTan = vTan * aspect;
    const pitchCos = 0.62;
    const pitchSin = 0.785;
    const neededDist = (hubShiftX !== 0 ? 11.5 : 9.9) / hTan + 8.8 * pitchCos;
    const dist = THREE.MathUtils.clamp(neededDist, isLobby ? 34 : 30, 66);
    outTarget.set(hubShiftX, 0, isLobby ? 0.6 : 0.25);
    outPos.set(hubShiftX, dist * pitchSin, outTarget.z + dist * pitchCos);
  }

  private applyMapLighting(theme: MapTheme) {
    const cfg = MAP_THEME_PRESETS[theme];
    this.currentMapTheme = theme;
    this.targetMapTheme = theme;
    this.weatherRig.setWeather(cfg.weatherKind);

    if (!this.lightingInitialized) {
      this.lightingInitialized = true;
      this.scene.background = new THREE.Color(cfg.fogColor);
      this.scene.fog = new THREE.Fog(cfg.fogColor, cfg.fogNear, cfg.fogFar);
      this.hemiLight.color.set(cfg.hemiSky);
      this.hemiLight.groundColor.set(cfg.hemiGround);
      this.hemiLight.intensity = cfg.hemiIntensity;
      this.keyLight.color.set(cfg.keyColor);
      this.keyLight.intensity = cfg.keyIntensity;
      this.currentKeyBaseIntensity = cfg.keyIntensity;
      this.rimLight.color.set(cfg.rimColor);
      this.rimLight.intensity = cfg.rimIntensity;
      this.currentRimBaseIntensity = cfg.rimIntensity;
      return;
    }
  }

  private rebuildBoard(
    mode: GameMode,
    mapTheme: MapTheme,
    ladders: BoardLink[],
    snakes: BoardLink[],
    wildTiles: number[]
  ) {
    const lKey = ladders.map((l) => `${l.from}-${l.to}`).join(',');
    const sKey = snakes.map((s) => `${s.from}-${s.to}`).join(',');
    const layoutKey = `${mode}:${lKey}:${sKey}:${wildTiles.join(',')}`;

    if (this.boardVisuals && layoutKey === this.currentBoardKey) {
      if (mapTheme !== this.currentMapTheme) {
        this.applyMapLighting(mapTheme);
        this.boardVisuals.transitionToTheme(mapTheme);
      }
      return;
    }

    this.currentBoardKey = layoutKey;
    this.applyMapLighting(mapTheme);

    if (this.boardVisuals) {
      this.scene.remove(this.boardVisuals.root);
      this.boardVisuals.dispose();
    }
    this.boardVisuals = buildBoardEnvironment(
      mode,
      wildTiles,
      this.maxAnisotropy,
      !this.isSoftwareGl,
      { mapTheme, ladders, snakes }
    );
    this.scene.add(this.boardVisuals.root);
  }

  public syncState(
    screen: 'title' | 'lobby' | 'playing' | 'paused' | 'gameover',
    room: RoomState | null,
    localPlayerId: string | null
  ) {
    const prevScreen = this.appScreen;
    const prevRoomCode = this.room?.code ?? null;
    const prevPhase = this.room?.phase ?? null;
    this.appScreen = screen;
    this.room = room;
    this.localPlayerId = localPlayerId;

    if (prevScreen === 'title' && screen !== 'title') {
      this.userMovedCamera = false;
      this.cameraGoalActive = true;
    }

    if (room) {
      if (prevRoomCode !== room.code || (prevPhase === 'lobby' && room.phase !== 'lobby')) {
        this.userMovedCamera = false;
        this.cameraGoalActive = true;
      }
      if (room.phase !== 'finished') {
        this.celebrationTriggeredForWinner = null;
        this.treasureChest.reset();
      }
      this.rebuildBoard(
        room.settings.mode,
        room.settings.mapTheme ?? 'summer',
        room.ladders && room.ladders.length > 0 ? room.ladders : LADDERS,
        room.snakes && room.snakes.length > 0 ? room.snakes : SNAKES,
        room.wildTiles
      );
      if (this.boardVisuals) {
        const markers = this.boardVisuals.trapMarkers;
        for (let i = 0; i < markers.length; i++) {
          const tile = room.trapTiles[i];
          if (tile !== undefined) {
            const p = tileToWorld3D(tile);
            markers[i].position.set(p.x, 0.06, p.z);
            markers[i].visible = true;
          } else {
            markers[i].visible = false;
          }
        }
      }
      this.syncPlayerActors(room);
      this.syncWildCards(room);
    } else {
      // Leaving a room or returning to hub/title must completely clear victory & card animations
      this.celebrationTriggeredForWinner = null;
      this.pendingDiceMove = null;
      this.lastMoveId = '';
      this.lastWildCardKey = '';
      this.wildCardFocusActive = false;
      this.returningCameraToSaved = false;
      this.savedUserCamera = null;
      this.wildCards.hide();
      this.treasureChest.reset();
      this.rebuildBoard('wild', this.previewMapTheme, LADDERS, SNAKES, getWildTilesForMode('wild'));
      if (prevRoomCode !== null) {
        this.cameraGoalActive = true;
      }
      this.syncShowcaseActors();
    }
  }

  private syncShowcaseActors() {
    // Keep 4 lively showcase pawns idling on the title screen if no room joined yet
    const showcaseIds = new Set(['show_1', 'show_2', 'show_3', 'show_4']);
    for (const [id, actor] of this.actors.entries()) {
      if (!showcaseIds.has(id)) {
        this.scene.remove(actor.rig.root);
        disposeCharacterRig(actor.rig);
        this.actors.delete(id);
      }
    }
    const demoAvatars: Array<{
      id: string;
      tile: number;
      outfit: AvatarConfig['outfit'];
      outfitColor: string;
      hat: AvatarConfig['hat'];
      accessory: AvatarConfig['accessory'];
      shoes: AvatarConfig['shoes'];
    }> = [
      { id: 'show_1', tile: 1, outfit: 'mecha', outfitColor: '#38BDF8', hat: 'helmet', accessory: 'none', shoes: 'sneakers' },
      { id: 'show_2', tile: 22, outfit: 'dino', outfitColor: '#84CC16', hat: 'dino_hood', accessory: 'none', shoes: 'sneakers' },
      { id: 'show_3', tile: 41, outfit: 'cyber', outfitColor: '#EC4899', hat: 'cyber_helmet', accessory: 'none', shoes: 'sneakers' },
      { id: 'show_4', tile: 76, outfit: 'shadow', outfitColor: '#1E293B', hat: 'ninja_hood', accessory: 'katana', shoes: 'sneakers' },
    ];
    for (let i = 0; i < demoAvatars.length; i++) {
      const d = demoAvatars[i];
      if (!this.actors.has(d.id)) {
        const rig = buildCharacterRig(
          {
            hairstyle: 'spiky',
            hairColor: '#1C1917',
            skinTone: '#FFDFC4',
            outfit: d.outfit,
            outfitColor: d.outfitColor,
            hat: d.hat,
            glasses: 'none',
            accessory: d.accessory,
            shoes: d.shoes,
            emote: 'wave',
            victoryDance: 'spin_jump',
          },
          this.shadowTex,
          !this.isSoftwareGl
        );
        const pos = tileToWorld3D(d.tile);
        rig.root.position.set(pos.x, 0.04, pos.z);
        this.scene.add(rig.root);
        this.actors.set(d.id, {
          playerId: d.id,
          rig,
          x: pos.x,
          y: 0.04,
          z: pos.z,
          rotY: 0,
          animMode: 'idle',
          animQueue: [],
          emoteUntil: 0,
          lastEmoteAt: 0,
        });
      }
    }
  }

  private syncPlayerActors(room: RoomState) {
    const activeIds = new Set(room.players.map((p) => p.id));

    for (const [id, actor] of this.actors.entries()) {
      if (!activeIds.has(id)) {
        this.scene.remove(actor.rig.root);
        disposeCharacterRig(actor.rig);
        this.actors.delete(id);
      }
    }
    for (const [id, node] of this.labelNodes.entries()) {
      if (!activeIds.has(id)) {
        node.remove();
        this.labelNodes.delete(id);
        this.labelCache.delete(id);
      }
    }

    // Group players per tile so multiple pawns on the same tile don't overlap
    const tileCounts = new Map<number, string[]>();
    let maxTile = 1;
    for (const p of room.players) {
      if (p.tile > maxTile) maxTile = p.tile;
      const list = tileCounts.get(p.tile) ?? [];
      list.push(p.id);
      tileCounts.set(p.tile, list);
    }
    const showLeaderCrown = room.phase !== 'lobby' && maxTile > 1;

    for (const p of room.players) {
      let actor = this.actors.get(p.id);
      const key = getAvatarConfigKey(p.avatar);
      if (!actor || actor.rig.configKey !== key) {
        if (actor) {
          this.scene.remove(actor.rig.root);
          disposeCharacterRig(actor.rig);
        }
        const rig = buildCharacterRig(p.avatar, this.shadowTex, !this.isSoftwareGl);
        const startPos =
          room.phase === 'lobby' ? { x: p.lobbyPos.x, z: p.lobbyPos.z } : tileToWorld3D(p.tile);
        const startY = room.phase === 'lobby' ? -0.35 : 0.04;
        rig.root.position.set(startPos.x, startY, startPos.z);
        rig.root.rotation.y = room.phase === 'lobby' ? p.lobbyPos.rotY : 0;
        this.scene.add(rig.root);

        actor = {
          playerId: p.id,
          rig,
          x: startPos.x,
          y: startY,
          z: startPos.z,
          rotY: room.phase === 'lobby' ? p.lobbyPos.rotY : 0,
          animMode: 'idle',
          animQueue: [],
          emoteUntil: actor?.emoteUntil ?? 0,
          lastEmoteAt: actor?.lastEmoteAt ?? 0,
          activeEmote: actor?.activeEmote,
        };
        this.actors.set(p.id, actor);

        if (p.id === this.localPlayerId && room.phase === 'lobby') {
          this.localLobbyPos = { ...p.lobbyPos };
        }
      }

      actor.rig.shieldRing.visible = p.goldenShields > 0 && room.phase !== 'lobby';
      actor.rig.snakeWardRing.visible = p.snakeShields > 0 && room.phase !== 'lobby';
      actor.rig.leaderCrown.visible = showLeaderCrown && p.tile === maxTile;

      if (p.lastEmote && p.lastEmote.at > actor.lastEmoteAt) {
        actor.lastEmoteAt = p.lastEmote.at;
        actor.activeEmote = p.lastEmote.type;
        actor.rig.emoteMode = p.lastEmote.type;
        if (Date.now() - p.lastEmote.at < 2600) {
          actor.emoteUntil = Date.now() + 2600;
          this.particles.burst(
            actor.x,
            actor.y + 1.1,
            actor.z,
            10,
            [0xfacc15, 0x38bdf8, 0xf472b6, 0x34d399],
            3.2,
            6
          );
        }
      }

      if (room.phase === 'lobby') {
        if (p.id !== this.localPlayerId) {
          // Smoothly steer remote lobby players
          actor.x = THREE.MathUtils.lerp(actor.x, p.lobbyPos.x, 0.25);
          actor.z = THREE.MathUtils.lerp(actor.z, p.lobbyPos.z, 0.25);
          actor.rotY = p.lobbyPos.rotY;
          actor.y = -0.35;
        }
      } else if (actor.animQueue.length === 0 && this.pendingDiceMove?.move.playerId !== p.id) {
        const occupants = tileCounts.get(p.tile) ?? [p.id];
        const idxInTile = occupants.indexOf(p.id);
        const offset = getSlotOffsetOnTile(Math.max(0, idxInTile), occupants.length);
        const pos = tileToWorld3D(p.tile);
        actor.x = pos.x + offset.dx;
        actor.y = 0.04;
        actor.z = pos.z + offset.dz;
      }

      if (room.phase !== 'finished') {
        this.celebrationTriggeredForWinner = null;
      }
      if (
        room.phase === 'finished' &&
        room.winnerId === p.id &&
        actor.animQueue.length === 0 &&
        this.pendingDiceMove?.move.playerId !== p.id
      ) {
        actor.animMode = 'victory';
      }
    }

    // Handle swap or card moves without dice roll
    if (
      room.lastMove &&
      room.lastMove.id !== this.lastMoveId &&
      room.lastMove.diceValue === null
    ) {
      this.lastMoveId = room.lastMove.id;
      this.enqueueMoveAnimation(room.lastMove);
    }
  }

  public triggerDiceRoll(playerId: string, diceValue: number, move: MoveSequence) {
    if (this.pendingDiceMove) {
      const prev = this.pendingDiceMove.move;
      this.pendingDiceMove = null;
      this.enqueueMoveAnimation(prev);
    }
    this.lastMoveId = move.id;
    const actor = this.actors.get(playerId);
    const originX = actor?.x ?? 0;
    const originZ = actor?.z ?? 0;
    this.pendingDiceMove = { move, diceValue };
    this.dice.launch(diceValue, originX, originZ);
    soundEngine.playDiceRoll();
  }

  public triggerWildCardReveal(
    selectedIndex: number,
    card: WildCard,
    blockedByShield: boolean
  ) {
    this.wildCards.reveal(selectedIndex, card, blockedByShield);
    const isGood = blockedByShield || card.polarity === 'good';
    soundEngine.playWildCardReveal(isGood);
    const pos = this.wildCards.root.position;
    this.particles.burst(
      pos.x,
      pos.y,
      pos.z,
      26,
      isGood ? [0x10b981, 0xfacc15, 0x34d399] : [0xef4444, 0x7f1d1d, 0xf97316],
      5.5,
      9
    );
    if (!isGood) {
      this.cameraShake = 0.35;
    }
  }

  public triggerNaturalDisaster(disaster: NaturalDisasterEvent) {
    this.disasterRig.trigger(disaster);
    soundEngine.playDisaster(disaster.type);

    if (disaster.type === 'earthquake') {
      this.cameraShake = 0.85;
    } else if (disaster.type === 'lightning_strike') {
      this.cameraShake = 0.55;
    } else if (disaster.type === 'meteor_shower') {
      this.cameraShake = 0.7;
    } else if (disaster.type === 'tsunami') {
      this.cameraShake = 0.45;
    }

    const paletteMap: Record<NaturalDisasterEvent['type'], number[]> = {
      earthquake: [0x92400e, 0xd97706, 0x78716c],
      lightning_strike: [0x38bdf8, 0xfacc15, 0xe0f2fe],
      tsunami: [0x0284c7, 0x7dd3fc, 0xffffff],
      tornado: [0x94a3b8, 0xe2e8f0, 0x64748b],
      meteor_shower: [0xf97316, 0xef4444, 0xfacc15],
      blizzard: [0xbae6fd, 0xffffff, 0x38bdf8],
    };
    const palette = paletteMap[disaster.type];
    const tiles = disaster.targetTiles.length > 0 ? disaster.targetTiles : [35, 62];
    for (const tile of tiles.slice(0, 4)) {
      const p = tileToWorld3D(tile);
      this.particles.burst(p.x, 0.5, p.z, 22, palette, 5.8, 7.5);
    }
  }

  private enqueueMoveAnimation(move: MoveSequence) {
    const actor = this.actors.get(move.playerId);
    if (!actor) return;

    let curTile = move.fromTile;
    let curPos = tileToWorld3D(curTile);
    const hit100Index = move.walkPath.indexOf(100);

    move.walkPath.forEach((nextTile, i) => {
      const nextPos = tileToWorld3D(nextTile);
      const isBounceBack = hit100Index !== -1 && i > hit100Index;
      actor.animQueue.push({
        type: 'walk',
        fromX: curPos.x,
        fromY: 0.04,
        fromZ: curPos.z,
        toX: nextPos.x,
        toY: 0.04,
        toZ: nextPos.z,
        duration: 0.24,
        elapsed: 0,
        stepNum: i,
        toTile: nextTile,
        isBounceBack,
      });
      curTile = nextTile;
      curPos = nextPos;
    });

    if (
      move.transitionType !== 'none' &&
      move.transitionFrom !== null &&
      move.transitionTo !== null
    ) {
      const fromP = tileToWorld3D(move.transitionFrom);
      const toP = tileToWorld3D(move.transitionTo);
      const isSnake = move.transitionType === 'snake';
      const isLadder = move.transitionType === 'ladder';
      actor.animQueue.push({
        type: isLadder ? 'climb' : isSnake ? 'slide' : 'swap',
        fromX: fromP.x,
        fromY: 0.04,
        fromZ: fromP.z,
        toX: toP.x,
        toY: 0.04,
        toZ: toP.z,
        duration: isSnake ? 1.45 : isLadder ? 1.35 : 0.85,
        elapsed: 0,
        toTile: move.transitionTo,
        snakeFromTile: isSnake ? move.transitionFrom : undefined,
        ladderFromTile: isLadder ? move.transitionFrom : undefined,
      });
    }
  }

  private updateWildCardCameraLayout(anchorX: number, anchorZ: number) {
    const aspect = Math.max(0.35, this.camera.aspect || 1);
    const vTan = Math.tan(THREE.MathUtils.degToRad(this.camera.fov * 0.5));
    const hTan = vTan * aspect;

    // 3 cards with 2.02 spacing span 5.79 world units; frame 7.3 units horizontally for clean side margins on mobile portrait
    const horizDist = (7.3 * 0.5) / hTan;
    const vertDist = (5.0 * 0.5) / vTan;
    const focusDist = THREE.MathUtils.clamp(Math.max(horizDist, vertDist, 7.0), 7.0, 20.5);

    const dirX = this.camera.position.x - anchorX;
    const dirZ = this.camera.position.z - anchorZ;
    const horizLen = Math.hypot(dirX, dirZ) || 1;
    const nx = dirX / horizLen;
    const nz = dirZ / horizLen;

    const isPortrait = aspect < 1;
    this.wildCards.revealScale = isPortrait ? 1.85 : 1.24;
    this.wildCardCamTarget.set(anchorX, isPortrait ? 3.2 : 2.55, anchorZ);
    this.wildCardCamPos.set(
      anchorX + nx * focusDist,
      isPortrait ? 4.45 : 3.65,
      anchorZ + nz * focusDist
    );
  }

  private syncWildCards(room: RoomState) {
    if (room.phase === 'wild_card' && room.wildCardSession) {
      const key = `${room.wildCardSession.playerId}:${room.wildCardSession.tile}`;
      if (key !== this.lastWildCardKey) {
        this.lastWildCardKey = key;
        if (!this.wildCardFocusActive) {
          // Save the exact camera position & target where the player placed it
          this.savedUserCamera = {
            pos: this.camera.position.clone(),
            target: this.controls.target.clone(),
          };
          this.wildCardFocusActive = true;
          this.returningCameraToSaved = false;
          this.cameraGoalActive = false;
        }

        const pos = tileToWorld3D(room.wildCardSession.tile);
        const anchorX = THREE.MathUtils.clamp(pos.x, -4.5, 4.5);
        const anchorZ = THREE.MathUtils.clamp(pos.z, -4.5, 4.5);

        this.updateWildCardCameraLayout(anchorX, anchorZ);
        this.wildCards.show(room.wildCardSession.choices, anchorX, anchorZ, this.wildCardCamPos);
        soundEngine.playWildCardAppear();
      }
    } else {
      this.lastWildCardKey = '';
      if (this.wildCards.visible) {
        this.wildCards.hide();
      }
      if (this.wildCardFocusActive) {
        this.wildCardFocusActive = false;
        if (this.savedUserCamera) {
          this.returningCameraToSaved = true;
        }
      }
    }
  }

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    this.renderer.domElement.addEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown, {
      capture: true,
    });
    window.addEventListener('pointerup', this.handlePointerEnd);
    window.addEventListener('pointercancel', this.handlePointerEnd);
    this.renderer.domElement.addEventListener('touchend', this.handleTouchReset, { passive: true });
    this.renderer.domElement.addEventListener('touchcancel', this.handleTouchReset, { passive: true });
  }

  private handleResize = () => {
    if (this.disposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    if (this.wildCardFocusActive && this.wildCards.visible) {
      this.updateWildCardCameraLayout(
        this.wildCards.root.position.x,
        this.wildCards.root.position.z
      );
    } else if (!this.userMovedCamera || this.cameraPreset === 'overview') {
      this.cameraGoalActive = true;
    }
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
    this.keysPressed.add(e.code);
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keysPressed.delete(e.code);
  };

  private handleBlur = () => {
    this.keysPressed.clear();
    this.activePointers.clear();
    this.userControllingCamera = false;
    this.resetStaleOrbitPointers();
  };

  private handleVisibilityChange = () => {
    if (document.hidden) {
      this.handleBlur();
    }
  };

  private resetStaleOrbitPointers() {
    // Android Chrome can fire pointercancel after pointer capture is gone or leave stale IDs
    // in Three.js OrbitControls._pointers, which permanently locks touch orbit/zoom.
    const internal = this.controls as unknown as {
      _pointers?: unknown[];
      connect?: (dom: HTMLElement) => void;
    };
    if (internal._pointers && internal._pointers.length > 0) {
      this.controls.disconnect();
      internal.connect?.(this.renderer.domElement);
      this.controls.update();
    }
  }

  private handleTouchReset = (e: TouchEvent) => {
    if (e.touches.length === 0) {
      this.activePointers.clear();
      this.userControllingCamera = false;
      window.setTimeout(() => {
        if (!this.disposed && this.activePointers.size === 0) {
          this.resetStaleOrbitPointers();
        }
      }, 0);
    }
  };

  private handlePointerEnd = (e: PointerEvent) => {
    this.activePointers.delete(e.pointerId);

    // Trigger lobby walk only on a clean short tap (not a camera drag or multi-touch pinch)
    if (
      e.type === 'pointerup' &&
      this.pointerDownClient.id === e.pointerId &&
      this.activePointers.size === 0 &&
      this.room?.phase === 'lobby' &&
      this.appScreen === 'lobby' &&
      e.button === 0
    ) {
      const moved = Math.hypot(
        e.clientX - this.pointerDownClient.x,
        e.clientY - this.pointerDownClient.y
      );
      if (moved < 9) {
        this.updatePointer(e);
        this.raycaster.setFromCamera(this.pointer, this.camera);
        const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.35);
        const hitPt = new THREE.Vector3();
        if (this.raycaster.ray.intersectPlane(groundPlane, hitPt)) {
          const dist = Math.hypot(hitPt.x, hitPt.z);
          if (dist > 9.4 && dist < 19.5) {
            this.lobbyWalkTarget = { x: hitPt.x, z: hitPt.z };
          }
        }
      }
    }

    if (this.pointerDownClient.id === e.pointerId) {
      this.pointerDownClient.id = -1;
    }

    if (this.activePointers.size === 0) {
      this.userControllingCamera = false;
      window.setTimeout(() => {
        if (!this.disposed && this.activePointers.size === 0) {
          this.resetStaleOrbitPointers();
        }
      }, 0);
    }
  };

  private updatePointer(e: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private handlePointerMove = (e: PointerEvent) => {
    if (!this.wildCards.visible || this.wildCards.selectedIndex !== null) {
      this.wildCards.hoveredIndex = null;
      return;
    }
    const now = performance.now();
    if (now - this.lastHoverCheckMs < 24) return;
    this.lastHoverCheckMs = now;

    this.updatePointer(e);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.wildCards.hitMeshes, false);
    if (hits.length > 0) {
      const idx = hits[0].object.userData.cardIndex as number;
      this.wildCards.hoveredIndex = idx;
      this.renderer.domElement.style.cursor = 'pointer';
    } else {
      this.wildCards.hoveredIndex = null;
      this.renderer.domElement.style.cursor = 'grab';
    }
  };

  private handlePointerDown = (e: PointerEvent) => {
    this.activePointers.add(e.pointerId);
    if (e.isPrimary) {
      this.pointerDownClient = { id: e.pointerId, x: e.clientX, y: e.clientY };
    } else {
      this.pointerDownClient.id = -1;
    }

    this.updatePointer(e);
    this.raycaster.setFromCamera(this.pointer, this.camera);

    // Check 3D Wild Card selection click in capture phase BEFORE OrbitControls steals it
    if (
      this.wildCards.visible &&
      this.wildCards.selectedIndex === null &&
      this.room?.wildCardSession?.playerId === this.localPlayerId
    ) {
      const hits = this.raycaster.intersectObjects(this.wildCards.hitMeshes, false);
      if (hits.length > 0) {
        e.stopPropagation();
        const idx = hits[0].object.userData.cardIndex as number;
        this.wildCards.hoveredIndex = idx;
        this.callbacks.onPickWildCard(idx);
        this.activePointers.delete(e.pointerId);
        return;
      }
    }
  };

  private updateLobbyMovement(dt: number) {
    if (!this.room || this.room.phase !== 'lobby' || !this.localPlayerId) return;
    const actor = this.actors.get(this.localPlayerId);
    if (!actor) return;

    let moveX = 0;
    let moveZ = 0;
    if (this.keysPressed.has('KeyW') || this.keysPressed.has('ArrowUp')) moveZ -= 1;
    if (this.keysPressed.has('KeyS') || this.keysPressed.has('ArrowDown')) moveZ += 1;
    if (this.keysPressed.has('KeyA') || this.keysPressed.has('ArrowLeft')) moveX -= 1;
    if (this.keysPressed.has('KeyD') || this.keysPressed.has('ArrowRight')) moveX += 1;

    if (moveX !== 0 || moveZ !== 0) {
      this.lobbyWalkTarget = null;
      const len = Math.hypot(moveX, moveZ);
      moveX /= len;
      moveZ /= len;
    } else if (this.lobbyWalkTarget) {
      const dx = this.lobbyWalkTarget.x - this.localLobbyPos.x;
      const dz = this.lobbyWalkTarget.z - this.localLobbyPos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.2) {
        moveX = dx / dist;
        moveZ = dz / dist;
      } else {
        this.lobbyWalkTarget = null;
      }
    }

    if (moveX !== 0 || moveZ !== 0) {
      const speed = 5.4;
      let nextX = this.localLobbyPos.x + moveX * speed * dt;
      let nextZ = this.localLobbyPos.z + moveZ * speed * dt;

      // Keep outside the center board frame & inside the island perimeter
      if (Math.abs(nextX) < 9.1 && Math.abs(nextZ) < 9.1) {
        if (Math.abs(this.localLobbyPos.x) >= 9.1) nextX = this.localLobbyPos.x;
        else nextZ = this.localLobbyPos.z;
      }
      const rad = Math.hypot(nextX, nextZ);
      if (rad > 18.8) {
        nextX *= 18.8 / rad;
        nextZ *= 18.8 / rad;
      }

      const rotY = Math.atan2(moveX, moveZ);
      this.localLobbyPos = { x: nextX, z: nextZ, rotY };
      actor.x = nextX;
      actor.y = -0.35;
      actor.z = nextZ;
      actor.rotY = rotY;
      actor.animMode = 'walk';

      const now = performance.now();
      if (now - this.lastLobbyEmitAt > 90) {
        this.lastLobbyEmitAt = now;
        this.callbacks.onLobbyMove(nextX, nextZ, rotY);
      }
    } else if (actor.animMode === 'walk') {
      actor.animMode = 'idle';
    }
  }

  private updateActors(dt: number) {
    const now = Date.now();
    for (const actor of this.actors.values()) {
      if (actor.animQueue.length > 0) {
        const seg = actor.animQueue[0];
        seg.elapsed += dt;
        const progress = Math.min(1, seg.elapsed / seg.duration);

        if (seg.type === 'walk') {
          actor.animMode = 'walk';
          actor.x = THREE.MathUtils.lerp(seg.fromX, seg.toX, progress);
          actor.z = THREE.MathUtils.lerp(seg.fromZ, seg.toZ, progress);
          actor.y = 0.04 + Math.sin(progress * Math.PI) * 0.35;
          const dx = seg.toX - seg.fromX;
          const dz = seg.toZ - seg.fromZ;
          if (Math.abs(dx) > 0.01 || Math.abs(dz) > 0.01) {
            actor.rotY = Math.atan2(dx, dz);
          }
          if (seg.elapsed - dt <= 0.001) {
            if (seg.isBounceBack) soundEngine.playBounceBack();
            else soundEngine.playStep(seg.stepNum ?? 0);
          }
        } else if (seg.type === 'climb') {
          actor.animMode = 'climb';
          if (seg.elapsed - dt <= 0.001) soundEngine.playLadderClimb();
          const ladder =
            seg.ladderFromTile !== undefined
              ? this.boardVisuals?.ladderByFromTile.get(seg.ladderFromTile)
              : undefined;
          const rungs = ladder?.rungCount ?? 6;
          // Smooth rung-by-rung stepping cadence up the ladder rail plane
          const stepPulse = Math.abs(Math.sin(progress * rungs * Math.PI));
          const sx = ladder ? ladder.start.x : seg.fromX;
          const sz = ladder ? ladder.start.z : seg.fromZ;
          const ex = ladder ? ladder.end.x : seg.toX;
          const ez = ladder ? ladder.end.z : seg.toZ;
          actor.x = THREE.MathUtils.lerp(sx, ex, progress);
          actor.z = THREE.MathUtils.lerp(sz, ez, progress);
          actor.y = 0.24 + stepPulse * 0.1 + Math.sin(progress * Math.PI) * 0.22;
          actor.rotY = Math.atan2(ex - sx, ez - sz);
          if (progress > 0.92 && seg.elapsed - dt < seg.duration * 0.92) {
            this.particles.burst(ex, 0.55, ez, 14, [0xfde047, 0xf59e0b, 0xffffff], 4.2, 8);
          }
        } else if (seg.type === 'slide') {
          actor.animMode = 'eaten';
          const snake =
            seg.snakeFromTile !== undefined
              ? this.boardVisuals?.snakeByFromTile.get(seg.snakeFromTile)
              : undefined;
          const prevProgress = Math.max(0, (seg.elapsed - dt) / seg.duration);

          if (seg.elapsed - dt <= 0.001) {
            soundEngine.playSnakeSlide();
            this.cameraShake = 0.44;
            this.particles.burst(
              seg.fromX,
              0.55,
              seg.fromZ,
              22,
              [0xef4444, 0x84cc16, 0x18181b],
              5.2,
              9
            );
          }

          if (progress < 0.30) {
            // Phase 1: Snake rears, lunges forward with wide jaws & snatches player into mouth
            const biteT = progress / 0.30;
            if (snake) {
              snake.strikeProgress = biteT;
              snake.swallowT = -1;
            }
            const mouthX = snake ? snake.head.position.x : seg.fromX;
            const mouthY = snake ? snake.head.position.y - 0.05 : 0.45;
            const mouthZ = snake ? snake.head.position.z : seg.fromZ;
            const pull = biteT < 0.4 ? biteT * 0.35 : (biteT - 0.4) / 0.6;
            actor.x = THREE.MathUtils.lerp(seg.fromX, mouthX, pull);
            actor.z = THREE.MathUtils.lerp(seg.fromZ, mouthZ, pull);
            actor.y = THREE.MathUtils.lerp(0.04, mouthY, pull);
            actor.rig.root.scale.setScalar(THREE.MathUtils.lerp(1, 0.24, Math.max(0, (biteT - 0.35) / 0.65)));
          } else if (progress < 0.86) {
            // Phase 2: Swallowed & traveling inside the snake's moving bulge along the curve
            const bodyT = (progress - 0.30) / 0.56;
            if (snake) {
              snake.strikeProgress = 1 + bodyT;
              snake.swallowT = bodyT;
              snake.curve.getPointAt(bodyT, _curvePt);
              actor.x = _curvePt.x;
              actor.y = _curvePt.y;
              actor.z = _curvePt.z;
            } else {
              actor.x = THREE.MathUtils.lerp(seg.fromX, seg.toX, bodyT);
              actor.z = THREE.MathUtils.lerp(seg.fromZ, seg.toZ, bodyT);
              actor.y = 0.22;
            }
            actor.rig.root.scale.setScalar(0.22);
          } else {
            // Phase 3: Spat out onto tail tile!
            const popT = (progress - 0.86) / 0.14;
            if (prevProgress < 0.86) {
              this.particles.burst(
                seg.toX,
                0.35,
                seg.toZ,
                16,
                [0x84cc16, 0x10b981, 0xfacc15],
                4.5,
                8
              );
            }
            if (snake) {
              snake.strikeProgress = -1;
              snake.swallowT = -1;
              snake.curve.getPointAt(1, _curvePt);
            } else {
              _curvePt.set(seg.toX, 0.15, seg.toZ);
            }
            actor.x = THREE.MathUtils.lerp(_curvePt.x, seg.toX, popT);
            actor.z = THREE.MathUtils.lerp(_curvePt.z, seg.toZ, popT);
            actor.y = 0.04 + Math.sin(popT * Math.PI) * 0.92;
            actor.rig.root.scale.setScalar(THREE.MathUtils.lerp(0.2, 1, popT));
          }
          actor.rotY = Math.atan2(seg.toX - seg.fromX, seg.toZ - seg.fromZ);
        } else {
          // swap teleport hop
          actor.animMode = 'emote';
          actor.x = THREE.MathUtils.lerp(seg.fromX, seg.toX, progress);
          actor.z = THREE.MathUtils.lerp(seg.fromZ, seg.toZ, progress);
          actor.y = 0.04 + Math.sin(progress * Math.PI) * 2.2;
        }

        if (progress >= 1) {
          actor.x = seg.toX;
          actor.y = 0.04;
          actor.z = seg.toZ;
          actor.rig.root.scale.setScalar(1);
          if (seg.snakeFromTile !== undefined) {
            const s = this.boardVisuals?.snakeByFromTile.get(seg.snakeFromTile);
            if (s) {
              s.strikeProgress = -1;
              s.swallowT = -1;
            }
          }
          const landed100 = seg.toTile === 100;
          actor.animQueue.shift();
          if (landed100 && actor.animQueue.length === 0) {
            this.triggerTile100VictoryBurst(actor.x, actor.z, actor.playerId);
          }
          if (actor.animQueue.length === 0) {
            actor.animMode = 'idle';
            if (this.room?.winnerId === actor.playerId) {
              actor.animMode = 'victory';
              this.triggerTile100VictoryBurst(actor.x, actor.z, actor.playerId);
            }
          }
        }
      } else if (
        this.room?.phase === 'finished' &&
        this.room.winnerId === actor.playerId &&
        this.pendingDiceMove?.move.playerId !== actor.playerId
      ) {
        actor.rig.root.scale.setScalar(1);
        actor.animMode = 'victory';
        if (this.celebrationTriggeredForWinner !== actor.playerId) {
          this.triggerTile100VictoryBurst(actor.x, actor.z, actor.playerId);
        }
        // Continuous fluttering confetti around Tile 100 + sky firework explosions
        if (Math.random() < dt * 4.5) {
          this.particles.burst(
            actor.x + (Math.random() - 0.5) * 2.2,
            2.4 + Math.random() * 1.4,
            actor.z + (Math.random() - 0.5) * 2.2,
            10,
            [0xfacc15, 0x38bdf8, 0xf472b6, 0x34d399, 0xa855f7],
            3.8,
            3.8
          );
        }
        if (this.elapsed >= this.nextFireworkAt) {
          this.nextFireworkAt = this.elapsed + 0.55 + Math.random() * 0.35;
          const fx = actor.x + (Math.random() - 0.5) * 5.2;
          const fy = 4.2 + Math.random() * 2.8;
          const fz = actor.z + (Math.random() - 0.5) * 4.2;
          const palettes = [
            [0xfacc15, 0xfef08a, 0xf97316],
            [0x38bdf8, 0x818cf8, 0xffffff],
            [0xec4899, 0xf43f5e, 0xfde047],
            [0x34d399, 0x10b981, 0xfacc15],
          ];
          const pal = palettes[Math.floor(Math.random() * palettes.length)];
          this.particles.burst(fx, fy, fz, 28, pal, 6.8, 4.5);
          soundEngine.playFireworkPop();
        }
      } else if (actor.emoteUntil > now) {
        actor.rig.root.scale.setScalar(1);
        actor.animMode = 'emote';
      } else if (actor.animMode !== 'walk') {
        actor.rig.root.scale.setScalar(1);
        actor.animMode = 'idle';
      }

      actor.rig.root.position.set(actor.x, actor.y, actor.z);
      actor.rig.root.rotation.y = actor.rotY;
      animateCharacterRig(
        actor.rig,
        actor.animMode,
        this.elapsed,
        actor.playerId.charCodeAt(0) * 0.37
      );
    }
  }

  private triggerTile100VictoryBurst(x: number, z: number, playerId: string) {
    if (this.celebrationTriggeredForWinner === playerId) return;
    this.celebrationTriggeredForWinner = playerId;
    const t100 = tileToWorld3D(100);
    this.treasureChest.triggerOpen(t100.x, t100.z);
    soundEngine.playVictory();
    soundEngine.playTreasureOpen();
    this.particles.burst(
      x,
      1.6,
      z,
      44,
      [0xfacc15, 0x0ea5e9, 0xec4899, 0x10b981, 0xa855f7],
      6.4,
      4.2
    );
    this.particles.burst(x - 1.4, 4.8, z - 0.5, 28, [0xfacc15, 0xf43f5e, 0xffffff], 6.8, 4.5);
    this.particles.burst(x + 1.6, 5.4, z + 0.6, 28, [0x38bdf8, 0x34d399, 0xfef08a], 6.8, 4.5);
    this.nextFireworkAt = this.elapsed + 0.45;
  }

  private updateCamera(dt: number) {
    // When user is actively dragging/zooming, let OrbitControls handle everything cleanly
    if (this.userControllingCamera) {
      this.controls.update();
      return;
    }

    let wantsAutoMove = false;

    if (this.appScreen === 'title' && this.elapsed >= this.titleManualControlUntil) {
      const ang = Math.sin(this.elapsed * 0.25) * 0.42;
      const aspect = Math.max(0.35, this.camera.aspect || 1);
      const isTabletOrDesktop = (this.renderer.domElement.clientWidth || 0) >= 740;
      if (aspect < 0.95) {
        this.getOverviewPose(false, _camPos, _camTarget);
        const radius = Math.hypot(_camPos.x, _camPos.z);
        const shiftX = isTabletOrDesktop ? -2.9 : 0;
        _camPos.x = shiftX + Math.sin(ang) * radius * (isTabletOrDesktop ? 0.25 : 0.55);
        _camPos.z = Math.cos(ang * 0.6) * radius;
        _camTarget.x = shiftX;
      } else {
        _camPos.set(Math.sin(ang) * 20.5 - 3.6, 14.2, Math.cos(ang) * 20.5);
        _camTarget.set(-3.8, 0.4, 0.3);
      }
      wantsAutoMove = true;
    } else if (this.wildCardFocusActive && this.room?.phase === 'wild_card') {
      // Focus smoothly onto the 3 Wild Cards so player can read & pick easily
      _camPos.copy(this.wildCardCamPos);
      _camTarget.copy(this.wildCardCamTarget);
      wantsAutoMove = true;
    } else if (this.returningCameraToSaved && this.savedUserCamera) {
      // Return smoothly back to the exact camera position & target the player placed
      _camPos.copy(this.savedUserCamera.pos);
      _camTarget.copy(this.savedUserCamera.target);
      wantsAutoMove = true;
      const dist =
        this.camera.position.distanceTo(_camPos) + this.controls.target.distanceTo(_camTarget);
      if (dist < 0.08) {
        this.camera.position.copy(_camPos);
        this.controls.target.copy(_camTarget);
        this.returningCameraToSaved = false;
        this.savedUserCamera = null;
        this.controls.update();
        return;
      }
    } else if (
      this.room &&
      this.room.phase === 'finished' &&
      this.room.winnerId &&
      this.pendingDiceMove?.move.playerId !== this.room.winnerId &&
      (this.actors.get(this.room.winnerId)?.animQueue.length ?? 0) === 0
    ) {
      const winActor = this.actors.get(this.room.winnerId);
      const wx = winActor?.x ?? tileToWorld3D(100).x;
      const wz = winActor?.z ?? tileToWorld3D(100).z;
      const orbitX = Math.sin(this.elapsed * 0.5) * 3.2;
      _camTarget.set(wx, 1.0, wz - 0.3);
      _camPos.set(wx + orbitX, 5.2, wz + 8.4);
      wantsAutoMove = true;
    } else if (this.cameraGoalActive || this.cameraPreset === 'overview') {
      this.getOverviewPose(this.room?.phase === 'lobby' || !this.room, _camPos, _camTarget);
      wantsAutoMove = true;
      if (this.cameraGoalActive && this.cameraPreset !== 'overview') {
        const dist =
          this.camera.position.distanceTo(_camPos) + this.controls.target.distanceTo(_camTarget);
        if (dist < 0.12) {
          this.cameraGoalActive = false;
        }
      }
    } else if (this.cameraPreset === 'follow' && this.room) {
      const activePlayer = this.room.players[this.room.currentTurnIndex];
      const actor = activePlayer ? this.actors.get(activePlayer.id) : null;
      if (actor) {
        _camTarget.set(actor.x * 0.65, actor.y + 0.7, actor.z * 0.65);
        _camPos.set(actor.x * 0.55, 11.2, actor.z * 0.55 + 12.8);
        wantsAutoMove = true;
      }
    }

    if (this.cameraShake > 0.001) {
      if (!wantsAutoMove) {
        _camPos.copy(this.camera.position);
        _camTarget.copy(this.controls.target);
        wantsAutoMove = true;
      }
      _camPos.x += (Math.random() - 0.5) * this.cameraShake * 0.8;
      _camPos.y += (Math.random() - 0.5) * this.cameraShake * 0.8;
      this.cameraShake = Math.max(0, this.cameraShake - dt * 1.4);
    }

    if (wantsAutoMove) {
      const speed = this.wildCardFocusActive || this.cameraGoalActive ? 8.5 : this.returningCameraToSaved ? 6.2 : 5.5;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camPos.x, speed, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camPos.y, speed, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camPos.z, speed, dt);
      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, _camTarget.x, speed, dt);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, _camTarget.y, speed, dt);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, _camTarget.z, speed, dt);
    }
    this.controls.update();
  }

  private updateLabels() {
    if (
      !this.labelOverlayHost ||
      !this.room ||
      this.appScreen === 'title' ||
      this.wildCards.visible ||
      this.room.phase === 'wild_card'
    ) {
      for (const [id, node] of this.labelNodes.entries()) {
        const cached = this.labelCache.get(id);
        if (!cached || cached.visible) {
          node.style.display = 'none';
          this.labelCache.set(id, {
            text: '',
            bg: '',
            color: '',
            border: '',
            z: '5',
            sx: 0,
            sy: 0,
            visible: false,
          });
        }
      }
      return;
    }

    const now = performance.now();
    if (now - this.lastLabelTick < 33) return; // <= 30Hz zero-thrash projection
    this.lastLabelTick = now;
    this.camera.updateMatrixWorld();

    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    const activePlayer = this.room.players[this.room.currentTurnIndex];

    const tileCounts = new Map<number, string[]>();
    let maxTile = 1;
    if (this.room.phase !== 'lobby') {
      for (const p of this.room.players) {
        if (p.tile > maxTile) maxTile = p.tile;
        const arr = tileCounts.get(p.tile) ?? [];
        arr.push(p.id);
        tileCounts.set(p.tile, arr);
      }
    }
    const showLeaderCrown = this.room.phase !== 'lobby' && maxTile > 1;

    for (const p of this.room.players) {
      const actor = this.actors.get(p.id);
      if (!actor) continue;

      let label = this.labelNodes.get(p.id);
      if (!label) {
        label = document.createElement('div');
        label.className =
          'absolute pointer-events-none select-none px-2 py-0.5 rounded-md text-[11px] font-semibold whitespace-nowrap shadow-sm border';
        label.style.willChange = 'transform';
        this.labelOverlayHost.appendChild(label);
        this.labelNodes.set(p.id, label);
      }

      _vec3.set(actor.x, actor.y + 1.55, actor.z);
      _vec3.project(this.camera);

      const prev = this.labelCache.get(p.id);
      if (_vec3.z < -1 || _vec3.z > 1) {
        if (!prev || prev.visible) {
          label.style.display = 'none';
          this.labelCache.set(p.id, {
            text: '',
            bg: '',
            color: '',
            border: '',
            z: '5',
            sx: 0,
            sy: 0,
            visible: false,
          });
        }
        continue;
      }

      let sx = ((_vec3.x + 1) / 2) * width;
      let sy = ((-_vec3.y + 1) / 2) * height;
      if (this.room.phase !== 'lobby') {
        const cluster = tileCounts.get(p.tile);
        if (cluster && cluster.length > 1) {
          const idx = cluster.indexOf(p.id);
          const col = idx % 2;
          const row = Math.floor(idx / 2);
          sx += (col === 0 ? -1 : 1) * 34;
          sy -= row * 20;
        }
      }
      const isEmoting = actor.emoteUntil > Date.now();
      const emoteTag =
        isEmoting && actor.activeEmote
          ? actor.activeEmote === 'wave'
            ? '👋 '
            : actor.activeEmote === 'cheer'
            ? '🎉 '
            : actor.activeEmote === 'laugh'
            ? '😂 '
            : '💪 '
          : '';
      const isActive = this.room.phase !== 'lobby' && activePlayer?.id === p.id;
      const isLeader = showLeaderCrown && p.tile === maxTile;
      const isMe = p.id === this.localPlayerId;
      const bg = isEmoting ? '#FEF08A' : isActive ? '#0F172A' : 'rgba(255,255,255,0.92)';
      const color = isEmoting ? '#0F172A' : isActive ? '#FACC15' : '#0F172A';
      const border = isEmoting
        ? '#F59E0B'
        : isActive
        ? '#FACC15'
        : isLeader
        ? '#F59E0B'
        : 'rgba(15,23,42,0.15)';
      const z = isEmoting ? '25' : isActive ? '20' : isMe ? '15' : '5';
      const leaderTag = isLeader ? '👑 ' : '';
      const statusTag =
        p.statusEffect === 'paralyzed' ? ' ⚡' : p.statusEffect === 'frozen' ? ' ❄️' : '';
      const text =
        this.room.phase === 'lobby'
          ? `${emoteTag}${p.name}${p.isReady ? ' ✓' : ''}`
          : `${emoteTag}${leaderTag}${p.name} · ${p.tile}${statusTag}`;

      if (!prev || !prev.visible) label.style.display = 'block';
      if (!prev || prev.z !== z) label.style.zIndex = z;
      if (!prev || Math.abs(prev.sx - sx) > 0.35 || Math.abs(prev.sy - sy) > 0.35) {
        label.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
      }
      if (!prev || prev.bg !== bg) label.style.backgroundColor = bg;
      if (!prev || prev.color !== color) label.style.color = color;
      if (!prev || prev.border !== border) label.style.borderColor = border;
      if (!prev || prev.text !== text) label.textContent = text;

      this.labelCache.set(p.id, { text, bg, color, border, z, sx, sy, visible: true });
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 4);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 16);
      }
    };
    this.frameId = window.setTimeout(poll, 4);
  }

  private tick = () => {
    if (this.disposed || this.suspended) return;
    const nowMs = performance.now();
    const rawDt = Math.max(0.001, (nowMs - this.lastFrameMs) / 1000);
    this.lastFrameMs = nowMs;
    const dt = Math.min(rawDt, this.isSoftwareGl ? 0.18 : 0.045);
    this.elapsed += dt;

    if (this.appScreen !== 'paused') {
      // Animate scary slithering snakes, jaws, forked tongues, instanced wild halos & palms
      if (this.boardVisuals) {
        for (const s of this.boardVisuals.animatedSnakes) {
          const t = this.elapsed + s.phase;
          const shader = s.bodyMat.userData.shader;
          if (shader) {
            shader.uniforms.uTime.value = this.elapsed;
            shader.uniforms.uStrike.value = s.strikeProgress >= 0 ? 1 : 0;
            shader.uniforms.uSwallow.value = s.swallowT;
          }

          if (s.strikeProgress >= 0) {
            if (s.strikeProgress < 1) {
              const p = s.strikeProgress;
              const rear = p < 0.45 ? Math.sin((p / 0.45) * Math.PI * 0.5) : 1 - (p - 0.45) / 0.55;
              const snap = p > 0.7 ? Math.max(0, 1 - (p - 0.7) / 0.25) : 1;
              s.head.position.set(
                s.baseHeadPos.x,
                s.baseHeadPos.y + 0.34 * rear,
                s.baseHeadPos.z + 0.14 * (1 - rear)
              );
              _strikeEuler.set(-0.32 * rear + 0.18 * (1 - rear), Math.sin(this.elapsed * 24) * 0.12, 0);
              _tmpQuat.setFromEuler(_strikeEuler);
              s.head.quaternion.copy(s.baseHeadQuat).multiply(_tmpQuat);
              s.jaw.rotation.x = 1.15 * snap;
              s.tongue.position.z = 0.32;
              s.eyeMat.emissiveIntensity = 2.0;
            } else {
              const gulp = s.strikeProgress - 1;
              s.head.position.copy(s.baseHeadPos);
              s.head.position.y += Math.sin(gulp * Math.PI * 4) * 0.08;
              s.head.quaternion.copy(s.baseHeadQuat);
              s.jaw.rotation.x = 0.04;
              s.tongue.position.z = 0.14;
              s.eyeMat.emissiveIntensity = 1.45;
            }
          } else {
            // Predatory cobra idle weave, hiss flare & rapid tongue flick
            s.head.position.set(
              s.baseHeadPos.x + Math.sin(t * 1.9) * 0.05,
              s.baseHeadPos.y + Math.sin(t * 2.8) * 0.09,
              s.baseHeadPos.z + Math.cos(t * 1.6) * 0.04
            );
            _strikeEuler.set(
              Math.sin(t * 2.2) * 0.12,
              Math.sin(t * 1.5) * 0.25,
              Math.cos(t * 2.1) * 0.14
            );
            _tmpQuat.setFromEuler(_strikeEuler);
            s.head.quaternion.copy(s.baseHeadQuat).multiply(_tmpQuat);
            s.jaw.rotation.x = Math.max(0, Math.sin(t * 1.8)) * 0.28;
            const flick = Math.max(0, Math.sin(t * 9.5));
            s.tongue.position.z = 0.14 + flick * 0.18;
            s.tongue.rotation.y = Math.sin(t * 24) * 0.18;
            s.eyeMat.emissiveIntensity = 0.75 + Math.sin(t * 4.5) * 0.25;
          }
        }

        const haloInst = this.boardVisuals.wildHaloInst;
        if (haloInst) {
          const positions = this.boardVisuals.wildHaloPositions;
          for (let i = 0; i < positions.length; i++) {
            const hp = positions[i];
            _haloDummy.position.set(hp.x, 0.055, hp.z);
            _haloDummy.rotation.set(-Math.PI / 2, 0, this.elapsed * 0.9 + hp.tile);
            _haloDummy.updateMatrix();
            haloInst.setMatrixAt(i, _haloDummy.matrix);
          }
          haloInst.instanceMatrix.needsUpdate = true;
        }

        const themeCfg = MAP_THEME_PRESETS[this.currentMapTheme];
        for (let i = 0; i < this.boardVisuals.palms.length; i++) {
          this.boardVisuals.palms[i].rotation.z =
            Math.sin(this.elapsed * (1.1 + themeCfg.windStrength * 0.45) + i) *
            0.03 *
            themeCfg.windStrength;
        }

        // Drift sky clouds, animate ocean wave scroll & pulse shoreline surf ring
        const { cloudInst, cloudBases, foamRing, oceanTex } = this.boardVisuals;
        for (let i = 0; i < cloudBases.length; i++) {
          const cb = cloudBases[i];
          const drift = Math.sin(this.elapsed * 0.08 * cb.speed + i) * 4.5;
          _haloDummy.position.set(cb.x + drift, cb.y + Math.sin(this.elapsed * 0.4 + i) * 0.2, cb.z);
          _haloDummy.rotation.set(0, i * 0.4, 0);
          _haloDummy.scale.set(cb.sx, cb.sy, cb.sz);
          _haloDummy.updateMatrix();
          cloudInst.setMatrixAt(i, _haloDummy.matrix);
        }
        cloudInst.instanceMatrix.needsUpdate = true;
        const targetOceanSpeed = MAP_THEME_PRESETS[this.targetMapTheme].oceanSpeed;
        this.currentOceanSpeed = THREE.MathUtils.lerp(
          this.currentOceanSpeed,
          targetOceanSpeed,
          1 - Math.exp(-1.1 * dt)
        );
        this.waterOffsetX = (this.waterOffsetX + dt * 0.015 * this.currentOceanSpeed) % 1;
        this.waterOffsetY = (this.waterOffsetY + dt * 0.008 * this.currentOceanSpeed) % 1;
        this.foamPhase += dt * 1.6 * this.currentOceanSpeed;
        const foamScale = 1 + Math.sin(this.foamPhase) * 0.014;
        foamRing.scale.set(foamScale, foamScale, 1);
        oceanTex.offset.set(this.waterOffsetX, this.waterOffsetY);

        this.boardVisuals.updateThemeTransition(dt);
        this.weatherRig.update(dt, this.elapsed, () => {
          if (this.appScreen === 'playing') {
            soundEngine.playThunder();
          }
        });
        this.disasterRig.update(dt, this.elapsed);
        this.boardVisuals.root.position.set(
          this.disasterRig.boardShakeOffset.x,
          this.disasterRig.boardShakeOffset.y,
          this.disasterRig.boardShakeOffset.z
        );
        const totalFlash = Math.min(1.4, this.weatherRig.lightningFlash + this.disasterRig.skyFlash);
        const targetCfg = MAP_THEME_PRESETS[this.targetMapTheme];
        const weatherAlpha = 1 - Math.exp(-1.2 * dt);

        if (this.scene.background instanceof THREE.Color) {
          _targetBg.set(targetCfg.fogColor);
          this.scene.background.lerp(_targetBg, weatherAlpha);
        }

        this.hemiLight.color.lerp(_targetHemiSky.set(targetCfg.hemiSky), weatherAlpha);
        this.hemiLight.groundColor.lerp(_targetHemiGround.set(targetCfg.hemiGround), weatherAlpha);
        this.hemiLight.intensity = THREE.MathUtils.lerp(
          this.hemiLight.intensity,
          targetCfg.hemiIntensity,
          weatherAlpha
        );

        this.keyLight.color.lerp(_targetKeyColor.set(targetCfg.keyColor), weatherAlpha);
        this.currentKeyBaseIntensity = THREE.MathUtils.lerp(
          this.currentKeyBaseIntensity,
          targetCfg.keyIntensity,
          weatherAlpha
        );
        this.keyLight.intensity = this.currentKeyBaseIntensity + totalFlash * 3.8;

        this.rimLight.color.lerp(_targetRimColor.set(targetCfg.rimColor), weatherAlpha);
        this.currentRimBaseIntensity = THREE.MathUtils.lerp(
          this.currentRimBaseIntensity,
          targetCfg.rimIntensity,
          weatherAlpha
        );
        this.rimLight.intensity = this.currentRimBaseIntensity + totalFlash * 2.2;

        if (this.scene.fog instanceof THREE.Fog) {
          const fogExtra = Math.max(0, this.camera.position.length() - 26);
          _targetFog.set(targetCfg.fogColor);
          this.scene.fog.color.lerp(_targetFog, weatherAlpha);
          if (totalFlash > 0.001) {
            this.scene.fog.color.lerp(_flashColor, Math.min(1, totalFlash) * 0.55);
          }
          this.scene.fog.near = THREE.MathUtils.lerp(
            this.scene.fog.near,
            targetCfg.fogNear + fogExtra,
            weatherAlpha
          );
          this.scene.fog.far = THREE.MathUtils.lerp(
            this.scene.fog.far,
            targetCfg.fogFar + fogExtra,
            weatherAlpha
          );
        }
      }

      this.dice.update(
        dt,
        (intensity, x, z) => {
          soundEngine.playDiceBounce(intensity);
          this.particles.burst(x, 0.1, z, 6, [0xfef3c7, 0xfde047], 2.5, 12);
        },
        (val, x, z) => {
          this.particles.burst(x, 0.15, z, 12, [0xfbbf24, 0x38bdf8, 0xffffff], 3.5, 10);
          if (this.pendingDiceMove) {
            const { move } = this.pendingDiceMove;
            this.pendingDiceMove = null;
            this.enqueueMoveAnimation(move);
          }
          this.callbacks.onDiceSettled?.(val);
        }
      );

      this.wildCards.update(dt, this.elapsed, this.camera.position);
      this.treasureChest.update(dt);
      this.particles.update(dt);
      this.updateLobbyMovement(dt);
      this.updateActors(dt);
      this.updateCamera(dt);
      this.updateLabels();
    }

    this.renderer.render(this.scene, this.camera);
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    this.renderer.domElement.removeEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown, {
      capture: true,
    });
    window.removeEventListener('pointerup', this.handlePointerEnd);
    window.removeEventListener('pointercancel', this.handlePointerEnd);
    this.renderer.domElement.removeEventListener('touchend', this.handleTouchReset);
    this.renderer.domElement.removeEventListener('touchcancel', this.handleTouchReset);

    this.controls.dispose();
    this.boardVisuals?.dispose();
    this.dice.dispose();
    this.particles.dispose();
    this.wildCards.dispose();
    this.treasureChest.dispose();
    this.weatherRig.dispose();
    this.disasterRig.dispose();
    this.shadowTex.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
    for (const node of this.labelNodes.values()) node.remove();
    this.labelNodes.clear();
    this.labelCache.clear();
  }
}
