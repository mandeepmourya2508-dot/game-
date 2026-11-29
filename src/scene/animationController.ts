import * as THREE from 'three';
import { BoyRig } from './boyModel';
import { CourtyardEnvironment } from './environment';
import { GirlRig } from './girlModel';
import { BoyAction } from './types';

interface JointTargets {
  hipsY: number;
  hipsX: number;
  hipsZ: number;
  hipsRotY: number;
  hipsRotZ: number;
  torsoRotX: number;
  torsoRotY: number;
  torsoRotZ: number;
  headRotX: number;
  headRotY: number;
  headRotZ: number;
  lShoulderX: number;
  lShoulderY: number;
  lShoulderZ: number;
  lElbowX: number;
  lElbowZ: number;
  rShoulderX: number;
  rShoulderY: number;
  rShoulderZ: number;
  rElbowX: number;
  rElbowZ: number;
  lHipX: number;
  lHipY: number;
  lHipZ: number;
  lKneeX: number;
  lAnkleX: number;
  rHipX: number;
  rHipY: number;
  rHipZ: number;
  rKneeX: number;
  rAnkleX: number;
  browLift: number;
}

function createJointTargets(baseHipsY: number): JointTargets {
  return {
    hipsY: baseHipsY,
    hipsX: 0,
    hipsZ: 0,
    hipsRotY: 0,
    hipsRotZ: 0,
    torsoRotX: 0,
    torsoRotY: 0,
    torsoRotZ: 0,
    headRotX: 0,
    headRotY: 0,
    headRotZ: 0,
    lShoulderX: 0,
    lShoulderY: 0,
    lShoulderZ: 0.14,
    lElbowX: -0.18,
    lElbowZ: 0,
    rShoulderX: 0,
    rShoulderY: 0,
    rShoulderZ: -0.14,
    rElbowX: -0.18,
    rElbowZ: 0,
    lHipX: 0,
    lHipY: 0,
    lHipZ: 0.03,
    lKneeX: 0.04,
    lAnkleX: 0,
    rHipX: 0,
    rHipY: 0,
    rHipZ: -0.03,
    rKneeX: 0.04,
    rAnkleX: 0,
    browLift: 0,
  };
}

function resetTargets(target: JointTargets, baseHipsY: number, gazeX: number, gazeY: number) {
  target.hipsY = baseHipsY;
  target.hipsX = 0;
  target.hipsZ = 0;
  target.hipsRotY = 0;
  target.hipsRotZ = 0;
  target.torsoRotX = 0;
  target.torsoRotY = 0;
  target.torsoRotZ = 0;
  target.headRotX = -gazeY * 0.14;
  target.headRotY = gazeX * 0.26;
  target.headRotZ = 0;
  target.lShoulderX = 0.05;
  target.lShoulderY = 0;
  target.lShoulderZ = 0.16;
  target.lElbowX = -0.22;
  target.lElbowZ = 0;
  target.rShoulderX = 0.05;
  target.rShoulderY = 0;
  target.rShoulderZ = -0.16;
  target.rElbowX = -0.22;
  target.rElbowZ = 0;
  target.lHipX = 0;
  target.lHipY = 0;
  target.lHipZ = 0.03;
  target.lKneeX = 0.04;
  target.lAnkleX = 0;
  target.rHipX = 0;
  target.rHipY = 0;
  target.rHipZ = -0.03;
  target.rKneeX = 0.04;
  target.rAnkleX = 0;
  target.browLift = 0;
}

