import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BoyAnimationController } from './animationController';
import { BoyRig, buildBoyModel } from './boyModel';
import { buildCourtyardEnvironment, CourtyardEnvironment } from './environment';
import { buildGirlModel, GirlRig } from './girlModel';
import {
  BoyMaterialLibrary,
  createBoyMaterials,
  createGirlMaterials,
  GirlMaterialLibrary,
} from './materials';
import { createProceduralTextures, ProceduralTextureSet } from './textures';
import { ParkGameController } from './ParkGameController';
import {
  AppMode,
  BoyAction,
  CameraPreset,
  GameHudState,
  GameSoundEvent,
  GirlHeadwearStyle,
  GirlOutfitTheme,
  HeadwearStyle,
  OutfitTheme,
  TimeOfDay,
} from './types';

interface AtmosphereSpec {
  skyHex: number;
  fogDensity: number;
  keyColor: number;
  keyIntensity: number;
  keyPos: [number, number, number];
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  rimColor: number;
  rimIntensity: number;
  lanternIntensity: number;
  lanternEmissive: number;
  exposure: number;
}

const ATMOSPHERES: Record<TimeOfDay, AtmosphereSpec> = {
  morning: {
    skyHex: 0xdbeafe,
    fogDensity: 0.022,
    keyColor: 0xfff1d6,
    keyIntensity: 2.35,
    keyPos: [4.5, 7.2, 4.8],
    hemiSky: 0x9ecbff,
    hemiGround: 0x6b7f52,
    hemiIntensity: 0.85,
    rimColor: 0xd0e8ff,
    rimIntensity: 0.65,
    lanternIntensity: 0,
    lanternEmissive: 0.1,
    exposure: 1.08,
  },
  golden: {
    skyHex: 0xf6cfa4,
    fogDensity: 0.026,
    keyColor: 0xffb86b,
    keyIntensity: 2.65,
    keyPos: [-6.5, 4.1, 4.2],
    hemiSky: 0xffd7b0,
    hemiGround: 0x5c4f41,
    hemiIntensity: 0.72,
    rimColor: 0x8bb6ff,
    rimIntensity: 0.8,
    lanternIntensity: 1.4,
    lanternEmissive: 0.65,
    exposure: 1.05,
  },
  twilight: {
    skyHex: 0x1b263b,
    fogDensity: 0.03,
    keyColor: 0x99b8ff,
    keyIntensity: 1.25,
    keyPos: [-4.0, 6.8, -3.5],
    hemiSky: 0x415a80,
    hemiGround: 0x1f2833,
    hemiIntensity: 0.65,
    rimColor: 0xffb35c,
    rimIntensity: 0.95,
    lanternIntensity: 8.5,
    lanternEmissive: 2.4,
    exposure: 1.15,
  },
};

const CAMERA_PRESETS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  full: { pos: [0.16, 0.98, 2.75], target: [0, 0.6, 0.02] },
  portrait: { pos: [0.04, 1.0, 1.42], target: [0, 0.92, 0.04] },
  side: { pos: [2.25, 0.92, 0.32], target: [0, 0.6, 0.02] },
  low: { pos: [-0.88, 0.46, 2.15], target: [0, 0.64, 0.02] },
};

// Pre-allocated scratch helpers (zero per-frame allocations)
const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();
const _rayMouse = new THREE.Vector2();
const _bgColor = new THREE.Color();

export interface SceneCallbacks {
  onInteractFeedback?: (message: string) => void;
  onContextLost?: (lost: boolean) => void;
  onGameHud?: (hud: GameHudState) => void;
  onGameSfx?: (event: GameSoundEvent, combo?: number) => void;
  onGameFinish?: (outcome: 'victory' | 'gameover', hud: GameHudState) => void;
}

export class BoySceneManager {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private isSoftwareGl: boolean;

