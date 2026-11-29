import * as THREE from 'three';
import { BoyRig } from './boyModel';
import { CourtyardEnvironment, groundHeightAt } from './environment';
import { GirlRig } from './girlModel';
import { GameHudState, GameSoundEvent } from './types';

interface CollectibleSlot {
  group: THREE.Group;
  kind: 'star' | 'flower' | 'bonus';
  active: boolean;
  x: number;
  baseY: number;
  z: number;
  phase: number;
  popTimer: number;
}

interface HazardSlot {
  group: THREE.Group;
  telegraphRing: THREE.Mesh;
  bodyGroup: THREE.Group;
  active: boolean;
  phase: 'telegraph' | 'rolling';
  timer: number;
  x: number;
  z: number;
  vx: number;
  vz: number;
  radius: number;
}

interface ParticleSlot {
  mesh: THREE.Mesh;
  active: boolean;
  life: number;
  maxLife: number;
  vx: number;
  vy: number;
  vz: number;
}

const ARENA_RADIUS = 3.1;
const TARGET_STARS = 20;
const MAX_HEARTS = 3;
const BEST_SCORE_STORAGE_KEY = 'leo_maya_park_dash_best';

function buildStarCollectibleGroup(
  starMat: THREE.Material,
  ringMat: THREE.Material,
  gemMat: THREE.Material,
  geometries: THREE.BufferGeometry[],
): THREE.Group {
  const g = new THREE.Group();

  const shape = new THREE.Shape();
  const points = 5;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? 0.16 : 0.072;
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) shape.moveTo(px, py);
    else shape.lineTo(px, py);
  }
  shape.closePath();

  const starGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  starGeo.center();
  geometries.push(starGeo);

  const starMesh = new THREE.Mesh(starGeo, starMat);
  starMesh.position.y = 0.38;
  starMesh.castShadow = true;
  g.add(starMesh);

  const ringGeo = new THREE.TorusGeometry(0.22, 0.014, 8, 28);
  geometries.push(ringGeo);
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.position.y = 0.38;
  g.add(ringMesh);

  const gemGeo = new THREE.OctahedronGeometry(0.055, 0);
  geometries.push(gemGeo);
  const gemMesh = new THREE.Mesh(gemGeo, gemMat);
  gemMesh.position.y = 0.38;
  g.add(gemMesh);

  return g;
}

function buildFlowerCollectibleGroup(
  petalMat: THREE.Material,
  coreMat: THREE.Material,
  stemMat: THREE.Material,
  geometries: THREE.BufferGeometry[],
): THREE.Group {
  const g = new THREE.Group();

  const stemGeo = new THREE.CylinderGeometry(0.016, 0.022, 0.24, 8);
  stemGeo.translate(0, 0.12, 0);
  geometries.push(stemGeo);
  const stem = new THREE.Mesh(stemGeo, stemMat);
  g.add(stem);

  const petalGeo = new THREE.SphereGeometry(0.065, 10, 8);
  petalGeo.scale(1.1, 0.45, 0.72);
  geometries.push(petalGeo);

  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const petal = new THREE.Mesh(petalGeo, petalMat);
    petal.position.set(Math.cos(a) * 0.085, 0.27, Math.sin(a) * 0.085);
    petal.rotation.y = -a;
    g.add(petal);
  }

  const coreGeo = new THREE.SphereGeometry(0.055, 12, 10);
  geometries.push(coreGeo);
  const core = new THREE.Mesh(coreGeo, coreMat);
  core.position.y = 0.28;
  g.add(core);

  return g;
}