function applyDampedRig(
  rig: BoyRig | GirlRig,
  targets: JointTargets,
  gazeX: number,
  gazeY: number,
  browBaseY: number,
  eyelidAngle: number,
  safeDt: number,
) {
  const k = 11;
  rig.hips.position.y = THREE.MathUtils.damp(rig.hips.position.y, targets.hipsY, k, safeDt);
  rig.hips.position.x = THREE.MathUtils.damp(rig.hips.position.x, targets.hipsX, k, safeDt);
  rig.hips.position.z = THREE.MathUtils.damp(rig.hips.position.z, targets.hipsZ, k, safeDt);
  rig.hips.rotation.y = THREE.MathUtils.damp(rig.hips.rotation.y, targets.hipsRotY, k, safeDt);
  rig.hips.rotation.z = THREE.MathUtils.damp(rig.hips.rotation.z, targets.hipsRotZ, k, safeDt);

  rig.torso.rotation.x = THREE.MathUtils.damp(rig.torso.rotation.x, targets.torsoRotX, k, safeDt);
  rig.torso.rotation.y = THREE.MathUtils.damp(rig.torso.rotation.y, targets.torsoRotY, k, safeDt);
  rig.torso.rotation.z = THREE.MathUtils.damp(rig.torso.rotation.z, targets.torsoRotZ, k, safeDt);

  rig.head.rotation.x = THREE.MathUtils.damp(rig.head.rotation.x, targets.headRotX, 9, safeDt);
  rig.head.rotation.y = THREE.MathUtils.damp(rig.head.rotation.y, targets.headRotY, 9, safeDt);
  rig.head.rotation.z = THREE.MathUtils.damp(rig.head.rotation.z, targets.headRotZ, 9, safeDt);

  rig.leftShoulder.rotation.x = THREE.MathUtils.damp(rig.leftShoulder.rotation.x, targets.lShoulderX, k, safeDt);
  rig.leftShoulder.rotation.y = THREE.MathUtils.damp(rig.leftShoulder.rotation.y, targets.lShoulderY, k, safeDt);
  rig.leftShoulder.rotation.z = THREE.MathUtils.damp(rig.leftShoulder.rotation.z, targets.lShoulderZ, k, safeDt);
  rig.leftElbow.rotation.x = THREE.MathUtils.damp(rig.leftElbow.rotation.x, targets.lElbowX, k, safeDt);
  rig.leftElbow.rotation.z = THREE.MathUtils.damp(rig.leftElbow.rotation.z, targets.lElbowZ, k, safeDt);

  rig.rightShoulder.rotation.x = THREE.MathUtils.damp(rig.rightShoulder.rotation.x, targets.rShoulderX, k, safeDt);
  rig.rightShoulder.rotation.y = THREE.MathUtils.damp(rig.rightShoulder.rotation.y, targets.rShoulderY, k, safeDt);
  rig.rightShoulder.rotation.z = THREE.MathUtils.damp(rig.rightShoulder.rotation.z, targets.rShoulderZ, k, safeDt);
  rig.rightElbow.rotation.x = THREE.MathUtils.damp(rig.rightElbow.rotation.x, targets.rElbowX, k, safeDt);
  rig.rightElbow.rotation.z = THREE.MathUtils.damp(rig.rightElbow.rotation.z, targets.rElbowZ, k, safeDt);

  rig.leftHip.rotation.x = THREE.MathUtils.damp(rig.leftHip.rotation.x, targets.lHipX, k, safeDt);
  rig.leftHip.rotation.y = THREE.MathUtils.damp(rig.leftHip.rotation.y, targets.lHipY, k, safeDt);
  rig.leftHip.rotation.z = THREE.MathUtils.damp(rig.leftHip.rotation.z, targets.lHipZ, k, safeDt);
  rig.leftKnee.rotation.x = THREE.MathUtils.damp(rig.leftKnee.rotation.x, targets.lKneeX, k, safeDt);
  rig.leftAnkle.rotation.x = THREE.MathUtils.damp(rig.leftAnkle.rotation.x, targets.lAnkleX, k, safeDt);

  rig.rightHip.rotation.x = THREE.MathUtils.damp(rig.rightHip.rotation.x, targets.rHipX, k, safeDt);
  rig.rightHip.rotation.y = THREE.MathUtils.damp(rig.rightHip.rotation.y, targets.rHipY, k, safeDt);
  rig.rightHip.rotation.z = THREE.MathUtils.damp(rig.rightHip.rotation.z, targets.rHipZ, k, safeDt);
  rig.rightKnee.rotation.x = THREE.MathUtils.damp(rig.rightKnee.rotation.x, targets.rKneeX, k, safeDt);
  rig.rightAnkle.rotation.x = THREE.MathUtils.damp(rig.rightAnkle.rotation.x, targets.rAnkleX, k, safeDt);

  const irisOffX = gazeX * 0.004;
  const irisOffY = gazeY * 0.003;
  rig.pupilL.position.x = THREE.MathUtils.damp(rig.pupilL.position.x, irisOffX, 12, safeDt);
  rig.pupilL.position.y = THREE.MathUtils.damp(rig.pupilL.position.y, irisOffY, 12, safeDt);
  rig.pupilR.position.x = THREE.MathUtils.damp(rig.pupilR.position.x, irisOffX, 12, safeDt);
  rig.pupilR.position.y = THREE.MathUtils.damp(rig.pupilR.position.y, irisOffY, 12, safeDt);

  rig.browL.position.y = THREE.MathUtils.damp(rig.browL.position.y, browBaseY + targets.browLift, 12, safeDt);
  rig.browR.position.y = THREE.MathUtils.damp(rig.browR.position.y, browBaseY + targets.browLift, 12, safeDt);

  rig.eyelidL.rotation.x = eyelidAngle;
  rig.eyelidR.rotation.x = eyelidAngle;
}