  private textures: ProceduralTextureSet;
  private boyMaterials: BoyMaterialLibrary;
  private girlMaterials: GirlMaterialLibrary;
  private boyRig: BoyRig;
  private girlRig: GirlRig;
  private courtyard: CourtyardEnvironment;
  private animator: BoyAnimationController;
  private gameController: ParkGameController;
  private appMode: AppMode = 'title';

  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private envMap: THREE.Texture;

  private raycaster = new THREE.Raycaster();
  private frameId = 0;
  private disposed = false;
  private clock = new THREE.Clock();

  private cameraTransitionActive = false;
  private activeCameraPreset: CameraPreset = 'full';
  private callbacks: SceneCallbacks;

  private pointerDownPos = { x: 0, y: 0 };

  constructor(container: HTMLElement, callbacks: SceneCallbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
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
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    // Scene & horizon-matched fog
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(ATMOSPHERES.morning.skyHex);
    this.scene.fog = new THREE.FogExp2(
      ATMOSPHERES.morning.skyHex,
      ATMOSPHERES.morning.fogDensity,
    );

    // Mandatory studio environment reflection (RoomEnvironment)
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envMap = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envMap;
    pmremGenerator.dispose();

    // Camera & OrbitControls
    this.camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 140);
    this.camera.position.set(...CAMERA_PRESETS.full.pos);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(...CAMERA_PRESETS.full.target);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 1.1;
    this.controls.maxDistance = 8.5;
    this.controls.maxPolarAngle = Math.PI * 0.485;
    this.controls.minPolarAngle = 0.22;
    this.controls.autoRotateSpeed = 0.9;
    this.controls.update();

    this.controls.addEventListener('start', this.onControlsStart);

    // 3-Point Warm/Cool Lighting Rig
    this.hemiLight = new THREE.HemisphereLight(
      ATMOSPHERES.morning.hemiSky,
      ATMOSPHERES.morning.hemiGround,
      ATMOSPHERES.morning.hemiIntensity,
    );
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(
      ATMOSPHERES.morning.keyColor,
      ATMOSPHERES.morning.keyIntensity,
    );
    this.keyLight.position.set(...ATMOSPHERES.morning.keyPos);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.width = 2048;
    this.keyLight.shadow.mapSize.height = 2048;
    this.keyLight.shadow.camera.near = 0.5;
    this.keyLight.shadow.camera.far = 24;
    const d = 4.6;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(
      ATMOSPHERES.morning.rimColor,
      ATMOSPHERES.morning.rimIntensity,
    );
    this.rimLight.position.set(-4.2, 3.6, -4.5);
    this.scene.add(this.rimLight);