function buildHazardGroup(
  woodMat: THREE.Material,
  bandMat: THREE.Material,
  ringMat: THREE.Material,
  geometries: THREE.BufferGeometry[],
): { group: THREE.Group; telegraphRing: THREE.Mesh; bodyGroup: THREE.Group } {
  const group = new THREE.Group();

  const ringGeo = new THREE.RingGeometry(0.18, 0.28, 28);
  ringGeo.rotateX(-Math.PI / 2);
  geometries.push(ringGeo);
  const telegraphRing = new THREE.Mesh(ringGeo, ringMat);
  telegraphRing.position.y = 0.015;
  group.add(telegraphRing);

  const bodyGroup = new THREE.Group();
  bodyGroup.position.y = 0.18;
  group.add(bodyGroup);

  const cylGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.44, 16);
  cylGeo.rotateZ(Math.PI / 2);
  const capGeo = new THREE.CylinderGeometry(0.175, 0.175, 0.07, 16);
  capGeo.rotateZ(Math.PI / 2);
  const spikeGeo = new THREE.ConeGeometry(0.045, 0.09, 6);
  geometries.push(cylGeo, capGeo, spikeGeo);

  const logMesh = new THREE.Mesh(cylGeo, woodMat);
  logMesh.castShadow = true;
  bodyGroup.add(logMesh);

  for (const sx of [-0.15, 0.15]) {
    const band = new THREE.Mesh(capGeo, bandMat);
    band.position.x = sx;
    bodyGroup.add(band);
  }

  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2;
    const knob = new THREE.Mesh(spikeGeo, bandMat);
    knob.position.set(0, Math.cos(angle) * 0.18, Math.sin(angle) * 0.18);
    knob.rotation.x = angle;
    bodyGroup.add(knob);
  }

  return { group, telegraphRing, bodyGroup };
}

export interface ParkGameHooks {
  onHudChange?: (hud: GameHudState) => void;
  onSfx?: (event: GameSoundEvent, combo?: number) => void;
  onFinish?: (outcome: 'victory' | 'gameover', hud: GameHudState) => void;
}

export class ParkGameController {
  public readonly group = new THREE.Group();

  private geometries: THREE.BufferGeometry[] = [];
  private materials: THREE.Material[] = [];

  private collectibles: CollectibleSlot[] = [];
  private hazards: HazardSlot[] = [];
  private particles: ParticleSlot[] = [];

  private hooks: ParkGameHooks;
  private isPlaying = false;
  private isPaused = false;

  // Player state (Leo controlled, Maya cheering sidekick)
  private playerX = 0;
  private playerZ = 0.35;
  private playerY = 0;
  private playerVy = 0;
  private playerVx = 0;
  private playerVz = 0;
  private playerRotY = 0;
  private grounded = true;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private jumpHeld = false;
  private airJumpsRemaining = 1;
  private airGlideTimer = 0;
  private airFlutterPhase = 0;
  private dashTimer = 0;
  private dashCooldown = 0;
  private invulnTimer = 0;
  private hitstopTimer = 0;
  private shakeIntensity = 0;
  private squashScaleY = 1;

  // Maya sidekick offset orbit
  private mayaAngle = 0;

  // Gameplay counters
  private score = 0;
  private bestScore = 0;
  private hearts = MAX_HEARTS;
  private starsCollected = 0;
  private combo = 1;
  private comboTimer = 0;
  private wave = 1;
  private hazardSpawnTimer = 1.4;
  private hudEmitAccum = 0;
  private stridePhase = 0;

  // Input state
  private heldKeys = new Set<string>();
  private virtualMove = { x: 0, z: 0 };