const _boyTargets = createJointTargets(0.48);
const _girlTargets = createJointTargets(0.46);

export class BoyAnimationController {
  private elapsed = 0;
  private actionTime = 0;
  private currentAction: BoyAction = 'idle';

  // Independent blinking states
  private boyNextBlinkAt = 2.4;
  private boyBlinkTimer = -1;
  private girlNextBlinkAt = 1.6;
  private girlBlinkTimer = -1;

  // Pointer gaze tracking (normalized -1..1)
  private gazeX = 0;
  private gazeY = 0;

  // Click reaction impulses
  private boyBounceImpulse = 0;
  private girlBounceImpulse = 0;
  private girlTwirlImpulse = 0;

  private ballPosY = 0;
  private ballVelY = 0;
  private ballSpinX = 0;
  private ballSpinZ = 0;
  private skateFlipTimer = -1;
  private skateWheelVel = 0;

  // Skate board transition
  private skateBoardX = -1.14;
  private skateBoardZ = 0.56;
  private skateBoardRotY = 0.52;
  private skateBoardTiltZ = 0;

  public setAction(action: BoyAction) {
    if (this.currentAction !== action) {
      this.currentAction = action;
      this.actionTime = 0;
    }
  }

  public setPointerGaze(nx: number, ny: number) {
    this.gazeX = THREE.MathUtils.clamp(nx, -1, 1);
    this.gazeY = THREE.MathUtils.clamp(ny, -1, 1);
  }

  public triggerBoyTap() {
    this.boyBounceImpulse = 1.0;
    this.boyBlinkTimer = 0;
  }

  public triggerGirlTap() {
    this.girlBounceImpulse = 1.0;
    this.girlTwirlImpulse = 1.0;
    this.girlBlinkTimer = 0;
  }

  public triggerBallKick() {
    this.ballVelY = 3.8;
    this.ballSpinX = (Math.random() - 0.5) * 9;
    this.ballSpinZ = (Math.random() - 0.5) * 9;
    this.boyBounceImpulse = 0.55;
    this.girlBounceImpulse = 0.45;
  }

  public triggerSkateSpin() {
    this.skateFlipTimer = 0;
    this.skateWheelVel = 16;
  }

  private computeBlink(t: number, safeDt: number, isBoy: boolean): number {
    if (isBoy) {
      if (this.boyBlinkTimer < 0 && t >= this.boyNextBlinkAt) {
        this.boyBlinkTimer = 0;
        this.boyNextBlinkAt = t + 2.6 + Math.random() * 2.8;
      }
      if (this.boyBlinkTimer >= 0) {
        this.boyBlinkTimer += safeDt;
        const dur = 0.16;
        if (this.boyBlinkTimer >= dur) {
          this.boyBlinkTimer = -1;
        } else {
          const p = Math.sin((this.boyBlinkTimer / dur) * Math.PI);
          return THREE.MathUtils.lerp(-Math.PI * 0.42, 0.18, p);
        }
      }
    } else {
      if (this.girlBlinkTimer < 0 && t >= this.girlNextBlinkAt) {
        this.girlBlinkTimer = 0;
        this.girlNextBlinkAt = t + 2.3 + Math.random() * 2.9;
      }
      if (this.girlBlinkTimer >= 0) {
        this.girlBlinkTimer += safeDt;
        const dur = 0.16;
        if (this.girlBlinkTimer >= dur) {
          this.girlBlinkTimer = -1;
        } else {
          const p = Math.sin((this.girlBlinkTimer / dur) * Math.PI);
          return THREE.MathUtils.lerp(-Math.PI * 0.42, 0.18, p);
        }
      }
    }
    return -Math.PI * 0.42;
  }