    // Procedural Textures, Materials, Leo & Maya Rigs & Courtyard Environment
    const maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAnisotropy);

    this.boyMaterials = createBoyMaterials(this.textures, 'varsity');
    this.boyRig = buildBoyModel(this.boyMaterials);
    this.boyRig.root.position.set(-0.25, 0, 0.04);
    this.boyRig.root.rotation.y = 0.22;
    this.scene.add(this.boyRig.root);

    this.girlMaterials = createGirlMaterials(this.textures, 'coral');
    this.girlRig = buildGirlModel(this.girlMaterials);
    this.girlRig.root.position.set(0.25, 0, 0.03);
    this.girlRig.root.rotation.y = -0.24;
    this.scene.add(this.girlRig.root);

    this.courtyard = buildCourtyardEnvironment(this.textures, this.isSoftwareGl);
    this.scene.add(this.courtyard.group);

    this.animator = new BoyAnimationController();

    this.gameController = new ParkGameController({
      onHudChange: (hud) => this.callbacks.onGameHud?.(hud),
      onSfx: (ev, combo) => this.callbacks.onGameSfx?.(ev, combo),
      onFinish: (outcome, hud) => this.callbacks.onGameFinish?.(outcome, hud),
    });
    this.scene.add(this.gameController.group);

    this.raycaster.layers.set(1);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    this.renderer.domElement.addEventListener('pointermove', this.onPointerMove);
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.addEventListener('pointerup', this.onPointerUp);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestored);

    this.controls.autoRotate = !this.isSoftwareGl;
    this.clock.start();
    this.tick();
  }

  public setAction(action: BoyAction) {
    this.animator.setAction(action);
  }

  public setOutfit(outfit: OutfitTheme) {
    this.boyMaterials.applyOutfit(outfit);
  }

  public setHeadwear(headwear: HeadwearStyle) {
    this.boyRig.setHeadwear(headwear);
  }

  public setGirlOutfit(outfit: GirlOutfitTheme) {
    this.girlMaterials.applyOutfit(outfit);
  }

  public setGirlHeadwear(headwear: GirlHeadwearStyle) {
    this.girlRig.setHeadwear(headwear);
  }

  public setTimeOfDay(tod: TimeOfDay) {
    const spec = ATMOSPHERES[tod];
    _bgColor.setHex(spec.skyHex);
    (this.scene.background as THREE.Color).copy(_bgColor);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.copy(_bgColor);
      this.scene.fog.density = spec.fogDensity;
    }
    this.keyLight.color.setHex(spec.keyColor);
    this.keyLight.intensity = spec.keyIntensity;
    this.keyLight.position.set(...spec.keyPos);

    this.hemiLight.color.setHex(spec.hemiSky);
    this.hemiLight.groundColor.setHex(spec.hemiGround);
    this.hemiLight.intensity = spec.hemiIntensity;

    this.rimLight.color.setHex(spec.rimColor);
    this.rimLight.intensity = spec.rimIntensity;

    this.courtyard.lanternLight.intensity = spec.lanternIntensity;
    this.courtyard.lanternBulbMat.emissiveIntensity = spec.lanternEmissive;
    this.renderer.toneMappingExposure = spec.exposure;
  }

  public setCameraPreset(preset: CameraPreset) {
    this.activeCameraPreset = preset;
    this.cameraTransitionActive = true;
  }

  public setAutoRotate(enabled: boolean) {
    this.controls.autoRotate = !this.isSoftwareGl && enabled;
  }

  public setAppMode(nextMode: AppMode, customAutoRotate = false) {
    const prevMode = this.appMode;
    this.appMode = nextMode;

    if (nextMode === 'playing') {
      this.controls.enabled = false;
      this.controls.autoRotate = false;
      this.cameraTransitionActive = false;
      if (prevMode !== 'paused') {
        this.gameController.startNewGame(this.boyRig, this.girlRig);
      } else {
        this.gameController.setPaused(false);
      }
    } else if (nextMode === 'paused') {
      this.gameController.setPaused(true);
    } else if (nextMode === 'victory' || nextMode === 'gameover') {
      this.gameController.setPaused(true);
      this.controls.enabled = false;
    } else {
      // title or showcase
      this.gameController.stopGame(this.boyRig, this.girlRig, this.courtyard);
      this.controls.enabled = true;
      this.controls.autoRotate =
        !this.isSoftwareGl && (nextMode === 'title' || customAutoRotate);
      this.setCameraPreset(this.activeCameraPreset);
    }
  }

  public triggerGameJump() {
    this.gameController.triggerJump();
  }

  public releaseGameJump() {
    this.gameController.releaseJump();
  }

  public triggerGameDash() {
    this.gameController.triggerDash();
  }

  public setVirtualMove(dx: number, dz: number) {
    this.gameController.setVirtualMove(dx, dz);
  }

  public captureSnapshotDataUrl(): string {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/png');
  }

  private onKeyDown = (e: KeyboardEvent) => {
    if (this.appMode === 'playing') {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA') {
          e.preventDefault();
        }
      }
      this.gameController.handleKeyDown(e.code);
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.gameController.handleKeyUp(e.code);
  };

  private onControlsStart = () => {
    this.cameraTransitionActive = false;
  };

  private onResize = () => {
    if (this.disposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
  };

  private onPointerMove = (e: PointerEvent) => {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.animator.setPointerGaze(nx, ny);
  };

  private onPointerDown = (e: PointerEvent) => {
    this.pointerDownPos.x = e.clientX;
    this.pointerDownPos.y = e.clientY;
  };

  private onPointerUp = (e: PointerEvent) => {
    const dist = Math.hypot(
      e.clientX - this.pointerDownPos.x,
      e.clientY - this.pointerDownPos.y,
    );
    if (dist > 6) return;

    const rect = this.renderer.domElement.getBoundingClientRect();
    _rayMouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _rayMouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(_rayMouse, this.camera);
    const hits = this.raycaster.intersectObjects(
      [
        this.boyRig.root,
        this.girlRig.root,
        this.courtyard.skateboard.group,
        this.courtyard.soccerBall.group,
      ],
      true,
    );

    if (hits.length > 0) {
      const part = hits[0].object.userData.interactPart as string | undefined;
      if (part === 'ball') {
        this.animator.triggerBallKick();
        this.callbacks.onInteractFeedback?.('Soccer ball bounced');
      } else if (part === 'skateboard') {
        this.animator.triggerSkateSpin();
        this.callbacks.onInteractFeedback?.('Kickflip trick');
      } else if (part === 'girl') {
        this.animator.triggerGirlTap();
        this.callbacks.onInteractFeedback?.('Hi from Maya');
      } else if (part) {
        this.animator.triggerBoyTap();
        this.callbacks.onInteractFeedback?.('Hey from Leo');
      }
    }
  };

  private onContextLost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.callbacks.onContextLost?.(true);
  };

  private onContextRestored = () => {
    this.callbacks.onContextLost?.(false);
    this.clock.start();
    this.tick();
  };

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;

    const delta = Math.min(this.clock.getDelta(), 0.08);

    const gameActive =
      this.appMode === 'playing' ||
      this.appMode === 'paused' ||
      this.appMode === 'victory' ||
      this.appMode === 'gameover';

    if (gameActive) {
      this.gameController.update(delta, this.boyRig, this.girlRig, this.courtyard);
      const pPos = this.gameController.getPlayerPosition();
      const shake = this.gameController.getCameraShakeOffset();
      _camTargetLook.set(pPos.x * 0.48, 0.56 + pPos.y * 0.42, pPos.z * 0.48);
      _camTargetPos.set(
        pPos.x * 0.55 + shake.x,
        2.55 + pPos.y * 0.52 + shake.y,
        3.95 + pPos.z * 0.35,
      );
      const alpha = 1 - Math.exp(-7.5 * delta);
      this.camera.position.lerp(_camTargetPos, alpha);
      this.controls.target.lerp(_camTargetLook, alpha);
      this.camera.lookAt(this.controls.target);
    } else {
      if (this.cameraTransitionActive) {
        const preset = CAMERA_PRESETS[this.activeCameraPreset];
        _camTargetPos.set(...preset.pos);
        _camTargetLook.set(...preset.target);

        const alpha = 1 - Math.exp(-6.5 * delta);
        this.camera.position.lerp(_camTargetPos, alpha);
        this.controls.target.lerp(_camTargetLook, alpha);

        if (
          this.camera.position.distanceToSquared(_camTargetPos) < 0.0004 &&
          this.controls.target.distanceToSquared(_camTargetLook) < 0.0004
        ) {
          this.camera.position.copy(_camTargetPos);
          this.controls.target.copy(_camTargetLook);
          this.cameraTransitionActive = false;
        }
      }

      this.controls.update();
      this.animator.update(delta, this.boyRig, this.girlRig, this.courtyard);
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

    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    this.controls.removeEventListener('start', this.onControlsStart);
    this.renderer.domElement.removeEventListener('pointermove', this.onPointerMove);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this.onPointerUp);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestored);

    this.controls.dispose();
    this.gameController.dispose();
    this.boyRig.dispose();
    this.girlRig.dispose();
    this.courtyard.dispose();
    this.boyMaterials.dispose();
    this.girlMaterials.dispose();
    this.textures.dispose();
    this.envMap.dispose();
    this.renderer.dispose();

    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
