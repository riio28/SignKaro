import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { BOT_CHARACTERS } from '../signLanguages/characters';
import { HAND_SHAPE_TARGETS, NEUTRAL_POSE } from '../signLanguages/posePresets';
import { BotCharacterId, HandShapeType, JointPose } from '../signLanguages/types';

interface SignAvatar3DProps {
  activeBot: BotCharacterId;
  pose: JointPose;
  isPlaying: boolean;
  speed?: number;
  caption?: string;
  activeToken?: string;
  isFingerspelling?: boolean;
  nonManualCue?: string;
  highContrastCaptions?: boolean;
  showGlossOverlay?: boolean;
  compact?: boolean;
}

interface FingerRig {
  base: THREE.Group;
  mid: THREE.Group;
}

interface ArmRig {
  shoulder: THREE.Group;
  elbow: THREE.Group;
  wrist: THREE.Group;
  fingers: Record<'thumb' | 'index' | 'middle' | 'ring' | 'pinky', FingerRig>;
}

interface CharacterMaterials {
  skin: THREE.MeshPhysicalMaterial;
  torso: THREE.MeshPhysicalMaterial;
  sleeve: THREE.MeshPhysicalMaterial;
  innerShirt: THREE.MeshPhysicalMaterial;
  collarMat: THREE.MeshPhysicalMaterial;
  hairMat: THREE.MeshPhysicalMaterial;
  buttonMat: THREE.MeshStandardMaterial;
  glassesMat: THREE.MeshStandardMaterial;
  eyeMat: THREE.MeshStandardMaterial;
  browMat: THREE.MeshStandardMaterial;
  blushMat: THREE.MeshBasicMaterial;
  ringAccent: THREE.MeshBasicMaterial;
}

function buildRadialShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 128);
  grad.addColorStop(0, 'rgba(3, 7, 18, 0.72)');
  grad.addColorStop(0.55, 'rgba(3, 7, 18, 0.25)');
  grad.addColorStop(1, 'rgba(3, 7, 18, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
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

function applyCharacterStyle(
  botId: BotCharacterId,
  mats: CharacterMaterials,
  parts: {
    hairBun: THREE.Mesh;
    longHairBack: THREE.Group;
    glassesGroup: THREE.Group;
    blushGroup: THREE.Group;
    innerShirtMesh: THREE.Mesh;
    buttonsGroup: THREE.Group;
    collarMesh: THREE.Mesh;
  }
) {
  if (botId === 'kai') {
    // Chibi boy in navy jacket & white tee
    mats.skin.color.set('#f5cbb3');
    mats.torso.color.set('#273552');
    mats.sleeve.color.set('#273552');
    mats.innerShirt.color.set('#f8fafc');
    mats.collarMat.color.set('#273552');
    mats.hairMat.color.set('#252f42');
    mats.eyeMat.color.set('#111827');
    mats.browMat.color.set('#1f2937');
    mats.blushMat.opacity = 0.45;
    mats.ringAccent.color.set('#3b82f6');

    parts.hairBun.visible = false;
    parts.longHairBack.visible = false;
    parts.glassesGroup.visible = false;
    parts.blushGroup.visible = true;
    parts.innerShirtMesh.visible = true;
    parts.buttonsGroup.visible = false;
    parts.collarMesh.visible = true;
  } else if (botId === 'mina') {
    // Chibi girl with long black hair, white dress, Peter Pan collar, gold buttons
    mats.skin.color.set('#f8d5c2');
    mats.torso.color.set('#f8fafc');
    mats.sleeve.color.set('#f8d5c2');
    mats.innerShirt.color.set('#f8fafc');
    mats.collarMat.color.set('#ffffff');
    mats.hairMat.color.set('#18181b');
    mats.buttonMat.color.set('#eab308');
    mats.eyeMat.color.set('#111827');
    mats.browMat.color.set('#18181b');
    mats.blushMat.opacity = 0.35;
    mats.ringAccent.color.set('#a855f7');

    parts.hairBun.visible = false;
    parts.longHairBack.visible = true;
    parts.glassesGroup.visible = false;
    parts.blushGroup.visible = true;
    parts.innerShirtMesh.visible = false;
    parts.buttonsGroup.visible = true;
    parts.collarMesh.visible = true;
  } else if (botId === 'maya') {
    // Woman with auburn hair bun, round glasses, yellow jacket, white turtleneck
    mats.skin.color.set('#f4c2a6');
    mats.torso.color.set('#eab308');
    mats.sleeve.color.set('#eab308');
    mats.innerShirt.color.set('#f8fafc');
    mats.collarMat.color.set('#f8fafc');
    mats.hairMat.color.set('#9a4a2b');
    mats.glassesMat.color.set('#27272a');
    mats.eyeMat.color.set('#451a03');
    mats.browMat.color.set('#78350f');
    mats.blushMat.opacity = 0.2;
    mats.ringAccent.color.set('#f59e0b');

    parts.hairBun.visible = true;
    parts.longHairBack.visible = false;
    parts.glassesGroup.visible = true;
    parts.blushGroup.visible = true;
    parts.innerShirtMesh.visible = true;
    parts.buttonsGroup.visible = false;
    parts.collarMesh.visible = true;
  } else {
    // Oliver: brown parted hair, glasses, cream turtleneck, beige cardigan with brown buttons
    mats.skin.color.set('#f5cbb7');
    mats.torso.color.set('#b49576');
    mats.sleeve.color.set('#b49576');
    mats.innerShirt.color.set('#f3efe6');
    mats.collarMat.color.set('#f3efe6');
    mats.hairMat.color.set('#3f322a');
    mats.glassesMat.color.set('#1f2937');
    mats.buttonMat.color.set('#784421');
    mats.eyeMat.color.set('#451a03');
    mats.browMat.color.set('#29201b');
    mats.blushMat.opacity = 0;
    mats.ringAccent.color.set('#6366f1');

    parts.hairBun.visible = false;
    parts.longHairBack.visible = false;
    parts.glassesGroup.visible = true;
    parts.blushGroup.visible = false;
    parts.innerShirtMesh.visible = true;
    parts.buttonsGroup.visible = true;
    parts.collarMesh.visible = true;
  }
}

export const SignAvatar3D: React.FC<SignAvatar3DProps> = ({
  activeBot,
  pose,
  isPlaying,
  speed = 1,
  caption,
  activeToken,
  isFingerspelling = false,
  nonManualCue,
  highContrastCaptions = true,
  showGlossOverlay = true,
  compact = false,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const poseRef = useRef<JointPose>(pose);
  const botRef = useRef<BotCharacterId>(activeBot);
  const playingRef = useRef<boolean>(isPlaying);
  const speedRef = useRef<number>(speed);
  const applyBotRef = useRef<((id: BotCharacterId) => void) | null>(null);

  useEffect(() => {
    poseRef.current = pose;
  }, [pose]);

  useEffect(() => {
    playingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    botRef.current = activeBot;
    if (applyBotRef.current) {
      applyBotRef.current(activeBot);
    }
  }, [activeBot]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: true,
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    const initW = Math.max(260, container.clientWidth);
    const initH = Math.max(260, container.clientHeight);
    renderer.setSize(initW, initH);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#090f24');
    scene.fog = new THREE.FogExp2('#090f24', 0.085);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(34, initW / initH, 0.1, 40);
    camera.position.set(0, 1.5, 3.1);
    camera.lookAt(0, 1.25, 0);

    // Three-point studio lighting rig
    const hemi = new THREE.HemisphereLight('#dbeafe', '#1e1b4b', 0.95);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fff7ed', 1.85);
    keyLight.position.set(2.4, 3.4, 3.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#60a5fa', 1.15);
    rimLight.position.set(-2.5, 2.2, -2.2);
    scene.add(rimLight);

    // Studio Pedestal & Radial Contact Shadow
    const stageGroup = new THREE.Group();
    const shadowTex = buildRadialShadowTexture();
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 2.6),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.55,
      })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.02;
    stageGroup.add(shadowPlane);

    const mats: CharacterMaterials = {
      skin: new THREE.MeshPhysicalMaterial({ color: '#f5cbb3', roughness: 0.55, clearcoat: 0.08 }),
      torso: new THREE.MeshPhysicalMaterial({ color: '#273552', roughness: 0.72 }),
      sleeve: new THREE.MeshPhysicalMaterial({ color: '#273552', roughness: 0.72 }),
      innerShirt: new THREE.MeshPhysicalMaterial({ color: '#f8fafc', roughness: 0.78 }),
      collarMat: new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.65 }),
      hairMat: new THREE.MeshPhysicalMaterial({ color: '#252f42', roughness: 0.52 }),
      buttonMat: new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.35, metalness: 0.35 }),
      glassesMat: new THREE.MeshStandardMaterial({ color: '#27272a', roughness: 0.3, metalness: 0.55 }),
      eyeMat: new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.2 }),
      browMat: new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.6 }),
      blushMat: new THREE.MeshBasicMaterial({ color: '#fb7185', transparent: true, opacity: 0.4 }),
      ringAccent: new THREE.MeshBasicMaterial({
        color: '#3b82f6',
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
      }),
    };

    const ringGeo = new THREE.RingGeometry(0.68, 0.72, 64);
    const floorRing = new THREE.Mesh(ringGeo, mats.ringAccent);
    floorRing.rotation.x = -Math.PI / 2;
    floorRing.position.y = 0.025;
    stageGroup.add(floorRing);
    scene.add(stageGroup);

    // Build Articulated Upper-Body Character Hierarchy
    const avatarRoot = new THREE.Group();
    scene.add(avatarRoot);

    const torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 0.92, 0);
    avatarRoot.add(torsoGroup);

    const chestMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.56, 24), mats.torso);
    chestMesh.scale.set(1.12, 1, 0.78);
    chestMesh.castShadow = true;
    torsoGroup.add(chestMesh);

    const innerShirtMesh = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.44, 0.25), mats.innerShirt);
    innerShirtMesh.position.set(0, 0.04, 0.075);
    torsoGroup.add(innerShirtMesh);

    const collarMesh = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.032, 12, 28), mats.collarMat);
    collarMesh.rotation.x = Math.PI / 2;
    collarMesh.position.set(0, 0.285, 0.01);
    torsoGroup.add(collarMesh);

    // Decorative front buttons (Mina dress / Oliver cardigan)
    const buttonsGroup = new THREE.Group();
    const btnGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.012, 14);
    const btn1 = new THREE.Mesh(btnGeo, mats.buttonMat);
    btn1.rotation.x = Math.PI / 2;
    btn1.position.set(-0.07, 0.16, 0.18);
    const btn2 = new THREE.Mesh(btnGeo, mats.buttonMat);
    btn2.rotation.x = Math.PI / 2;
    btn2.position.set(0.07, 0.16, 0.18);
    buttonsGroup.add(btn1, btn2);
    torsoGroup.add(buttonsGroup);

    // Neck + Head
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.08, 0.14, 16), mats.skin);
    neck.position.set(0, 0.34, 0);
    torsoGroup.add(neck);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.5, 0.01);
    torsoGroup.add(headGroup);

    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.178, 28, 28), mats.skin);
    cranium.scale.set(0.98, 1.04, 0.95);
    cranium.castShadow = true;
    headGroup.add(cranium);

    // Ears
    const earGeo = new THREE.SphereGeometry(0.036, 12, 12);
    const earL = new THREE.Mesh(earGeo, mats.skin);
    earL.position.set(0.172, -0.01, 0);
    const earR = new THREE.Mesh(earGeo, mats.skin);
    earR.position.set(-0.172, -0.01, 0);
    headGroup.add(earL, earR);

    // Hair Cap + Bangs
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.186, 24, 24, 0, Math.PI * 2, 0, Math.PI * 0.56),
      mats.hairMat
    );
    hairCap.rotation.x = -0.18;
    hairCap.position.set(0, 0.025, -0.008);
    headGroup.add(hairCap);

    const hairFringe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.08), mats.hairMat);
    hairFringe.position.set(0, 0.115, 0.125);
    hairFringe.rotation.x = 0.25;
    headGroup.add(hairFringe);

    // Maya's Top Hair Bun
    const hairBun = new THREE.Mesh(new THREE.SphereGeometry(0.085, 18, 18), mats.hairMat);
    hairBun.position.set(0, 0.23, -0.03);
    headGroup.add(hairBun);

    // Mina's Long Back Hair
    const longHairBack = new THREE.Group();
    const hairDrape = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.34, 18, 1, false, Math.PI * 0.65, Math.PI * 1.7), mats.hairMat);
    hairDrape.position.set(0, -0.12, -0.02);
    longHairBack.add(hairDrape);
    headGroup.add(longHairBack);

    // Eyes & Brows
    const eyeGeo = new THREE.SphereGeometry(0.021, 14, 14);
    const eyeL = new THREE.Mesh(eyeGeo, mats.eyeMat);
    eyeL.position.set(0.058, 0.012, 0.156);
    const eyeR = new THREE.Mesh(eyeGeo, mats.eyeMat);
    eyeR.position.set(-0.058, 0.012, 0.156);

    const browGeo = new THREE.BoxGeometry(0.048, 0.013, 0.014);
    const browL = new THREE.Mesh(browGeo, mats.browMat);
    browL.position.set(0.058, 0.054, 0.158);
    const browR = new THREE.Mesh(browGeo, mats.browMat);
    browR.position.set(-0.058, 0.054, 0.158);
    headGroup.add(eyeL, eyeR, browL, browR);

    // Rosy Cheeks
    const blushGroup = new THREE.Group();
    const blushGeo = new THREE.CircleGeometry(0.028, 16);
    const blushL = new THREE.Mesh(blushGeo, mats.blushMat);
    blushL.position.set(0.092, -0.032, 0.148);
    blushL.rotation.y = 0.45;
    const blushR = new THREE.Mesh(blushGeo, mats.blushMat);
    blushR.position.set(-0.092, -0.032, 0.148);
    blushR.rotation.y = -0.45;
    blushGroup.add(blushL, blushR);
    headGroup.add(blushGroup);

    // Glasses (Maya & Oliver)
    const glassesGroup = new THREE.Group();
    const lensRingGeo = new THREE.TorusGeometry(0.044, 0.0055, 8, 24);
    const lensL = new THREE.Mesh(lensRingGeo, mats.glassesMat);
    lensL.position.set(0.058, 0.012, 0.172);
    const lensR = new THREE.Mesh(lensRingGeo, mats.glassesMat);
    lensR.position.set(-0.058, 0.012, 0.172);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.006, 0.006), mats.glassesMat);
    bridge.position.set(0, 0.018, 0.172);
    glassesGroup.add(lensL, lensR, bridge);
    headGroup.add(glassesGroup);

    // Mouth / Smile
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.01, 0.015), mats.browMat);
    mouth.position.set(0, -0.062, 0.156);
    headGroup.add(mouth);

    function createArm(side: 'left' | 'right'): ArmRig {
      const sign = side === 'left' ? 1 : -1;
      const shoulder = new THREE.Group();
      shoulder.position.set(sign * 0.285, 0.215, 0);
      torsoGroup.add(shoulder);

      const shoulderJoint = new THREE.Mesh(new THREE.SphereGeometry(0.058, 16, 16), mats.sleeve);
      shoulder.add(shoulderJoint);

      const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.04, 0.28, 14), mats.sleeve);
      upperArm.position.set(0, -0.14, 0);
      upperArm.castShadow = true;
      shoulder.add(upperArm);

      const elbow = new THREE.Group();
      elbow.position.set(0, -0.28, 0);
      shoulder.add(elbow);

      const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 14), mats.sleeve);
      elbow.add(elbowJoint);

      const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.032, 0.26, 14), mats.skin);
      forearm.position.set(0, -0.13, 0);
      forearm.castShadow = true;
      elbow.add(forearm);

      const wrist = new THREE.Group();
      wrist.position.set(0, -0.26, 0);
      elbow.add(wrist);

      const palm = new THREE.Mesh(new THREE.BoxGeometry(0.084, 0.095, 0.028), mats.skin);
      palm.position.set(0, -0.05, 0);
      palm.castShadow = true;
      wrist.add(palm);

      function makeFinger(xOff: number, yOff: number, len1: number, len2: number, isThumb = false): FingerRig {
        const base = new THREE.Group();
        base.position.set(xOff, yOff, 0);
        if (isThumb) {
          base.rotation.z = sign * -0.55;
        }
        wrist.add(base);

        const seg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.0085, len1, 8), mats.skin);
        seg1.position.set(0, -len1 / 2, 0);
        base.add(seg1);

        const mid = new THREE.Group();
        mid.position.set(0, -len1, 0);
        base.add(mid);

        const seg2 = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.007, len2, 8), mats.skin);
        seg2.position.set(0, -len2 / 2, 0);
        mid.add(seg2);

        return { base, mid };
      }

      const thumb = makeFinger(-sign * 0.046, -0.035, 0.036, 0.03, true);
      const index = makeFinger(-sign * 0.028, -0.096, 0.042, 0.032);
      const middle = makeFinger(-sign * 0.007, -0.098, 0.046, 0.034);
      const ring = makeFinger(sign * 0.014, -0.096, 0.042, 0.031);
      const pinky = makeFinger(sign * 0.034, -0.092, 0.034, 0.026);

      return {
        shoulder,
        elbow,
        wrist,
        fingers: { thumb, index, middle, ring, pinky },
      };
    }

    const leftArm = createArm('left');
    const rightArm = createArm('right');

    const applyBot = (id: BotCharacterId) => {
      applyCharacterStyle(id, mats, {
        hairBun,
        longHairBack,
        glassesGroup,
        blushGroup,
        innerShirtMesh,
        buttonsGroup,
        collarMesh,
      });
    };
    applyBotRef.current = applyBot;
    applyBot(botRef.current);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let disposed = false;
    let simTime = 0;
    let lastNow = performance.now();

    const applyFingerShape = (arm: ArmRig, shape: HandShapeType, dt: number, sideSign: number) => {
      const target = HAND_SHAPE_TARGETS[shape] ?? HAND_SHAPE_TARGETS.open;
      const dampRate = 12;

      const curlFinger = (rig: FingerRig, openness: number, isThumb = false) => {
        const curl = (1 - openness) * 1.45;
        if (isThumb) {
          rig.base.rotation.x = THREE.MathUtils.damp(rig.base.rotation.x, -curl * 0.55, dampRate, dt);
          rig.base.rotation.z = THREE.MathUtils.damp(
            rig.base.rotation.z,
            sideSign * -(0.22 + openness * 0.45),
            dampRate,
            dt
          );
          rig.mid.rotation.x = THREE.MathUtils.damp(rig.mid.rotation.x, -curl * 0.6, dampRate, dt);
        } else {
          rig.base.rotation.x = THREE.MathUtils.damp(rig.base.rotation.x, -curl, dampRate, dt);
          rig.mid.rotation.x = THREE.MathUtils.damp(rig.mid.rotation.x, -curl * 0.9, dampRate, dt);
        }
      };

      curlFinger(arm.fingers.thumb, target.thumb, true);
      curlFinger(arm.fingers.index, target.index);
      curlFinger(arm.fingers.middle, target.middle);
      curlFinger(arm.fingers.ring, target.ring);
      curlFinger(arm.fingers.pinky, target.pinky);
    };

    const animateStep = () => {
      if (disposed) return;
      const now = performance.now();
      const rawDt = Math.min(0.08, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;

      const sp = speedRef.current;
      if (playingRef.current) {
        simTime += rawDt * sp;
      }

      const target = poseRef.current ?? NEUTRAL_POSE;
      const dampRate = playingRef.current ? 8.5 * Math.max(0.7, sp) : 6;
      const t = simTime;

      let modShoulderX = 0;
      let modShoulderZ = 0;
      let modElbowX = 0;
      let modWristX = 0;
      let modWristY = 0;
      let modWristZ = 0;
      let modHeadNod = 0;

      if (playingRef.current) {
        switch (target.motion) {
          case 'wave':
            modWristZ = Math.sin(t * 6.5) * 0.34;
            modShoulderZ = Math.sin(t * 6.5) * 0.08;
            break;
          case 'tap':
            modElbowX = Math.abs(Math.sin(t * 5.2)) * 0.16;
            modWristX = Math.sin(t * 5.2) * 0.18;
            break;
          case 'circle':
            modShoulderX = Math.sin(t * 4.2) * 0.12;
            modShoulderZ = Math.cos(t * 4.2) * 0.12;
            break;
          case 'push':
            modShoulderX = -Math.abs(Math.sin(t * 3.5)) * 0.22;
            modElbowX = Math.abs(Math.sin(t * 3.5)) * 0.28;
            break;
          case 'pull':
            modShoulderX = Math.sin(t * 3.5) * 0.16;
            modElbowX = -Math.abs(Math.sin(t * 3.5)) * 0.24;
            break;
          case 'arc':
            modShoulderZ = Math.sin(t * 3.4) * 0.22;
            modElbowX = Math.cos(t * 3.4) * 0.15;
            break;
          case 'nod':
            modWristX = Math.sin(t * 6.0) * 0.28;
            modHeadNod = Math.sin(t * 4.0) * 0.09;
            break;
          case 'oscillate':
            modWristY = Math.sin(t * 6.5) * 0.32;
            modElbowX = Math.cos(t * 6.5) * 0.1;
            break;
          default:
            modShoulderX = Math.sin(t * 1.8) * 0.025;
            break;
        }
      }

      leftArm.shoulder.rotation.x = THREE.MathUtils.damp(
        leftArm.shoulder.rotation.x,
        target.left.shoulder[0] + modShoulderX * 0.4,
        dampRate,
        rawDt
      );
      leftArm.shoulder.rotation.y = THREE.MathUtils.damp(
        leftArm.shoulder.rotation.y,
        target.left.shoulder[1],
        dampRate,
        rawDt
      );
      leftArm.shoulder.rotation.z = THREE.MathUtils.damp(
        leftArm.shoulder.rotation.z,
        target.left.shoulder[2],
        dampRate,
        rawDt
      );
      leftArm.elbow.rotation.x = THREE.MathUtils.damp(
        leftArm.elbow.rotation.x,
        target.left.elbow[0],
        dampRate,
        rawDt
      );
      leftArm.elbow.rotation.y = THREE.MathUtils.damp(
        leftArm.elbow.rotation.y,
        target.left.elbow[1],
        dampRate,
        rawDt
      );
      leftArm.elbow.rotation.z = THREE.MathUtils.damp(
        leftArm.elbow.rotation.z,
        target.left.elbow[2],
        dampRate,
        rawDt
      );
      leftArm.wrist.rotation.set(
        THREE.MathUtils.damp(leftArm.wrist.rotation.x, target.left.wrist[0], dampRate, rawDt),
        THREE.MathUtils.damp(leftArm.wrist.rotation.y, target.left.wrist[1], dampRate, rawDt),
        THREE.MathUtils.damp(leftArm.wrist.rotation.z, target.left.wrist[2], dampRate, rawDt)
      );
      applyFingerShape(leftArm, target.left.handShape, rawDt, 1);

      rightArm.shoulder.rotation.x = THREE.MathUtils.damp(
        rightArm.shoulder.rotation.x,
        target.right.shoulder[0] + modShoulderX,
        dampRate,
        rawDt
      );
      rightArm.shoulder.rotation.y = THREE.MathUtils.damp(
        rightArm.shoulder.rotation.y,
        target.right.shoulder[1],
        dampRate,
        rawDt
      );
      rightArm.shoulder.rotation.z = THREE.MathUtils.damp(
        rightArm.shoulder.rotation.z,
        target.right.shoulder[2] + modShoulderZ,
        dampRate,
        rawDt
      );
      rightArm.elbow.rotation.x = THREE.MathUtils.damp(
        rightArm.elbow.rotation.x,
        target.right.elbow[0] + modElbowX,
        dampRate,
        rawDt
      );
      rightArm.elbow.rotation.y = THREE.MathUtils.damp(
        rightArm.elbow.rotation.y,
        target.right.elbow[1],
        dampRate,
        rawDt
      );
      rightArm.elbow.rotation.z = THREE.MathUtils.damp(
        rightArm.elbow.rotation.z,
        target.right.elbow[2],
        dampRate,
        rawDt
      );
      rightArm.wrist.rotation.set(
        THREE.MathUtils.damp(rightArm.wrist.rotation.x, target.right.wrist[0] + modWristX, dampRate, rawDt),
        THREE.MathUtils.damp(rightArm.wrist.rotation.y, target.right.wrist[1] + modWristY, dampRate, rawDt),
        THREE.MathUtils.damp(rightArm.wrist.rotation.z, target.right.wrist[2] + modWristZ, dampRate, rawDt)
      );
      applyFingerShape(rightArm, target.right.handShape, rawDt, -1);

      torsoGroup.rotation.x = THREE.MathUtils.damp(torsoGroup.rotation.x, target.torsoLean, 6, rawDt);
      torsoGroup.position.y = 0.92 + Math.sin(now * 0.0022) * 0.008;

      headGroup.rotation.z = THREE.MathUtils.damp(headGroup.rotation.z, target.headTilt, 7, rawDt);
      headGroup.rotation.x = THREE.MathUtils.damp(
        headGroup.rotation.x,
        target.headNod + modHeadNod,
        7,
        rawDt
      );

      const browY =
        target.expression === 'question'
          ? 0.064
          : target.expression === 'smile'
          ? 0.058
          : target.expression === 'concerned'
          ? 0.046
          : 0.054;
      const browRot =
        target.expression === 'question' || target.expression === 'concerned' ? 0.18 : 0;

      browL.position.y = THREE.MathUtils.damp(browL.position.y, browY, 8, rawDt);
      browR.position.y = THREE.MathUtils.damp(browR.position.y, browY, 8, rawDt);
      browL.rotation.z = THREE.MathUtils.damp(browL.rotation.z, -browRot, 8, rawDt);
      browR.rotation.z = THREE.MathUtils.damp(browR.rotation.z, browRot, 8, rawDt);

      const mouthScaleX = target.expression === 'smile' ? 1.25 : target.expression === 'concerned' ? 0.78 : 1;
      mouth.scale.x = THREE.MathUtils.damp(mouth.scale.x, mouthScaleX, 8, rawDt);

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(animateStep);
      } else {
        frameId = requestAnimationFrame(animateStep);
      }
    };

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    animateStep();

    const handleResize = () => {
      if (!container || disposed) return;
      const w = Math.max(200, container.clientWidth);
      const h = Math.max(200, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    const onContextRestored = () => {
      setWebglFailed(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      shadowTex.dispose();
      ringGeo.dispose();
      Object.values(mats).forEach((m) => m.dispose());
      renderer.dispose();
    };
  }, []);

  const bot = BOT_CHARACTERS[activeBot] ?? BOT_CHARACTERS.kai;

  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl border border-slate-800 bg-[#090F24] ${
        compact ? 'h-[300px]' : 'h-[390px] sm:h-[440px]'
      }`}
    >
      {!webglFailed ? (
        <div ref={mountRef} className="h-full w-full" aria-label={`3D signing character ${bot.name}`} />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center">
          <img
            src={bot.portraitUrl}
            alt={`${bot.name} signing character`}
            referrerPolicy="no-referrer"
            className="h-32 w-32 rounded-xl border border-slate-700 object-cover object-top"
          />
          <p className="text-sm text-slate-300">
            WebGL 3D rendering is paused in this browser. Showing character preview for {bot.name}.
          </p>
        </div>
      )}

      {/* Top-Left Character Badge */}
      <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-2 rounded-lg border border-slate-700/80 bg-[#070B18]/90 px-2.5 py-1.5 text-xs">
          <img
            src={bot.portraitUrl}
            alt={bot.name}
            referrerPolicy="no-referrer"
            className="h-6 w-6 rounded object-cover object-top"
          />
          <span className="font-semibold text-white">{bot.name}</span>
          <span className="text-slate-400">·</span>
          <span className="text-slate-300">{bot.title}</span>
        </div>
      </div>

      {/* Top-Right Active Sign / Fingerspell Indicator */}
      {showGlossOverlay && activeToken && (
        <div className="pointer-events-none absolute top-3 right-3 rounded-lg border border-slate-700/80 bg-[#070B18]/90 px-3 py-1.5 text-right">
          <div className="text-[11px] font-medium text-slate-400">
            {isFingerspelling ? 'Fingerspelling Fallback' : 'Verified Sign Gloss'}
          </div>
          <div
            className={`font-mono text-sm font-semibold ${
              isFingerspelling ? 'text-amber-300' : 'text-blue-300'
            }`}
          >
            {activeToken}
          </div>
        </div>
      )}

      {/* Bottom Synchronized Captions & Non-Manual Cue */}
      {(caption || nonManualCue) && (
        <div className="pointer-events-none absolute inset-x-3 bottom-3 flex flex-col gap-1.5">
          {nonManualCue && (
            <div className="self-start rounded-md border border-slate-700/80 bg-[#070B18]/90 px-2.5 py-1 text-xs text-slate-300">
              Non-manual cue: {nonManualCue}
            </div>
          )}
          {caption && (
            <div
              className={`rounded-lg border px-3.5 py-2 text-sm leading-snug ${
                highContrastCaptions
                  ? 'border-blue-500/40 bg-[#050814]/95 font-medium text-white'
                  : 'border-slate-700/80 bg-[#0B1226]/90 text-slate-100'
              }`}
            >
              {caption}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