  public update(dt: number, boyRig: BoyRig, girlRig: GirlRig, env: CourtyardEnvironment) {
    const safeDt = Math.min(dt, 0.05);
    this.elapsed += safeDt;
    this.actionTime += safeDt;

    const t = this.elapsed;
    const at = this.actionTime;

    resetTargets(_boyTargets, 0.48, this.gazeX, this.gazeY);
    resetTargets(_girlTargets, 0.46, this.gazeX, this.gazeY);

    // Skate board resting defaults
    let targetBoardX = -1.14;
    let targetBoardZ = 0.56;
    let targetBoardRotY = 0.52;
    let targetBoardTiltZ = 0;

    if (this.currentAction === 'idle') {
      // Leo & Maya standing happily together holding hands and looking fondly at each other
      const breath = Math.sin(t * 2.1);
      const sway = Math.sin(t * 1.05);
      _boyTargets.hipsY = 0.478 + breath * 0.005;
      _boyTargets.hipsX = sway * 0.008;
      _boyTargets.hipsRotZ = -sway * 0.016;
      _boyTargets.torsoRotX = 0.02 + breath * 0.012;
      _boyTargets.torsoRotY = -0.06;
      _boyTargets.headRotY = -0.3 + this.gazeX * 0.16 + Math.sin(t * 0.7) * 0.04;
      _boyTargets.headRotZ = -0.05 + Math.sin(t * 0.9) * 0.025;
      // Left arm reaches inward to hold Maya's right hand; right arm rests relaxed
      _boyTargets.lShoulderX = -0.14;
      _boyTargets.lShoulderZ = -0.25 + sway * 0.02;
      _boyTargets.lElbowX = -0.24;
      _boyTargets.rShoulderZ = -0.18 - breath * 0.02;
      _boyTargets.rElbowX = -0.2 + Math.sin(t * 1.4) * 0.03;

      const gBreath = Math.sin(t * 2.1 + 0.6);
      const gSway = Math.sin(t * 1.05 + 0.15);
      _girlTargets.hipsY = 0.458 + gBreath * 0.005;
      _girlTargets.hipsX = gSway * 0.008;
      _girlTargets.hipsRotZ = -gSway * 0.016;
      _girlTargets.torsoRotX = 0.02 + gBreath * 0.012;
      _girlTargets.torsoRotY = 0.06;
      _girlTargets.headRotY = 0.3 + this.gazeX * 0.16 + Math.sin(t * 0.65 + 0.8) * 0.04;
      _girlTargets.headRotZ = 0.05 + Math.sin(t * 0.85) * 0.025;
      // Right arm reaches inward to hold Leo's left hand; left arm holds dangling beach ball
      _girlTargets.rShoulderX = -0.16;
      _girlTargets.rShoulderZ = 0.26 + gSway * 0.02;
      _girlTargets.rElbowX = -0.24;
      _girlTargets.lShoulderZ = 0.2 + gBreath * 0.02;
      _girlTargets.lElbowX = -0.22;
    } else if (this.currentAction === 'wave') {
      // Leo joyful right-hand wave
      const waveCycle = Math.sin(t * 7.2);
      const bounce = Math.abs(Math.sin(t * 3.6));
      _boyTargets.hipsY = 0.478 + bounce * 0.016;
      _boyTargets.torsoRotZ = -0.05;
      _boyTargets.torsoRotY = 0.12;
      _boyTargets.headRotZ = 0.08;
      _boyTargets.headRotY = this.gazeX * 0.18 - 0.06;
      _boyTargets.browLift = 0.009;
      _boyTargets.rShoulderX = -0.3;
      _boyTargets.rShoulderZ = -2.32 + waveCycle * 0.15;
      _boyTargets.rElbowX = -0.45;
      _boyTargets.rElbowZ = -0.4 + waveCycle * 0.38;
      _boyTargets.lShoulderZ = 0.2;
      _boyTargets.lElbowX = -0.34;

      // Maya cheerful left-hand wave
      const gWave = Math.sin(t * 7.4 + 0.4);
      const gBounce = Math.abs(Math.sin(t * 3.7 + 0.3));
      _girlTargets.hipsY = 0.458 + gBounce * 0.015;
      _girlTargets.torsoRotZ = 0.05;
      _girlTargets.torsoRotY = -0.12;
      _girlTargets.headRotZ = -0.08;
      _girlTargets.headRotY = this.gazeX * 0.18 + 0.06;
      _girlTargets.browLift = 0.009;
      _girlTargets.lShoulderX = -0.3;
      _girlTargets.lShoulderZ = 2.28 + gWave * 0.15;
      _girlTargets.lElbowX = -0.44;
      _girlTargets.lElbowZ = 0.38 + gWave * 0.36;
      _girlTargets.rShoulderZ = -0.2;
      _girlTargets.rElbowX = -0.32;
    } else if (this.currentAction === 'walk') {
      const freq = 6.2;

      // Leo lively child stride
      const phaseB = t * freq;
      const sB = Math.sin(phaseB);
      const cB = Math.cos(phaseB);
      const stride = 0.5;

      _boyTargets.hipsY = 0.472 + Math.abs(cB) * 0.022;
      _boyTargets.hipsRotY = sB * 0.09;
      _boyTargets.hipsRotZ = sB * 0.03;
      _boyTargets.torsoRotX = 0.05;
      _boyTargets.torsoRotY = -sB * 0.12;
      _boyTargets.headRotX = -0.03 - this.gazeY * 0.1;
      _boyTargets.headRotY = this.gazeX * 0.2 + sB * 0.05;
      _boyTargets.lHipX = -sB * stride;
      _boyTargets.lKneeX = Math.max(0.05, sB * 0.56 + (cB > 0 ? 0.2 : 0));
      _boyTargets.lAnkleX = sB * 0.22;
      _boyTargets.rHipX = sB * stride;
      _boyTargets.rKneeX = Math.max(0.05, -sB * 0.56 + (cB < 0 ? 0.2 : 0));
      _boyTargets.rAnkleX = -sB * 0.22;
      _boyTargets.lShoulderX = sB * 0.48;
      _boyTargets.lElbowX = -0.32 - Math.max(0, -sB) * 0.3;
      _boyTargets.rShoulderX = -sB * 0.48;
      _boyTargets.rElbowX = -0.32 - Math.max(0, sB) * 0.3;

      // Maya stride
      const phaseG = t * freq + 0.55;
      const sG = Math.sin(phaseG);
      const cG = Math.cos(phaseG);

      _girlTargets.hipsY = 0.452 + Math.abs(cG) * 0.02;
      _girlTargets.hipsRotY = sG * 0.1;
      _girlTargets.hipsRotZ = sG * 0.035;
      _girlTargets.torsoRotX = 0.045;
      _girlTargets.torsoRotY = -sG * 0.12;
      _girlTargets.headRotX = -0.03 - this.gazeY * 0.1;
      _girlTargets.headRotY = this.gazeX * 0.2 + sG * 0.05;
      _girlTargets.lHipX = -sG * (stride * 0.9);
      _girlTargets.lKneeX = Math.max(0.05, sG * 0.52 + (cG > 0 ? 0.18 : 0));
      _girlTargets.lAnkleX = sG * 0.2;
      _girlTargets.rHipX = sG * (stride * 0.9);
      _girlTargets.rKneeX = Math.max(0.05, -sG * 0.52 + (cG < 0 ? 0.18 : 0));
      _girlTargets.rAnkleX = -sG * 0.2;
      _girlTargets.lShoulderX = sG * 0.44;
      _girlTargets.lElbowX = -0.34 - Math.max(0, -sG) * 0.28;
      _girlTargets.rShoulderX = -sG * 0.44;
      _girlTargets.rElbowX = -0.34 - Math.max(0, sG) * 0.28;
    } else if (this.currentAction === 'jump') {
      const period = 2.2;
      const applyJump = (targets: JointTargets, baseY: number, offset: number) => {
        const u = ((at + offset) % period) / period;
        if (u < 0.18) {
          const p = Math.sin((u / 0.18) * Math.PI * 0.5);
          targets.hipsY = baseY - p * 0.14;
          targets.torsoRotX = p * 0.25;
          targets.lHipX = -p * 0.54;
          targets.rHipX = -p * 0.54;
          targets.lKneeX = p * 0.92;
          targets.rKneeX = p * 0.92;
          targets.lAnkleX = -p * 0.34;
          targets.rAnkleX = -p * 0.34;
          targets.lShoulderX = p * 0.52;
          targets.rShoulderX = p * 0.52;
          targets.lElbowX = -0.45;
          targets.rElbowX = -0.45;
        } else if (u < 0.78) {
          const air = (u - 0.18) / 0.6;
          const arc = Math.sin(air * Math.PI);
          targets.hipsY = baseY + arc * 0.58;
          targets.torsoRotX = -0.12 * arc;
          targets.headRotX = -0.12 * arc;
          targets.browLift = 0.014 * arc;
          targets.lShoulderZ = 0.25 + arc * 2.1;
          targets.rShoulderZ = -0.25 - arc * 2.1;
          targets.lElbowX = -0.3;
          targets.rElbowX = -0.3;
          targets.lHipX = -0.28 * arc;
          targets.rHipX = 0.15 * arc;
          targets.lKneeX = 0.55 * arc;
          targets.rKneeX = 0.28 * arc;
        } else {
          const land = (u - 0.78) / 0.22;
          const squash = Math.sin(land * Math.PI);
          targets.hipsY = baseY - squash * 0.11;
          targets.torsoRotX = squash * 0.18;
          targets.lHipX = -squash * 0.4;
          targets.rHipX = -squash * 0.4;
          targets.lKneeX = squash * 0.76;
          targets.rKneeX = squash * 0.76;
          targets.lShoulderZ = 0.38;
          targets.rShoulderZ = -0.38;
        }
      };

      applyJump(_boyTargets, 0.48, 0);
      applyJump(_girlTargets, 0.46, 0.1);
    } else if (this.currentAction === 'skate') {
      // Skateboard slides cleanly beneath Leo at (-0.25, 0, 0.04)
      const carve = Math.sin(t * 2.2);
      const bob = Math.sin(t * 4.4) * 0.012;
      targetBoardX = -0.25;
      targetBoardZ = 0.04;
      targetBoardRotY = Math.PI * 0.5 + 0.22 + carve * 0.08;
      targetBoardTiltZ = carve * 0.1;

      _boyTargets.hipsY = 0.555 + bob;
      _boyTargets.hipsRotY = -0.35;
      _boyTargets.hipsRotZ = carve * 0.055;
      _boyTargets.torsoRotX = 0.11;
      _boyTargets.torsoRotY = 0.32;
      _boyTargets.torsoRotZ = -carve * 0.065;
      _boyTargets.headRotY = 0.12 + this.gazeX * 0.22;
      _boyTargets.headRotX = -0.06 - this.gazeY * 0.1;

      _boyTargets.lHipX = -0.18;
      _boyTargets.lHipZ = 0.2;
      _boyTargets.lKneeX = 0.34;
      _boyTargets.lAnkleX = -0.15;
      _boyTargets.rHipX = 0.16;
      _boyTargets.rHipZ = -0.2;
      _boyTargets.rKneeX = 0.3;
      _boyTargets.rAnkleX = -0.13;
      _boyTargets.lShoulderZ = 0.7 + carve * 0.15;
      _boyTargets.lShoulderX = -0.24;
      _boyTargets.lElbowX = -0.36;
      _boyTargets.rShoulderZ = -0.76 + carve * 0.15;
      _boyTargets.rShoulderX = 0.2;
      _boyTargets.rElbowX = -0.34;

      this.skateWheelVel = Math.max(this.skateWheelVel, 9.0);

      // Maya cheers & watches Leo carve
      const clap = Math.sin(t * 7.6);
      const cheerBounce = Math.abs(Math.sin(t * 3.8));
      _girlTargets.hipsY = 0.458 + cheerBounce * 0.018;
      _girlTargets.hipsRotY = -0.28;
      _girlTargets.torsoRotY = -0.18;
      _girlTargets.headRotY = -0.25 + this.gazeX * 0.1;
      _girlTargets.browLift = 0.009;
      _girlTargets.lShoulderX = -0.72;
      _girlTargets.lShoulderZ = 0.26 - clap * 0.11;
      _girlTargets.lElbowX = -1.1;
      _girlTargets.lElbowZ = -0.34 - clap * 0.16;
      _girlTargets.rShoulderX = -0.72;
      _girlTargets.rShoulderZ = -0.26 + clap * 0.11;
      _girlTargets.rElbowX = -1.1;
      _girlTargets.rElbowZ = 0.34 + clap * 0.16;
    }

    // Apply click bounce & twirl impulses
    if (this.boyBounceImpulse > 0.001) {
      _boyTargets.hipsY += Math.sin(this.boyBounceImpulse * Math.PI) * 0.09;
      _boyTargets.browLift += this.boyBounceImpulse * 0.009;
      this.boyBounceImpulse = THREE.MathUtils.damp(this.boyBounceImpulse, 0, 7, safeDt);
    }

    if (this.girlBounceImpulse > 0.001) {
      _girlTargets.hipsY += Math.sin(this.girlBounceImpulse * Math.PI) * 0.09;
      _girlTargets.browLift += this.girlBounceImpulse * 0.009;
      this.girlBounceImpulse = THREE.MathUtils.damp(this.girlBounceImpulse, 0, 7, safeDt);
    }

    if (this.girlTwirlImpulse > 0.001) {
      _girlTargets.hipsRotY += Math.sin(this.girlTwirlImpulse * Math.PI) * 0.55;
      _girlTargets.lShoulderZ += Math.sin(this.girlTwirlImpulse * Math.PI) * 0.45;
      _girlTargets.rShoulderZ -= Math.sin(this.girlTwirlImpulse * Math.PI) * 0.45;
      this.girlTwirlImpulse = THREE.MathUtils.damp(this.girlTwirlImpulse, 0, 6.5, safeDt);
    }

    const boyEyelid = this.computeBlink(t, safeDt, true);
    const girlEyelid = this.computeBlink(t, safeDt, false);

    applyDampedRig(boyRig, _boyTargets, this.gazeX, this.gazeY, 0.188, boyEyelid, safeDt);
    applyDampedRig(girlRig, _girlTargets, this.gazeX, this.gazeY, 0.18, girlEyelid, safeDt);

    // Secondary braided pigtail bounce & sway for Maya
    const girlVertVel = (_girlTargets.hipsY - girlRig.hips.position.y) * 3.5;
    const tailSway = Math.sin(t * 2.4) * 0.05 + Math.abs(_girlTargets.lHipX) * 0.2;
    const targetTailZ = THREE.MathUtils.clamp(0.05 + tailSway - girlVertVel * 0.5, -0.25, 0.42);
    const targetTailX = THREE.MathUtils.clamp(-_girlTargets.torsoRotX * 0.5 + Math.sin(t * 3.2) * 0.04, -0.25, 0.3);
    girlRig.leftHairTail.rotation.z = THREE.MathUtils.damp(girlRig.leftHairTail.rotation.z, targetTailZ, 9, safeDt);
    girlRig.leftHairTail.rotation.x = THREE.MathUtils.damp(girlRig.leftHairTail.rotation.x, targetTailX, 9, safeDt);
    girlRig.rightHairTail.rotation.z = THREE.MathUtils.damp(girlRig.rightHairTail.rotation.z, -targetTailZ, 9, safeDt);
    girlRig.rightHairTail.rotation.x = THREE.MathUtils.damp(girlRig.rightHairTail.rotation.x, targetTailX, 9, safeDt);

    // Contact shadows for Leo and Maya
    const boyAir = Math.max(0, boyRig.hips.position.y - 0.48);
    env.boyContactShadow.scale.setScalar(THREE.MathUtils.clamp(1 - boyAir * 0.9, 0.55, 1.05));
    (env.boyContactShadow.material as THREE.MeshBasicMaterial).opacity =
      0.44 * THREE.MathUtils.clamp(1 - boyAir * 1.1, 0.3, 1);

    const girlAir = Math.max(0, girlRig.hips.position.y - 0.46);
    env.girlContactShadow.scale.setScalar(THREE.MathUtils.clamp(1 - girlAir * 0.9, 0.55, 1.05));
    (env.girlContactShadow.material as THREE.MeshBasicMaterial).opacity =
      0.44 * THREE.MathUtils.clamp(1 - girlAir * 1.1, 0.3, 1);

    // Skateboard motion & ollie flip
    this.skateBoardX = THREE.MathUtils.damp(this.skateBoardX, targetBoardX, 8, safeDt);
    this.skateBoardZ = THREE.MathUtils.damp(this.skateBoardZ, targetBoardZ, 8, safeDt);
    this.skateBoardRotY = THREE.MathUtils.damp(this.skateBoardRotY, targetBoardRotY, 8, safeDt);
    this.skateBoardTiltZ = THREE.MathUtils.damp(this.skateBoardTiltZ, targetBoardTiltZ, 10, safeDt);

    let boardLiftY = 0;
    let boardFlipX = 0;
    if (this.skateFlipTimer >= 0) {
      this.skateFlipTimer += safeDt;
      const flipDur = 0.55;
      if (this.skateFlipTimer >= flipDur) {
        this.skateFlipTimer = -1;
      } else {
        const u = this.skateFlipTimer / flipDur;
        boardLiftY = Math.sin(u * Math.PI) * 0.28;
        boardFlipX = u * Math.PI * 2;
      }
    }
    env.skateboard.group.position.set(this.skateBoardX, boardLiftY, this.skateBoardZ);
    env.skateboard.group.rotation.set(boardFlipX, this.skateBoardRotY, this.skateBoardTiltZ);

    if (this.skateWheelVel > 0.01) {
      const dRot = this.skateWheelVel * safeDt;
      env.skateboard.wheelFL.rotation.x += dRot;
      env.skateboard.wheelFR.rotation.x += dRot;
      env.skateboard.wheelRL.rotation.x += dRot;
      env.skateboard.wheelRR.rotation.x += dRot;
      if (this.currentAction !== 'skate') {
        this.skateWheelVel = THREE.MathUtils.damp(this.skateWheelVel, 0, 2.5, safeDt);
      }
    }

    // Soccer ball spring bounce physics
    if (this.ballPosY > 0 || Math.abs(this.ballVelY) > 0.01) {
      this.ballVelY -= 11.5 * safeDt;
      this.ballPosY += this.ballVelY * safeDt;
      if (this.ballPosY <= 0) {
        this.ballPosY = 0;
        if (Math.abs(this.ballVelY) > 0.65) {
          this.ballVelY = -this.ballVelY * 0.58;
        } else {
          this.ballVelY = 0;
          this.ballSpinX *= 0.4;
          this.ballSpinZ *= 0.4;
        }
      }
    }
    env.soccerBall.mesh.position.y = 0.135 + this.ballPosY;
    env.soccerBall.mesh.rotation.x += this.ballSpinX * safeDt;
    env.soccerBall.mesh.rotation.z += this.ballSpinZ * safeDt;
    this.ballSpinX = THREE.MathUtils.damp(this.ballSpinX, 0, 1.8, safeDt);
    this.ballSpinZ = THREE.MathUtils.damp(this.ballSpinZ, 0, 1.8, safeDt);
    const ballShadowScale = THREE.MathUtils.clamp(1 - this.ballPosY * 0.45, 0.45, 1);
    env.soccerBall.contactShadow.scale.setScalar(ballShadowScale);
  }
}