  constructor(hooks: ParkGameHooks = {}) {
    this.hooks = hooks;
    this.group.visible = false;

    try {
      const saved = window.localStorage.getItem(BEST_SCORE_STORAGE_KEY);
      if (saved) this.bestScore = Number(saved) || 0;
    } catch {
      this.bestScore = 0;
    }

    const starMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xd97706,
      emissiveIntensity: 0.45,
      roughness: 0.24,
      metalness: 0.72,
    });
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.35,
      roughness: 0.3,
      metalness: 0.6,
    });
    const gemMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.5,
      roughness: 0.15,
      metalness: 0.25,
    });
    const petalMat = new THREE.MeshStandardMaterial({
      color: 0xf472b6,
      emissive: 0xdb2777,
      emissiveIntensity: 0.22,
      roughness: 0.45,
    });
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      roughness: 0.35,
    });
    const stemMat = new THREE.MeshStandardMaterial({
      color: 0x4ade80,
      roughness: 0.72,
    });
    const hazardWoodMat = new THREE.MeshStandardMaterial({
      color: 0x7c4a2d,
      roughness: 0.82,
    });
    const hazardBandMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xb91c1c,
      emissiveIntensity: 0.35,
      roughness: 0.38,
      metalness: 0.25,
    });
    const telegraphMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.68,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const particleMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
    });

    this.materials.push(
      starMat,
      ringMat,
      gemMat,
      petalMat,
      coreMat,
      stemMat,
      hazardWoodMat,
      hazardBandMat,
      telegraphMat,
      particleMat,
    );

    // Pre-allocate 7 collectibles
    for (let i = 0; i < 7; i++) {
      const kind: CollectibleSlot['kind'] = i < 4 ? 'star' : i < 6 ? 'flower' : 'bonus';
      const g =
        kind === 'flower'
          ? buildFlowerCollectibleGroup(petalMat, coreMat, stemMat, this.geometries)
          : buildStarCollectibleGroup(
              kind === 'bonus' ? gemMat : starMat,
              ringMat,
              starMat,
              this.geometries,
            );
      g.visible = false;
      this.group.add(g);
      this.collectibles.push({
        group: g,
        kind,
        active: false,
        x: 0,
        baseY: 0,
        z: 0,
        phase: i * 0.9,
        popTimer: 0,
      });
    }

    // Pre-allocate 6 hazard slots
    for (let i = 0; i < 6; i++) {
      const built = buildHazardGroup(
        hazardWoodMat,
        hazardBandMat,
        telegraphMat,
        this.geometries,
      );
      built.group.visible = false;
      this.group.add(built.group);
      this.hazards.push({
        group: built.group,
        telegraphRing: built.telegraphRing,
        bodyGroup: built.bodyGroup,
        active: false,
        phase: 'telegraph',
        timer: 0,
        x: 0,
        z: 0,
        vx: 0,
        vz: 0,
        radius: 0.26,
      });
    }

    // Pre-allocate 48 sparkle particles (zero GC allocations during gameplay)
    const pGeo = new THREE.OctahedronGeometry(0.045, 0);
    this.geometries.push(pGeo);
    for (let i = 0; i < 48; i++) {
      const mesh = new THREE.Mesh(pGeo, particleMat);
      mesh.visible = false;
      this.group.add(mesh);
      this.particles.push({
        mesh,
        active: false,
        life: 0,
        maxLife: 0.45,
        vx: 0,
        vy: 0,
        vz: 0,
      });
    }
  }

  public startNewGame(boyRig: BoyRig, girlRig: GirlRig) {
    this.isPlaying = true;
    this.isPaused = false;
    this.group.visible = true;

    this.playerX = 0;
    this.playerZ = 0.4;
    this.playerY = 0;
    this.playerVy = 0;
    this.playerVx = 0;
    this.playerVz = 0;
    this.playerRotY = 0;
    this.grounded = true;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.jumpHeld = false;
    this.airJumpsRemaining = 1;
    this.airGlideTimer = 0;
    this.airFlutterPhase = 0;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.invulnTimer = 0;
    this.hitstopTimer = 0;
    this.shakeIntensity = 0;
    this.squashScaleY = 1;

    this.score = 0;
    this.hearts = MAX_HEARTS;
    this.starsCollected = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.wave = 1;
    this.hazardSpawnTimer = 1.6;
    this.mayaAngle = 0;

    boyRig.root.position.set(this.playerX, 0, this.playerZ);
    boyRig.root.rotation.set(0, 0, 0);
    girlRig.root.position.set(-2.35, 0, -1.35);
    girlRig.root.rotation.set(0, 0.72, 0);

    for (const c of this.collectibles) {
      c.active = false;
      c.group.visible = false;
    }
    for (const h of this.hazards) {
      h.active = false;
      h.group.visible = false;
    }
    for (const p of this.particles) {
      p.active = false;
      p.mesh.visible = false;
    }

    // Spawn initial batch of 5 collectibles
    for (let i = 0; i < 5; i++) {
      this.spawnCollectible(this.collectibles[i], i * 1.25);
    }

    this.emitHud();
  }

  public setPaused(paused: boolean) {
    this.isPaused = paused;
  }

  public stopGame(boyRig: BoyRig, girlRig: GirlRig, env: CourtyardEnvironment) {
    this.isPlaying = false;
    this.isPaused = false;
    this.group.visible = false;
    this.heldKeys.clear();
    this.jumpHeld = false;
    this.virtualMove.x = 0;
    this.virtualMove.z = 0;

    // Restore Leo & Maya hand-holding showcase coordinates cleanly
    boyRig.root.visible = true;
    boyRig.root.scale.set(1, 1, 1);
    boyRig.root.position.set(-0.25, 0, 0.04);
    boyRig.root.rotation.set(0, 0.22, 0);

    girlRig.root.visible = true;
    girlRig.root.scale.set(1, 1, 1);
    girlRig.root.position.set(0.25, 0, 0.03);
    girlRig.root.rotation.set(0, -0.24, 0);

    env.boyContactShadow.position.set(-0.25, 0.004, 0.04);
    env.girlContactShadow.position.set(0.25, 0.004, 0.03);
  }

  public handleKeyDown(code: string) {
    if (!this.isPlaying || this.isPaused) return;
    if (!this.heldKeys.has(code)) {
      if (code === 'Space') {
        this.jumpBufferTimer = 0.16;
        this.jumpHeld = true;
      }
      if (code === 'ShiftLeft' || code === 'ShiftRight') {
        this.triggerDash();
      }
    }
    this.heldKeys.add(code);
  }

  public handleKeyUp(code: string) {
    this.heldKeys.delete(code);
    if (code === 'Space') {
      this.jumpHeld = false;
    }
  }

  public triggerJump() {
    if (!this.isPlaying || this.isPaused) return;
    this.jumpBufferTimer = 0.16;
    this.jumpHeld = true;
  }

  public releaseJump() {
    this.jumpHeld = false;
  }

  public triggerDash() {
    if (!this.isPlaying || this.isPaused) return;
    if (this.dashCooldown <= 0) {
      this.dashTimer = 0.24;
      this.dashCooldown = 1.6;
      this.hooks.onSfx?.('dash');
      this.spawnBurst(this.playerX, this.playerY + 0.35, this.playerZ, 8);
    }
  }

  public setVirtualMove(dx: number, dz: number) {
    this.virtualMove.x = THREE.MathUtils.clamp(dx, -1, 1);
    this.virtualMove.z = THREE.MathUtils.clamp(dz, -1, 1);
  }

  public getCameraShakeOffset(): { x: number; y: number } {
    if (this.shakeIntensity <= 0.001) return { x: 0, y: 0 };
    return {
      x: (Math.random() - 0.5) * this.shakeIntensity * 0.22,
      y: (Math.random() - 0.5) * this.shakeIntensity * 0.18,
    };
  }

  public getPlayerPosition(): { x: number; y: number; z: number } {
    return { x: this.playerX, y: this.playerY, z: this.playerZ };
  }

  public getSnapshot(): GameHudState {
    return {
      score: this.score,
      bestScore: this.bestScore,
      hearts: this.hearts,
      maxHearts: MAX_HEARTS,
      starsCollected: this.starsCollected,
      targetStars: TARGET_STARS,
      combo: this.combo,
      wave: this.wave,
      dashReadyRatio: THREE.MathUtils.clamp(1 - this.dashCooldown / 1.6, 0, 1),
    };
  }

  private emitHud() {
    this.hooks.onHudChange?.(this.getSnapshot());
  }

  private spawnCollectible(slot: CollectibleSlot, angleSeed?: number) {
    const angle = angleSeed ?? Math.random() * Math.PI * 2;
    const dist = 0.9 + Math.random() * (ARENA_RADIUS - 1.15);
    let nx = Math.cos(angle) * dist;
    let nz = Math.sin(angle) * dist;

    // Avoid spawning right on top of the player
    if (Math.hypot(nx - this.playerX, nz - this.playerZ) < 0.9) {
      nx = -nx;
      nz = -nz;
    }

    slot.active = true;
    slot.x = nx;
    slot.baseY = slot.kind === 'bonus' ? 0.65 : 0;
    slot.z = nz;
    slot.popTimer = 0.32;
    slot.group.position.set(nx, groundHeightAt(nx, nz) + slot.baseY, nz);
    slot.group.scale.setScalar(0.1);
    slot.group.visible = true;
  }

  private spawnHazard() {
    const slot = this.hazards.find((h) => !h.active);
    if (!slot) return;

    const edgeAngle = Math.random() * Math.PI * 2;
    const sx = Math.cos(edgeAngle) * (ARENA_RADIUS + 0.15);
    const sz = Math.sin(edgeAngle) * (ARENA_RADIUS + 0.15);

    // Aim roughly toward the player with slight lead variation
    const aimX = this.playerX + (Math.random() - 0.5) * 0.65;
    const aimZ = this.playerZ + (Math.random() - 0.5) * 0.65;
    const dirX = aimX - sx;
    const dirZ = aimZ - sz;
    const len = Math.max(0.01, Math.hypot(dirX, dirZ));

    const speed = 1.9 + (this.wave - 1) * 0.45;
    slot.active = true;
    slot.phase = 'telegraph';
    slot.timer = Math.max(0.55, 0.92 - (this.wave - 1) * 0.08);
    slot.x = sx;
    slot.z = sz;
    slot.vx = (dirX / len) * speed;
    slot.vz = (dirZ / len) * speed;

    slot.group.position.set(sx, 0, sz);
    slot.group.rotation.y = Math.atan2(slot.vx, slot.vz);
    slot.telegraphRing.visible = true;
    slot.bodyGroup.scale.setScalar(0.5);
    slot.group.visible = true;
  }

  private spawnBurst(x: number, y: number, z: number, count: number) {
    let spawned = 0;
    for (const p of this.particles) {
      if (p.active) continue;
      p.active = true;
      p.life = 0;
      p.maxLife = 0.38 + Math.random() * 0.2;
      const a = Math.random() * Math.PI * 2;
      const spd = 1.4 + Math.random() * 2.1;
      p.vx = Math.cos(a) * spd;
      p.vy = 1.6 + Math.random() * 2.2;
      p.vz = Math.sin(a) * spd;
      p.mesh.position.set(x, y, z);
      p.mesh.scale.setScalar(1);
      p.mesh.visible = true;
      spawned++;
      if (spawned >= count) break;
    }
  }

  public update(
    dt: number,
    boyRig: BoyRig,
    girlRig: GirlRig,
    env: CourtyardEnvironment,
  ): boolean {
    if (!this.isPlaying) return false;
    if (this.isPaused) return true;

    const safeDt = Math.min(dt, 0.05);

    this.shakeIntensity = THREE.MathUtils.damp(this.shakeIntensity, 0, 12, safeDt);

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= safeDt;
      this.updateParticles(safeDt);
      return true;
    }

    // Cooldowns & timers
    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - safeDt);
    if (this.dashTimer > 0) this.dashTimer = Math.max(0, this.dashTimer - safeDt);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - safeDt);
    if (this.jumpBufferTimer > 0) this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - safeDt);

    if (this.comboTimer > 0) {
      this.comboTimer -= safeDt;
      if (this.comboTimer <= 0) {
        this.combo = 1;
      }
    }

    // Movement input (held keys + touch pad)
    let moveX = this.virtualMove.x;
    let moveZ = this.virtualMove.z;
    if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) moveX -= 1;
    if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) moveX += 1;
    if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) moveZ -= 1;
    if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) moveZ += 1;

    const mag = Math.hypot(moveX, moveZ);
    if (mag > 1) {
      moveX /= mag;
      moveZ /= mag;
    }

    const airCarryBoost = !this.grounded ? 1.24 : 1.0;
    const baseSpeed = (this.dashTimer > 0 ? 5.6 : 3.05) * airCarryBoost;
    const targetVx = moveX * baseSpeed;
    const targetVz = moveZ * baseSpeed;
    const accel = mag > 0.05 ? 14 : 11;
    this.playerVx = THREE.MathUtils.damp(this.playerVx, targetVx, accel, safeDt);
    this.playerVz = THREE.MathUtils.damp(this.playerVz, targetVz, accel, safeDt);

    this.playerX += this.playerVx * safeDt;
    this.playerZ += this.playerVz * safeDt;

    // Circular courtyard arena clamp
    const distFromCenter = Math.hypot(this.playerX, this.playerZ);
    if (distFromCenter > ARENA_RADIUS) {
      const scale = ARENA_RADIUS / distFromCenter;
      this.playerX *= scale;
      this.playerZ *= scale;
    }

    // Facing direction
    const speedMag = Math.hypot(this.playerVx, this.playerVz);
    if (speedMag > 0.15) {
      const targetRot = Math.atan2(this.playerVx, this.playerVz);
      let diff = targetRot - this.playerRotY;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerRotY += diff * (1 - Math.exp(-14 * safeDt));
    }

    // Coyote time, buffered jump, mid-air double jump, and hold-to-glide long hang time
    if (this.grounded) {
      this.coyoteTimer = 0.12;
      this.airJumpsRemaining = 1;
      this.airGlideTimer = 0;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - safeDt);
    }

    if (this.jumpBufferTimer > 0) {
      if (this.coyoteTimer > 0) {
        // Primary long jump
        this.playerVy = 6.25;
        this.playerVx *= 1.18;
        this.playerVz *= 1.18;
        this.grounded = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.airJumpsRemaining = 1;
        this.airGlideTimer = 1.65;
        this.squashScaleY = 1.2;
        this.hooks.onSfx?.('jump');
        this.spawnBurst(this.playerX, 0.12, this.playerZ, 6);
      } else if (this.airJumpsRemaining > 0) {
        // Mid-air double jump to stay airborne even longer
        this.playerVy = 5.25;
        this.airJumpsRemaining -= 1;
        this.jumpBufferTimer = 0;
        this.airGlideTimer = 1.25;
        this.squashScaleY = 1.18;
        this.hooks.onSfx?.('jump');
        this.spawnBurst(this.playerX, this.playerY + 0.15, this.playerZ, 8);
      }
    }

    // Long-hang-time vertical gravity & hold-Space glide
    if (!this.grounded || this.playerY > 0) {
      let gravity = 8.8;
      if (this.jumpHeld && this.airGlideTimer > 0) {
        this.airGlideTimer = Math.max(0, this.airGlideTimer - safeDt);
        gravity = this.playerVy > 0 ? 6.2 : 2.5;
      }
      this.playerVy -= gravity * safeDt;
      if (this.jumpHeld && this.airGlideTimer > 0 && this.playerVy < -0.95) {
        this.playerVy = -0.95;
      }
      this.playerY += this.playerVy * safeDt;
      if (this.playerY <= 0) {
        this.playerY = 0;
        this.playerVy = 0;
        this.grounded = true;
        this.airGlideTimer = 0;
        this.squashScaleY = 0.82;
      }
    }

    this.squashScaleY = THREE.MathUtils.damp(this.squashScaleY, 1.0, 14, safeDt);
    const invXZ = 1 / Math.sqrt(this.squashScaleY);

    // Apply transforms to Leo
    boyRig.root.position.set(this.playerX, this.playerY, this.playerZ);
    boyRig.root.rotation.set(0, this.playerRotY, 0);
    boyRig.root.scale.set(invXZ, this.squashScaleY, invXZ);
    boyRig.root.visible =
      this.invulnTimer <= 0 || Math.floor(this.invulnTimer * 18) % 2 === 0;

    // Animate Leo running, long-jumping & gliding limbs
    this.stridePhase += speedMag * safeDt * 3.4;
    if (!this.grounded) {
      this.airFlutterPhase += safeDt * 14;
    } else {
      this.airFlutterPhase = 0;
    }
    const runSwing = Math.sin(this.stridePhase) * THREE.MathUtils.clamp(speedMag / 2.8, 0, 1);
    const airFactor = this.grounded ? 0 : 1;
    const isGliding = !this.grounded && this.jumpHeld && this.airGlideTimer > 0;
    const flutter = isGliding ? Math.sin(this.airFlutterPhase) * 0.28 : 0;

    boyRig.hips.position.y = 0.48 + Math.abs(Math.cos(this.stridePhase)) * 0.025 * (speedMag / 3);
    boyRig.torso.rotation.x =
      (airFactor ? (isGliding ? 0.14 : -0.06) : speedMag * 0.055) +
      (this.dashTimer > 0 ? 0.18 : 0);
    boyRig.head.rotation.x = airFactor ? -0.09 : -0.05;
    boyRig.head.rotation.y = 0;
    boyRig.leftHip.rotation.x = airFactor ? -0.45 + flutter : -runSwing * 0.72;
    boyRig.rightHip.rotation.x = airFactor ? 0.3 - flutter : runSwing * 0.72;
    boyRig.leftKnee.rotation.x = airFactor ? 0.72 : Math.max(0.05, runSwing * 0.75);
    boyRig.rightKnee.rotation.x = airFactor ? 0.38 : Math.max(0.05, -runSwing * 0.75);
    boyRig.leftShoulder.rotation.x = airFactor ? -0.35 : runSwing * 0.65;
    boyRig.rightShoulder.rotation.x = airFactor ? -0.35 : -runSwing * 0.65;
    boyRig.leftShoulder.rotation.z = airFactor ? (isGliding ? 1.45 + flutter * 0.35 : 0.98) : 0.16;
    boyRig.rightShoulder.rotation.z = airFactor ? (isGliding ? -1.45 - flutter * 0.35 : -0.98) : -0.16;
    boyRig.leftElbow.rotation.x = airFactor ? -0.25 : -0.45;
    boyRig.rightElbow.rotation.x = airFactor ? -0.25 : -0.45;

    // Maya cheering along the patio edge watching Leo
    this.mayaAngle += safeDt * 1.4;
    const cheerHop = Math.abs(Math.sin(this.mayaAngle * 2.5)) * (airFactor ? 0.075 : 0.035);
    girlRig.root.position.set(-2.35, cheerHop, -1.35);
    girlRig.root.rotation.y = Math.atan2(this.playerX - -2.35, this.playerZ - -1.35);
    girlRig.leftShoulder.rotation.z = 2.1 + Math.sin(this.mayaAngle * 4) * 0.22;
    girlRig.rightShoulder.rotation.z = -2.1 - Math.sin(this.mayaAngle * 4) * 0.22;
    girlRig.leftElbow.rotation.x = -0.35;
    girlRig.rightElbow.rotation.x = -0.35;

    // Contact shadows follow Leo & Maya
    env.boyContactShadow.position.set(this.playerX, 0.004, this.playerZ);
    env.boyContactShadow.scale.setScalar(
      THREE.MathUtils.clamp(1 - this.playerY * 0.28, 0.35, 1),
    );
    env.girlContactShadow.position.set(-2.35, 0.004, -1.35);

    // Update collectibles + pickup checks
    let activeStarsCount = 0;
    for (const c of this.collectibles) {
      if (!c.active) continue;
      if (c.kind === 'star' || c.kind === 'bonus') activeStarsCount++;

      c.phase += safeDt * 2.6;
      if (c.popTimer > 0) {
        c.popTimer = Math.max(0, c.popTimer - safeDt);
        const s = 1 - c.popTimer / 0.32;
        c.group.scale.setScalar(0.2 + s * 0.8);
      } else {
        c.group.scale.setScalar(1);
      }
      c.group.rotation.y = c.phase;
      c.group.position.y = c.baseY + Math.sin(c.phase * 1.4) * 0.06;

      const dXZ = Math.hypot(c.x - this.playerX, c.z - this.playerZ);
      const canReachVert =
        c.baseY > 0
          ? Math.abs(this.playerY + 0.45 - (c.baseY + 0.38)) < 0.95
          : this.playerY < 2.25;
      if (dXZ < 0.48 && canReachVert) {
        c.active = false;
        c.group.visible = false;

        this.comboTimer = 2.8;
        const pts = (c.kind === 'bonus' ? 200 : c.kind === 'star' ? 100 : 60) * this.combo;
        this.score += pts;
        if (this.score > this.bestScore) {
          this.bestScore = this.score;
          try {
            window.localStorage.setItem(BEST_SCORE_STORAGE_KEY, String(this.bestScore));
          } catch {
            // ignore storage errors
          }
        }

        if (c.kind === 'star' || c.kind === 'bonus') {
          this.starsCollected += 1;
        }
        this.combo = Math.min(5, this.combo + 1);
        this.wave = 1 + Math.floor(this.starsCollected / 7);

        this.spawnBurst(c.x, 0.38, c.z, c.kind === 'bonus' ? 14 : 9);
        this.hooks.onSfx?.(c.kind === 'bonus' ? 'bonus' : 'collect', this.combo);

        if (this.starsCollected >= TARGET_STARS) {
          this.isPlaying = false;
          this.hooks.onSfx?.('victory');
          const snap = this.getSnapshot();
          this.emitHud();
          this.hooks.onFinish?.('victory', snap);
          return true;
        }

        this.spawnCollectible(c);
        this.emitHud();
      }
    }

    // Ensure at least 4 collectibles active
    if (activeStarsCount < 3) {
      const dormant = this.collectibles.find((c) => !c.active);
      if (dormant) this.spawnCollectible(dormant);
    }

    // Spawn hazards based on wave
    this.hazardSpawnTimer -= safeDt;
    if (this.hazardSpawnTimer <= 0) {
      this.spawnHazard();
      this.hazardSpawnTimer = Math.max(0.85, 2.05 - (this.wave - 1) * 0.35);
    }

    // Update hazards + collision checks
    for (const h of this.hazards) {
      if (!h.active) continue;
      if (h.phase === 'telegraph') {
        h.timer -= safeDt;
        const pulse = 0.85 + Math.sin(h.timer * 24) * 0.25;
        h.telegraphRing.scale.setScalar(pulse);
        h.bodyGroup.scale.setScalar(THREE.MathUtils.clamp(1 - h.timer, 0.4, 1));
        if (h.timer <= 0) {
          h.phase = 'rolling';
          h.telegraphRing.visible = false;
          h.bodyGroup.scale.setScalar(1);
        }
      } else {
        h.x += h.vx * safeDt;
        h.z += h.vz * safeDt;
        h.group.position.set(h.x, 0, h.z);
        h.bodyGroup.rotation.x += Math.hypot(h.vx, h.vz) * safeDt * 4.2;

        if (Math.hypot(h.x, h.z) > ARENA_RADIUS + 0.85) {
          h.active = false;
          h.group.visible = false;
          continue;
        }

        // Collision check (player can jump cleanly over!)
        if (this.invulnTimer <= 0 && this.playerY < 0.34) {
          const hitDist = Math.hypot(h.x - this.playerX, h.z - this.playerZ);
          if (hitDist < h.radius + 0.24) {
            this.hearts -= 1;
            this.combo = 1;
            this.invulnTimer = 1.3;
            this.hitstopTimer = 0.045;
            this.shakeIntensity = 1.0;
            h.active = false;
            h.group.visible = false;
            this.spawnBurst(this.playerX, 0.32, this.playerZ, 12);

            if (this.hearts <= 0) {
              this.isPlaying = false;
              this.hooks.onSfx?.('gameover');
              const snap = this.getSnapshot();
              this.emitHud();
              this.hooks.onFinish?.('gameover', snap);
              return true;
            } else {
              this.hooks.onSfx?.('hit');
              this.emitHud();
            }
          }
        }
      }
    }

    this.updateParticles(safeDt);

    this.hudEmitAccum += safeDt;
    if (this.hudEmitAccum >= 0.1) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }

    return true;
  }

  private updateParticles(safeDt: number) {
    for (const p of this.particles) {
      if (!p.active) continue;
      p.life += safeDt;
      if (p.life >= p.maxLife) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      p.vy -= 7.5 * safeDt;
      p.mesh.position.x += p.vx * safeDt;
      p.mesh.position.y += p.vy * safeDt;
      p.mesh.position.z += p.vz * safeDt;
      p.mesh.rotation.x += safeDt * 8;
      p.mesh.rotation.y += safeDt * 6;
      const ratio = 1 - p.life / p.maxLife;
      p.mesh.scale.setScalar(ratio);
    }
  }

  public dispose() {
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
  }
}
