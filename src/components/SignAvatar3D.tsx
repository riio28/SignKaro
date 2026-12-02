import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { PRIMARY_BOT } from '../signLanguages/characters';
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
  tip: THREE.Group;
}

interface ArmRig {
  shoulder: THREE.Group;
  elbow: THREE.Group;
  wrist: THREE.Group;
  fingers: Record<'thumb' | 'index' | 'middle' | 'ring' | 'pinky', FingerRig>;
}

const FINGER_SPLAY_PRESETS: Partial<
  Record<HandShapeType, [number, number, number, number]>
> = {
  open: [0.18, 0.06, -0.06, -0.18],
  flat: [0.025, 0.006, -0.006, -0.025],
  peace: [0.19, -0.15, -0.02, -0.04],
  ily: [0.16, 0.0, 0.0, -0.24],
  ok: [0.06, 0.1, 0.0, -0.12],
  lShape: [0.09, 0.0, 0.0, -0.04],
  cup: [0.07, 0.025, -0.025, -0.07],
  cShape: [0.06, 0.02, -0.02, -0.06],
  claw: [0.14, 0.05, -0.05, -0.14],
};

function buildRadialShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 128);
  grad.addColorStop(0, 'rgba(38, 32, 36, 0.14)');
  grad.addColorStop(0.55, 'rgba(38, 32, 36, 0.05)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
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

export const SignAvatar3D: React.FC<SignAvatar3DProps> = ({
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
  const playingRef = useRef<boolean>(isPlaying);
  const speedRef = useRef<number>(speed);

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
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.setPixelRatio(isSoftwareGl ? 1.25 : Math.min(window.devicePixelRatio, 2));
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

    // Pure Crisp White Studio Stage for Maximum Sign & Feature Contrast
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#ffffff');

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Framed waist-up signing portrait so Maya's face, eyes, brows, hair bun & fingers fill the stage cleanly
    const camera = new THREE.PerspectiveCamera(34, initW / initH, 0.1, 30);
    camera.position.set(0, 1.21, 2.32);
    camera.lookAt(0, 1.15, 0);

    // Studio 3-Point + Soft Hemisphere Lighting tuned for crisp contrast on pure white
    const hemi = new THREE.HemisphereLight('#ffffff', '#ded7d3', 0.92);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fff8f0', 1.48);
    keyLight.position.set(1.85, 2.8, 3.1);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 10;
    keyLight.shadow.camera.left = -1.2;
    keyLight.shadow.camera.right = 1.2;
    keyLight.shadow.camera.top = 1.4;
    keyLight.shadow.camera.bottom = -1.0;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    // Subtle cool-neutral fill from viewer-left to sculpt finger separation & facial cheeks
    const fillLight = new THREE.DirectionalLight('#eef2f8', 0.62);
    fillLight.position.set(-2.1, 1.5, 2.1);
    scene.add(fillLight);

    // Crisp rim light from behind to separate auburn hair & dark jacket cleanly from white background
    const rimLight = new THREE.DirectionalLight('#fff2e8', 0.72);
    rimLight.position.set(-1.3, 2.2, -2.4);
    scene.add(rimLight);

    // Subtle Ground Contact Shadow
    const stageGroup = new THREE.Group();
    const shadowTex = buildRadialShadowTexture();
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 2.2),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.55,
      })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.5;
    stageGroup.add(shadowPlane);
    scene.add(stageGroup);

    // High-Contrast Sculpted Materials for Maya
    const mats = {
      skin: new THREE.MeshPhysicalMaterial({
        color: '#eeb292',
        roughness: 0.5,
        clearcoat: 0.06,
        clearcoatRoughness: 0.7,
      }),
      skinShadow: new THREE.MeshPhysicalMaterial({
        color: '#da9877',
        roughness: 0.58,
      }),
      nail: new THREE.MeshPhysicalMaterial({
        color: '#fae4dc',
        roughness: 0.25,
        clearcoat: 0.45,
      }),
      // Darker tailored charcoal-espresso jacket for crisp contrast against both white background and Maya's hands
      jacket: new THREE.MeshPhysicalMaterial({
        color: '#2c242a',
        roughness: 0.74,
        sheen: 0.32,
        sheenColor: new THREE.Color('#6a5865'),
      }),
      jacketTrim: new THREE.MeshStandardMaterial({
        color: '#b8863c',
        roughness: 0.34,
        metalness: 0.55,
      }),
      // Muted warm plum-slate knit turtleneck so fingers crossing the chest remain clearly readable
      turtleneck: new THREE.MeshPhysicalMaterial({
        color: '#5b4e54',
        roughness: 0.84,
        sheen: 0.22,
        sheenColor: new THREE.Color('#8c7a82'),
      }),
      hair: new THREE.MeshPhysicalMaterial({
        color: '#8c4023',
        roughness: 0.4,
        clearcoat: 0.2,
        clearcoatRoughness: 0.38,
      }),
      glassesFrame: new THREE.MeshStandardMaterial({
        color: '#281d19',
        roughness: 0.26,
        metalness: 0.42,
      }),
      glassesLens: new THREE.MeshPhysicalMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.08,
        roughness: 0.05,
        metalness: 0.05,
      }),
      sclera: new THREE.MeshPhysicalMaterial({
        color: '#ffffff',
        roughness: 0.14,
        clearcoat: 0.35,
      }),
      iris: new THREE.MeshStandardMaterial({
        color: '#4c210e',
        roughness: 0.22,
      }),
      irisRing: new THREE.MeshStandardMaterial({
        color: '#271006',
        roughness: 0.25,
      }),
      pupil: new THREE.MeshStandardMaterial({
        color: '#0e0705',
        roughness: 0.1,
      }),
      catchlight: new THREE.MeshBasicMaterial({
        color: '#ffffff',
      }),
      lash: new THREE.MeshStandardMaterial({
        color: '#22130e',
        roughness: 0.45,
      }),
      brow: new THREE.MeshStandardMaterial({
        color: '#572210',
        roughness: 0.5,
      }),
      lips: new THREE.MeshStandardMaterial({
        color: '#c46367',
        roughness: 0.38,
      }),
      blush: new THREE.MeshBasicMaterial({
        color: '#ec7c8b',
        transparent: true,
        opacity: 0.28,
      }),
    };

    const disposables: Array<{ dispose: () => void }> = [
      shadowTex,
      ...Object.values(mats),
    ];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      disposables.push(g);
      return g;
    };

    // ==================== MAYA SCULPTED HUMAN UPPER-BODY RIG ====================
    const avatarRoot = new THREE.Group();
    scene.add(avatarRoot);

    const torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 0.9, 0);
    avatarRoot.add(torsoGroup);

    // Sculpted Feminine Upper-Body Torso Lathe (natural waist taper, contoured ribcage, sloped shoulders)
    const torsoPoints = [
      new THREE.Vector2(0.0, -0.34),
      new THREE.Vector2(0.158, -0.33),
      new THREE.Vector2(0.148, -0.18), // Natural tailored waist
      new THREE.Vector2(0.185, -0.02),
      new THREE.Vector2(0.214, 0.11), // Natural chest/shoulder contour
      new THREE.Vector2(0.195, 0.21), // Sloped shoulder transition
      new THREE.Vector2(0.105, 0.275), // Trapezius slope into neck
      new THREE.Vector2(0.0, 0.285),
    ];
    const torsoGeo = trackGeo(new THREE.LatheGeometry(torsoPoints, 48));
    const jacketMesh = new THREE.Mesh(torsoGeo, mats.jacket);
    jacketMesh.scale.set(1.14, 1, 0.74);
    jacketMesh.castShadow = true;
    jacketMesh.receiveShadow = true;
    torsoGroup.add(jacketMesh);

    // Soft Ribbed Turtleneck Front Panel
    const knitInsertGeo = trackGeo(new THREE.CapsuleGeometry(0.068, 0.28, 16, 28));
    const knitInsert = new THREE.Mesh(knitInsertGeo, mats.turtleneck);
    knitInsert.scale.set(1.06, 1, 0.62);
    knitInsert.position.set(0, 0.04, 0.108);
    knitInsert.receiveShadow = true;
    torsoGroup.add(knitInsert);

    // Sculpted Folded Jacket Collar Wings & Front Zipper Opening (matching Maya's portrait)
    const makeCollarAndLapel = (side: 1 | -1) => {
      // Folded stand-up collar wing flanking turtleneck
      const collarCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.088, 0.292, -0.025),
        new THREE.Vector3(side * 0.118, 0.285, 0.068),
        new THREE.Vector3(side * 0.145, 0.228, 0.128),
        new THREE.Vector3(side * 0.072, 0.125, 0.156),
      ]);
      const collarWing = new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(collarCurve, 24, 0.024, 14, false)),
        mats.jacket
      );
      collarWing.scale.set(1.0, 1.0, 0.75);
      collarWing.castShadow = true;
      torsoGroup.add(collarWing);

      // Vertical tailored jacket edge + subtle warm gold zipper line
      const frontEdgeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.072, 0.135, 0.15),
        new THREE.Vector3(side * 0.058, 0.0, 0.16),
        new THREE.Vector3(side * 0.056, -0.18, 0.145),
        new THREE.Vector3(side * 0.062, -0.32, 0.128),
      ]);
      const frontEdge = new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(frontEdgeCurve, 20, 0.019, 12, false)),
        mats.jacket
      );
      frontEdge.castShadow = true;
      torsoGroup.add(frontEdge);

      const zipTrim = new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(frontEdgeCurve, 20, 0.0042, 8, false)),
        mats.jacketTrim
      );
      zipTrim.position.set(-side * 0.015, 0, 0.011);
      torsoGroup.add(zipTrim);
    };
    makeCollarAndLapel(1);
    makeCollarAndLapel(-1);

    // Turtleneck Neck Tube + Ribbed Folded Rim
    const collarGeo = trackGeo(new THREE.CylinderGeometry(0.076, 0.094, 0.135, 36));
    const collar = new THREE.Mesh(collarGeo, mats.turtleneck);
    collar.position.set(0, 0.305, 0.008);
    torsoGroup.add(collar);

    const collarRimGeo = trackGeo(new THREE.TorusGeometry(0.076, 0.021, 18, 40));
    const collarRim = new THREE.Mesh(collarRimGeo, mats.turtleneck);
    collarRim.rotation.x = Math.PI / 2;
    collarRim.position.set(0, 0.362, 0.008);
    torsoGroup.add(collarRim);

    // Graceful Slender Neck
    const neckGeo = trackGeo(new THREE.CylinderGeometry(0.054, 0.066, 0.125, 28));
    const neck = new THREE.Mesh(neckGeo, mats.skin);
    neck.position.set(0, 0.388, 0.01);
    torsoGroup.add(neck);

    // ==================== HEAD & PROMINENT MAYA FEATURES ====================
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.542, 0.016);
    torsoGroup.add(headGroup);

    // Sculpted Heart-Shaped Cranium + Soft Cheeks + Tapered Chin
    const craniumGeo = trackGeo(new THREE.SphereGeometry(0.172, 48, 48));
    const cranium = new THREE.Mesh(craniumGeo, mats.skin);
    cranium.scale.set(0.98, 1.0, 0.94);
    cranium.castShadow = true;
    headGroup.add(cranium);

    // Soft contoured cheeks & gentle tapered chin (avoids robotic spherical head)
    const chinContour = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.118, 36, 36)),
      mats.skin
    );
    chinContour.scale.set(0.95, 0.88, 0.88);
    chinContour.position.set(0, -0.062, 0.024);
    headGroup.add(chinContour);

    // Cute Rounded Button Nose (matching Maya's illustration)
    const noseBridge = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.014, 0.024, 10, 16)),
      mats.skin
    );
    noseBridge.rotation.x = -0.35;
    noseBridge.position.set(0, -0.006, 0.158);
    const noseTip = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.022, 20, 20)),
      mats.skin
    );
    noseTip.scale.set(1.04, 0.88, 1.08);
    noseTip.position.set(0, -0.022, 0.172);
    headGroup.add(noseBridge, noseTip);

    // Sculpted Ears
    const earGeo = trackGeo(new THREE.SphereGeometry(0.034, 20, 20));
    const earL = new THREE.Mesh(earGeo, mats.skin);
    earL.scale.set(0.55, 1.08, 0.72);
    earL.position.set(0.168, -0.01, -0.008);
    const earR = new THREE.Mesh(earGeo, mats.skin);
    earR.scale.set(0.55, 1.08, 0.72);
    earR.position.set(-0.168, -0.01, -0.008);
    headGroup.add(earL, earR);

    // Sculpted Auburn Hair Cap + Swept Bangs + Framing Tendrils + Coiled Top Bun
    const hairCapGeo = trackGeo(
      new THREE.SphereGeometry(0.184, 44, 36, 0, Math.PI * 2, 0, Math.PI * 0.6)
    );
    const hairCap = new THREE.Mesh(hairCapGeo, mats.hair);
    hairCap.rotation.x = -0.24;
    hairCap.position.set(0, 0.025, -0.012);
    hairCap.castShadow = true;
    headGroup.add(hairCap);

    // Back hair volume wrap
    const backHair = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.174, 32, 28)),
      mats.hair
    );
    backHair.scale.set(0.98, 0.96, 0.86);
    backHair.position.set(0, 0.005, -0.036);
    headGroup.add(backHair);

    // Swept Curved Bangs (matching Maya's side-part sweep & flared tip on viewer-left)
    const rightSweepCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.052, 0.16, 0.095),
      new THREE.Vector3(-0.045, 0.14, 0.145),
      new THREE.Vector3(-0.14, 0.092, 0.132),
      new THREE.Vector3(-0.19, 0.034, 0.068),
      new THREE.Vector3(-0.214, 0.028, 0.048), // Subtle outward flick like Maya's portrait!
    ]);
    const rightSweep = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(rightSweepCurve, 32, 0.031, 16, false)),
      mats.hair
    );
    rightSweep.castShadow = true;
    headGroup.add(rightSweep);

    const leftSweepCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.04, 0.162, 0.092),
      new THREE.Vector3(0.118, 0.136, 0.128),
      new THREE.Vector3(0.168, 0.078, 0.082),
      new THREE.Vector3(0.174, 0.016, 0.022),
    ]);
    const leftSweep = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(leftSweepCurve, 26, 0.027, 14, false)),
      mats.hair
    );
    leftSweep.castShadow = true;
    headGroup.add(leftSweep);

    // Iconic Wavy Framing Side Curls in front of ears
    const makeSideCurl = (side: 1 | -1) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.164, 0.022, 0.042),
        new THREE.Vector3(side * 0.158, -0.045, 0.064),
        new THREE.Vector3(side * 0.142, -0.105, 0.056),
        new THREE.Vector3(side * 0.162, -0.162, 0.042),
        new THREE.Vector3(side * 0.174, -0.195, 0.03),
      ]);
      const mesh = new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(curve, 24, 0.0115, 12, false)),
        mats.hair
      );
      mesh.castShadow = true;
      headGroup.add(mesh);
    };
    makeSideCurl(1);
    makeSideCurl(-1);

    // Coiled Top Hair Bun (matching Maya's layered bun)
    const bunCore = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.082, 30, 30)), mats.hair);
    bunCore.scale.set(1.12, 0.86, 1.0);
    bunCore.position.set(0, 0.232, -0.024);
    bunCore.castShadow = true;
    const bunWrap = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.064, 0.026, 18, 40)),
      mats.hair
    );
    bunWrap.rotation.x = Math.PI / 2 + 0.14;
    bunWrap.position.set(0, 0.215, -0.024);
    const bunTopCoil = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.042, 0.02, 16, 32)),
      mats.hair
    );
    bunTopCoil.rotation.x = Math.PI / 2 - 0.1;
    bunTopCoil.position.set(0.016, 0.246, -0.018);
    headGroup.add(bunCore, bunWrap, bunTopCoil);

    // ==================== BIG SOULFUL EYES + EYELASHES + BLINKING ====================
    const createEye = (side: 1 | -1) => {
      const socket = new THREE.Group();
      socket.position.set(side * 0.058, 0.012, 0.142);

      // Larger bright sclera matching Maya's big expressive eyes
      const sclera = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.0375, 28, 28)),
        mats.sclera
      );
      sclera.scale.set(1.04, 1.05, 0.72);
      socket.add(sclera);

      const gazeGroup = new THREE.Group();
      socket.add(gazeGroup);

      const iris = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.024, 24, 24)),
        mats.iris
      );
      iris.scale.set(1, 1.03, 0.42);
      iris.position.set(0, 0, 0.0215);
      gazeGroup.add(iris);

      const irisRing = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.0225, 0.0022, 10, 32)),
        mats.irisRing
      );
      irisRing.position.set(0, 0, 0.0245);
      gazeGroup.add(irisRing);

      const pupil = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.0145, 20, 20)),
        mats.pupil
      );
      pupil.scale.set(1, 1, 0.42);
      pupil.position.set(0, 0, 0.0258);
      gazeGroup.add(pupil);

      // Dual Glossy Pixar-Style Catchlights
      const catchMain = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.0052, 12, 12)),
        mats.catchlight
      );
      catchMain.position.set(0.0082, 0.0088, 0.0295);
      const catchPin = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.0024, 10, 10)),
        mats.catchlight
      );
      catchPin.position.set(-0.007, -0.0075, 0.029);
      gazeGroup.add(catchMain, catchPin);

      // Blinking Eyelid + Prominent Curved Upper Eyelash Arc
      const eyelidPivot = new THREE.Group();
      const lidGeo = trackGeo(
        new THREE.SphereGeometry(0.04, 24, 20, 0, Math.PI * 2, 0, Math.PI * 0.5)
      );
      const eyelid = new THREE.Mesh(lidGeo, mats.skin);
      eyelid.scale.set(1.06, 1.07, 0.78);
      eyelidPivot.add(eyelid);

      // Prominent sculpted lash band along the lower rim of the upper eyelid
      const lashCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-side * 0.032, -0.004, 0.014),
        new THREE.Vector3(-side * 0.012, 0.004, 0.03),
        new THREE.Vector3(side * 0.016, 0.005, 0.029),
        new THREE.Vector3(side * 0.037, -0.002, 0.013),
        new THREE.Vector3(side * 0.044, 0.004, 0.004), // Gentle outer lash wing
      ]);
      const lashMesh = new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(lashCurve, 20, 0.0044, 10, false)),
        mats.lash
      );
      eyelidPivot.add(lashMesh);

      eyelidPivot.rotation.x = -0.82; // Wide bright resting eye opening
      socket.add(eyelidPivot);

      headGroup.add(socket);
      return { gazeGroup, eyelidPivot };
    };

    const leftEye = createEye(1);
    const rightEye = createEye(-1);

    // Prominent Arched Eyebrows positioned cleanly ABOVE the round glasses rims
    const makeBrow = (side: 1 | -1) => {
      const browPivot = new THREE.Group();
      browPivot.position.set(side * 0.058, 0.074, 0.148);
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(-side * 0.032, -0.006, -0.004),
        new THREE.Vector3(0, 0.01, 0.01),
        new THREE.Vector3(side * 0.033, -0.007, -0.008)
      );
      const mesh = new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(curve, 20, 0.0082, 12, false)),
        mats.brow
      );
      mesh.scale.set(1.0, 0.85, 0.72);
      browPivot.add(mesh);
      headGroup.add(browPivot);
      return browPivot;
    };
    const browL = makeBrow(1);
    const browR = makeBrow(-1);

    // Soft Rosy Cheeks
    const blushGeo = trackGeo(new THREE.CircleGeometry(0.03, 28));
    const blushL = new THREE.Mesh(blushGeo, mats.blush);
    blushL.position.set(0.095, -0.032, 0.135);
    blushL.rotation.y = 0.5;
    const blushR = new THREE.Mesh(blushGeo, mats.blush);
    blushR.position.set(-0.095, -0.032, 0.135);
    blushR.rotation.y = -0.5;
    headGroup.add(blushL, blushR);

    // Round Tortoise-Espresso Glasses (cleanly framing eyes without hiding eyebrows)
    const glassesGroup = new THREE.Group();
    const rimGeo = trackGeo(new THREE.TorusGeometry(0.047, 0.004, 16, 48));
    const lensGeo = trackGeo(new THREE.CircleGeometry(0.045, 36));

    const rimL = new THREE.Mesh(rimGeo, mats.glassesFrame);
    rimL.position.set(0.058, 0.011, 0.178);
    const lensL = new THREE.Mesh(lensGeo, mats.glassesLens);
    lensL.position.set(0.058, 0.011, 0.177);

    const rimR = new THREE.Mesh(rimGeo, mats.glassesFrame);
    rimR.position.set(-0.058, 0.011, 0.178);
    const lensR = new THREE.Mesh(lensGeo, mats.glassesLens);
    lensR.position.set(-0.058, 0.011, 0.177);

    const bridgeCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.014, 0.016, 0.178),
      new THREE.Vector3(0, 0.023, 0.184),
      new THREE.Vector3(0.014, 0.016, 0.178)
    );
    const bridge = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(bridgeCurve, 12, 0.0036, 8, false)),
      mats.glassesFrame
    );

    const makeTemple = (side: 1 | -1) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.104, 0.014, 0.174),
        new THREE.Vector3(side * 0.158, 0.014, 0.088),
        new THREE.Vector3(side * 0.168, 0.002, -0.012),
      ]);
      return new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(curve, 16, 0.0032, 8, false)),
        mats.glassesFrame
      );
    };
    glassesGroup.add(rimL, lensL, rimR, lensR, bridge, makeTemple(1), makeTemple(-1));
    headGroup.add(glassesGroup);

    // Sculpted Warm Smile & Subtle Lower Lip
    const mouthPivot = new THREE.Group();
    mouthPivot.position.set(0, -0.068, 0.148);
    const mouthCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.03, 0.007, -0.005),
      new THREE.Vector3(0, -0.008, 0.011),
      new THREE.Vector3(0.03, 0.007, -0.005)
    );
    const mouthMesh = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(mouthCurve, 22, 0.0052, 10, false)),
      mats.lips
    );
    const lowerLip = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.013, 14, 14)),
      mats.lips
    );
    lowerLip.scale.set(1.25, 0.42, 0.55);
    lowerLip.position.set(0, -0.008, 0.004);
    mouthPivot.add(mouthMesh, lowerLip);
    headGroup.add(mouthPivot);

    // ==================== ARTICULATED HUMAN ARMS & SCULPTED HANDS ====================
    function createArm(side: 'left' | 'right'): ArmRig {
      const sign = side === 'left' ? 1 : -1;
      const shoulder = new THREE.Group();
      shoulder.position.set(sign * 0.228, 0.195, 0.0);
      torsoGroup.add(shoulder);

      // Smoothly tucked shoulder cap matching sloped torso silhouette
      const shoulderCap = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.056, 24, 24)),
        mats.jacket
      );
      shoulderCap.scale.set(0.94, 1.0, 0.86);
      shoulderCap.castShadow = true;
      shoulder.add(shoulderCap);

      // Tailored Dark Sleeve Upper Arm (gently tapered toward elbow)
      const upperArm = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.044, 0.037, 0.25, 24)),
        mats.jacket
      );
      upperArm.position.set(0, -0.132, 0);
      upperArm.castShadow = true;
      upperArm.receiveShadow = true;
      shoulder.add(upperArm);

      const elbow = new THREE.Group();
      elbow.position.set(0, -0.262, 0);
      shoulder.add(elbow);

      // Soft Sleeve Elbow + Rolled Cuff
      const elbowSmooth = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.038, 22, 22)),
        mats.jacket
      );
      elbow.add(elbowSmooth);

      const cuff = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.035, 0.011, 14, 28)),
        mats.jacket
      );
      cuff.rotation.x = Math.PI / 2;
      cuff.position.set(0, -0.016, 0);
      elbow.add(cuff);

      // Tapered Human Forearm (muscle fullness below elbow tapering smoothly to slender wrist)
      const forearm = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.034, 0.023, 0.236, 24)),
        mats.skin
      );
      forearm.position.set(0, -0.125, 0);
      forearm.castShadow = true;
      forearm.receiveShadow = true;
      elbow.add(forearm);

      const wrist = new THREE.Group();
      wrist.position.set(0, -0.242, 0);
      wrist.scale.setScalar(1.16); // Clear signing hand presence
      elbow.add(wrist);

      // Seamless Wrist Heel Transition
      const wristBridge = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.024, 18, 18)),
        mats.skin
      );
      wristBridge.scale.set(1.18, 0.82, 0.72);
      wrist.add(wristBridge);

      // Sculpted Organic Human Palm (beveled ExtrudeGeometry with anatomical knuckle slope & thumb web)
      const palmShape = new THREE.Shape();
      palmShape.moveTo(-sign * 0.022, 0.0);
      palmShape.quadraticCurveTo(-sign * 0.036, -0.042, -sign * 0.038, -0.088); // Pinky heel
      palmShape.quadraticCurveTo(-sign * 0.016, -0.102, sign * 0.012, -0.102); // Knuckle arch
      palmShape.quadraticCurveTo(sign * 0.036, -0.10, sign * 0.041, -0.082); // Index knuckle
      palmShape.quadraticCurveTo(sign * 0.046, -0.046, sign * 0.039, -0.024); // Thumb web saddle
      palmShape.quadraticCurveTo(sign * 0.028, -0.004, sign * 0.022, 0.0);
      palmShape.closePath();

      const palmGeo = trackGeo(
        new THREE.ExtrudeGeometry(palmShape, {
          depth: 0.014,
          bevelEnabled: true,
          bevelThickness: 0.008,
          bevelSize: 0.006,
          bevelSegments: 5,
          curveSegments: 16,
        })
      );
      palmGeo.translate(0, 0, -0.007);
      const palmMesh = new THREE.Mesh(palmGeo, mats.skin);
      palmMesh.castShadow = true;
      palmMesh.receiveShadow = true;
      wrist.add(palmMesh);

      // Fleshy Palmar Muscle Cushions (Thenar under thumb + Hypothenar along pinky edge)
      const thenarPad = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.024, 18, 18)),
        mats.skin
      );
      thenarPad.scale.set(0.88, 1.32, 0.62);
      thenarPad.position.set(sign * 0.024, -0.046, 0.008);
      wrist.add(thenarPad);

      const hypothenarPad = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.019, 16, 16)),
        mats.skin
      );
      hypothenarPad.scale.set(0.75, 1.45, 0.56);
      hypothenarPad.position.set(-sign * 0.024, -0.052, 0.006);
      wrist.add(hypothenarPad);

      // Subtle Human Palm Hollow & Natural Palm Lines (so lifted open palm reads unmistakably)
      const palmHollow = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.022, 16, 16)),
        mats.skinShadow
      );
      palmHollow.scale.set(1.0, 1.15, 0.22);
      palmHollow.position.set(-sign * 0.002, -0.058, 0.012);
      wrist.add(palmHollow);

      const palmLineCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sign * 0.022, -0.068, 0.016),
        new THREE.Vector3(sign * 0.004, -0.062, 0.0165),
        new THREE.Vector3(-sign * 0.026, -0.072, 0.015),
      ]);
      const palmLine = new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(palmLineCurve, 14, 0.0014, 6, false)),
        mats.skinShadow
      );
      wrist.add(palmLine);

      // Soft Thumb-Web Fold
      const thumbWeb = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.014, 14, 14)),
        mats.skin
      );
      thumbWeb.scale.set(1.15, 0.9, 0.68);
      thumbWeb.position.set(sign * 0.036, -0.054, 0.005);
      wrist.add(thumbWeb);

      function makeFinger(
        xOff: number,
        yOff: number,
        zOff: number,
        len1: number,
        len2: number,
        len3: number,
        radius: number,
        isThumb = false
      ): FingerRig {
        const base = new THREE.Group();
        base.position.set(xOff, yOff, zOff);
        wrist.add(base);

        // Flush knuckle blend (matches cylinder radius so zero robot spheres protrude)
        const mcpBlend = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(radius * 0.99, 14, 14)),
          mats.skin
        );
        base.add(mcpBlend);

        // Proximal phalanx (smooth human taper)
        const rMid = radius * 0.91;
        const seg1 = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(radius, rMid, len1, 16)),
          mats.skin
        );
        seg1.position.set(0, -len1 / 2, 0);
        seg1.castShadow = true;
        seg1.receiveShadow = true;
        base.add(seg1);

        const mid = new THREE.Group();
        mid.position.set(0, -len1, 0);
        base.add(mid);

        const pipBlend = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(rMid * 0.99, 14, 14)),
          mats.skin
        );
        mid.add(pipBlend);

        // Subtle palmar skin crease at PIP joint
        const pipCrease = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(rMid * 0.88, 0.0012, 6, 14, Math.PI)),
          mats.skinShadow
        );
        pipCrease.position.set(0, 0, rMid * 0.28);
        mid.add(pipCrease);

        // Middle phalanx
        const rDist = radius * 0.82;
        const seg2 = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(rMid, rDist, len2, 16)),
          mats.skin
        );
        seg2.position.set(0, -len2 / 2, 0);
        seg2.castShadow = true;
        seg2.receiveShadow = true;
        mid.add(seg2);

        const tip = new THREE.Group();
        tip.position.set(0, -len2, 0);
        mid.add(tip);

        const dipBlend = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(rDist * 0.99, 12, 12)),
          mats.skin
        );
        tip.add(dipBlend);

        // Distal phalanx + soft rounded fingertip pad
        const rTip = radius * 0.72;
        const seg3 = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(rDist, rTip, len3 * 0.82, 16)),
          mats.skin
        );
        seg3.position.set(0, -(len3 * 0.82) / 2, 0);
        seg3.castShadow = true;
        tip.add(seg3);

        const tipPad = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(rTip, 14, 14)),
          mats.skin
        );
        tipPad.scale.set(1.0, 1.15, 0.92);
        tipPad.position.set(0, -len3 * 0.84, 0);
        tipPad.castShadow = true;
        tip.add(tipPad);

        // Delicate sculpted fingernail on dorsal (-Z) fingertip
        const nail = new THREE.Mesh(
          trackGeo(new THREE.CapsuleGeometry(rTip * 0.68, len3 * 0.3, 6, 12)),
          mats.nail
        );
        nail.scale.set(1.0, 1.0, 0.3);
        nail.position.set(0, -len3 * 0.64, -rDist * 0.76);
        tip.add(nail);

        if (isThumb) {
          base.rotation.z = sign * 0.52;
        }

        return { base, mid, tip };
      }

      // Natural human knuckle arch (index -> middle -> ring -> pinky) + opposable thumb
      const thumb = makeFinger(sign * 0.044, -0.044, 0.012, 0.032, 0.026, 0.022, 0.0108, true);
      const index = makeFinger(sign * 0.03, -0.099, 0.002, 0.038, 0.027, 0.021, 0.0094);
      const middle = makeFinger(sign * 0.009, -0.103, 0.003, 0.043, 0.03, 0.022, 0.0097);
      const ring = makeFinger(-sign * 0.013, -0.1, 0.002, 0.038, 0.027, 0.021, 0.0091);
      const pinky = makeFinger(-sign * 0.033, -0.094, -0.001, 0.03, 0.022, 0.018, 0.0082);

      return {
        shoulder,
        elbow,
        wrist,
        fingers: { thumb, index, middle, ring, pinky },
      };
    }

    const leftArm = createArm('left');
    const rightArm = createArm('right');

    // Initialize arms cleanly in Maya's natural resting signer posture (no robotic zero-pose drop)
    leftArm.shoulder.rotation.set(...NEUTRAL_POSE.left.shoulder);
    leftArm.elbow.rotation.set(...NEUTRAL_POSE.left.elbow);
    leftArm.wrist.rotation.set(...NEUTRAL_POSE.left.wrist);
    rightArm.shoulder.rotation.set(...NEUTRAL_POSE.right.shoulder);
    rightArm.elbow.rotation.set(...NEUTRAL_POSE.right.elbow);
    rightArm.wrist.rotation.set(...NEUTRAL_POSE.right.wrist);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let disposed = false;
    let simTime = 0;
    let lastNow = performance.now();

    // Biological blinking timer state
    let nextBlinkAt = lastNow + 2200;
    let blinkStart = -1;
    let isDoubleBlink = false;

    const applyFingerShape = (arm: ArmRig, shape: HandShapeType, dt: number, sideSign: number) => {
      const target = HAND_SHAPE_TARGETS[shape] ?? HAND_SHAPE_TARGETS.open;
      const splay = FINGER_SPLAY_PRESETS[shape] ?? [0.05, 0.015, -0.015, -0.05];
      const dampRate = 14.0;

      const dampFinger = (
        rig: FingerRig,
        openness: number,
        splayAngle: number,
        isThumb = false
      ) => {
        const curl = Math.max(0, 1 - openness) * 1.52;
        if (isThumb) {
          // Anatomical lateral thumb abduction + palmar opposition
          const oppose = shape === 'pinch' || shape === 'ok' || shape === 'fist' ? 0.58 : 0.14;
          rig.base.rotation.x = THREE.MathUtils.damp(
            rig.base.rotation.x,
            -curl * 0.45 - oppose * 0.48,
            dampRate,
            dt
          );
          rig.base.rotation.y = THREE.MathUtils.damp(
            rig.base.rotation.y,
            -sideSign * oppose,
            dampRate,
            dt
          );
          rig.base.rotation.z = THREE.MathUtils.damp(
            rig.base.rotation.z,
            sideSign * (0.2 + openness * 0.52),
            dampRate,
            dt
          );
          rig.mid.rotation.x = THREE.MathUtils.damp(rig.mid.rotation.x, -curl * 0.54, dampRate, dt);
          rig.tip.rotation.x = THREE.MathUtils.damp(rig.tip.rotation.x, -curl * 0.48, dampRate, dt);
        } else {
          // Natural MCP -> PIP -> DIP curl cascade + fan splay
          rig.base.rotation.x = THREE.MathUtils.damp(rig.base.rotation.x, -curl * 0.94, dampRate, dt);
          rig.base.rotation.z = THREE.MathUtils.damp(
            rig.base.rotation.z,
            sideSign * splayAngle,
            dampRate,
            dt
          );
          rig.mid.rotation.x = THREE.MathUtils.damp(rig.mid.rotation.x, -curl * 1.08, dampRate, dt);
          rig.tip.rotation.x = THREE.MathUtils.damp(rig.tip.rotation.x, -curl * 0.74, dampRate, dt);
        }
      };

      dampFinger(arm.fingers.thumb, target.thumb, 0, true);
      dampFinger(arm.fingers.index, target.index, splay[0]);
      dampFinger(arm.fingers.middle, target.middle, splay[1]);
      dampFinger(arm.fingers.ring, target.ring, splay[2]);
      dampFinger(arm.fingers.pinky, target.pinky, splay[3]);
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
      const baseDamp = playingRef.current ? 8.8 * Math.max(0.75, sp) : 5.8;
      const t = simTime;
      const breath = Math.sin(now * 0.0021);

      let modShoulderX = 0;
      let modShoulderZ = 0;
      let modElbowX = 0;
      let modElbowY = 0;
      let modWristX = 0;
      let modWristY = 0;
      let modWristZ = 0;
      let modHeadNod = 0;
      let modHeadTurn = 0;

      if (playingRef.current) {
        switch (target.motion) {
          case 'wave':
            modWristZ = Math.sin(t * 5.2) * 0.34;
            modShoulderZ = Math.sin(t * 5.2 - 0.35) * 0.08;
            modHeadTurn = Math.sin(t * 2.6) * 0.04;
            break;
          case 'tap': {
            const tapWave = 0.5 - 0.5 * Math.cos(t * 5.0);
            modElbowX = tapWave * 0.14;
            modWristX = Math.sin(t * 5.0 - 0.25) * 0.14;
            break;
          }
          case 'circle':
            modShoulderX = Math.sin(t * 3.8) * 0.11;
            modShoulderZ = Math.cos(t * 3.8) * 0.11;
            modElbowY = Math.sin(t * 3.8 - 0.4) * 0.08;
            break;
          case 'push': {
            const pushWave = 0.5 - 0.5 * Math.cos(t * 3.4);
            modShoulderX = -pushWave * 0.18;
            modElbowX = pushWave * 0.24;
            modWristX = -pushWave * 0.1;
            break;
          }
          case 'pull': {
            const pullWave = 0.5 - 0.5 * Math.cos(t * 3.4);
            modShoulderX = pullWave * 0.14;
            modElbowX = -pullWave * 0.2;
            break;
          }
          case 'arc':
            modShoulderZ = Math.sin(t * 3.2) * 0.19;
            modElbowX = Math.cos(t * 3.2 - 0.3) * 0.13;
            modWristZ = Math.sin(t * 3.2 - 0.5) * 0.12;
            break;
          case 'nod':
            modWristX = Math.sin(t * 5.2) * 0.24;
            modHeadNod = Math.sin(t * 3.6) * 0.075;
            break;
          case 'oscillate':
            modWristY = Math.sin(t * 5.6) * 0.28;
            modElbowY = Math.sin(t * 5.6 - 0.35) * 0.12;
            break;
          default:
            modElbowX = Math.sin(t * 2.2) * 0.025;
            modShoulderX = Math.sin(t * 1.6) * 0.02;
            break;
        }
      }

      const shoulderDamp = baseDamp * 0.85;
      const elbowDamp = baseDamp * 1.05;
      const wristDamp = baseDamp * 1.25;
      const leftActive = target.left.elbow[0] < -1.85 ? 0.85 : 0.12;

      leftArm.shoulder.rotation.x = THREE.MathUtils.damp(
        leftArm.shoulder.rotation.x,
        target.left.shoulder[0] + modShoulderX * leftActive + breath * 0.012,
        shoulderDamp,
        rawDt
      );
      leftArm.shoulder.rotation.y = THREE.MathUtils.damp(
        leftArm.shoulder.rotation.y,
        target.left.shoulder[1],
        shoulderDamp,
        rawDt
      );
      leftArm.shoulder.rotation.z = THREE.MathUtils.damp(
        leftArm.shoulder.rotation.z,
        target.left.shoulder[2] - modShoulderZ * leftActive * 0.6,
        shoulderDamp,
        rawDt
      );
      leftArm.elbow.rotation.x = THREE.MathUtils.damp(
        leftArm.elbow.rotation.x,
        target.left.elbow[0] + modElbowX * leftActive,
        elbowDamp,
        rawDt
      );
      leftArm.elbow.rotation.y = THREE.MathUtils.damp(
        leftArm.elbow.rotation.y,
        target.left.elbow[1] - modElbowY * leftActive,
        elbowDamp,
        rawDt
      );
      leftArm.elbow.rotation.z = THREE.MathUtils.damp(
        leftArm.elbow.rotation.z,
        target.left.elbow[2],
        elbowDamp,
        rawDt
      );
      leftArm.wrist.rotation.set(
        THREE.MathUtils.damp(
          leftArm.wrist.rotation.x,
          target.left.wrist[0] + modWristX * leftActive,
          wristDamp,
          rawDt
        ),
        THREE.MathUtils.damp(
          leftArm.wrist.rotation.y,
          target.left.wrist[1] - modWristY * leftActive,
          wristDamp,
          rawDt
        ),
        THREE.MathUtils.damp(
          leftArm.wrist.rotation.z,
          target.left.wrist[2] - modWristZ * leftActive,
          wristDamp,
          rawDt
        )
      );
      applyFingerShape(leftArm, target.left.handShape, rawDt, 1);

      rightArm.shoulder.rotation.x = THREE.MathUtils.damp(
        rightArm.shoulder.rotation.x,
        target.right.shoulder[0] + modShoulderX + breath * 0.012,
        shoulderDamp,
        rawDt
      );
      rightArm.shoulder.rotation.y = THREE.MathUtils.damp(
        rightArm.shoulder.rotation.y,
        target.right.shoulder[1],
        shoulderDamp,
        rawDt
      );
      rightArm.shoulder.rotation.z = THREE.MathUtils.damp(
        rightArm.shoulder.rotation.z,
        target.right.shoulder[2] + modShoulderZ,
        shoulderDamp,
        rawDt
      );
      rightArm.elbow.rotation.x = THREE.MathUtils.damp(
        rightArm.elbow.rotation.x,
        target.right.elbow[0] + modElbowX,
        elbowDamp,
        rawDt
      );
      rightArm.elbow.rotation.y = THREE.MathUtils.damp(
        rightArm.elbow.rotation.y,
        target.right.elbow[1] + modElbowY,
        elbowDamp,
        rawDt
      );
      rightArm.elbow.rotation.z = THREE.MathUtils.damp(
        rightArm.elbow.rotation.z,
        target.right.elbow[2],
        elbowDamp,
        rawDt
      );
      rightArm.wrist.rotation.set(
        THREE.MathUtils.damp(
          rightArm.wrist.rotation.x,
          target.right.wrist[0] + modWristX,
          wristDamp,
          rawDt
        ),
        THREE.MathUtils.damp(
          rightArm.wrist.rotation.y,
          target.right.wrist[1] + modWristY,
          wristDamp,
          rawDt
        ),
        THREE.MathUtils.damp(
          rightArm.wrist.rotation.z,
          target.right.wrist[2] + modWristZ,
          wristDamp,
          rawDt
        )
      );
      applyFingerShape(rightArm, target.right.handShape, rawDt, -1);

      // Gentle Breathing & Natural Posture Sway
      torsoGroup.position.y = 0.9 + breath * 0.005;
      torsoGroup.rotation.x = THREE.MathUtils.damp(
        torsoGroup.rotation.x,
        target.torsoLean + breath * 0.01,
        5.5,
        rawDt
      );
      torsoGroup.rotation.y = THREE.MathUtils.damp(
        torsoGroup.rotation.y,
        Math.sin(now * 0.0009) * 0.022,
        4.5,
        rawDt
      );

      // Natural Head Tracking
      const targetHeadYaw =
        playingRef.current && target.right.shoulder[0] < -0.6
          ? Math.max(-0.08, Math.min(0.08, modHeadTurn + target.right.shoulder[2] * 0.08))
          : modHeadTurn;
      headGroup.rotation.z = THREE.MathUtils.damp(headGroup.rotation.z, target.headTilt, 6.5, rawDt);
      headGroup.rotation.x = THREE.MathUtils.damp(
        headGroup.rotation.x,
        target.headNod + modHeadNod + breath * 0.007,
        6.5,
        rawDt
      );
      headGroup.rotation.y = THREE.MathUtils.damp(headGroup.rotation.y, targetHeadYaw, 6, rawDt);

      // Biological Blinking with Eyelash Movement
      if (blinkStart < 0 && now >= nextBlinkAt) {
        blinkStart = now;
        isDoubleBlink = Math.random() < 0.22;
      }
      let lidAngle = -0.82;
      if (blinkStart >= 0) {
        const elapsed = now - blinkStart;
        const singleDur = 210;
        const cycle = elapsed % singleDur;
        const totalDur = isDoubleBlink ? singleDur * 2 : singleDur;
        if (elapsed < totalDur) {
          const phase = cycle / singleDur;
          const closedAmount = phase < 0.42 ? phase / 0.42 : 1 - (phase - 0.42) / 0.58;
          lidAngle = THREE.MathUtils.lerp(-0.82, 0.26, Math.max(0, Math.min(1, closedAmount)));
        } else {
          blinkStart = -1;
          nextBlinkAt = now + 2600 + Math.random() * 2200;
        }
      }
      leftEye.eyelidPivot.rotation.x = lidAngle;
      rightEye.eyelidPivot.rotation.x = lidAngle;

      // Subtle Eye Gaze Tracking
      const desiredGazeX = playingRef.current
        ? Math.max(-0.14, Math.min(0.14, -target.right.shoulder[2] * 0.14 + Math.sin(t * 2.1) * 0.03))
        : Math.sin(now * 0.0007) * 0.022;
      const desiredGazeY = playingRef.current
        ? Math.max(-0.1, Math.min(0.12, -(target.right.shoulder[0] + 0.45) * 0.07))
        : 0;
      leftEye.gazeGroup.rotation.y = THREE.MathUtils.damp(
        leftEye.gazeGroup.rotation.y,
        desiredGazeX,
        9,
        rawDt
      );
      rightEye.gazeGroup.rotation.y = leftEye.gazeGroup.rotation.y;
      leftEye.gazeGroup.rotation.x = THREE.MathUtils.damp(
        leftEye.gazeGroup.rotation.x,
        desiredGazeY,
        9,
        rawDt
      );
      rightEye.gazeGroup.rotation.x = leftEye.gazeGroup.rotation.x;

      // Prominent Expressive Eyebrows Above Glasses
      const browY =
        target.expression === 'question'
          ? 0.085
          : target.expression === 'smile'
          ? 0.078
          : target.expression === 'concerned'
          ? 0.068
          : 0.074;
      const browRot =
        target.expression === 'question' ? -0.12 : target.expression === 'concerned' ? 0.18 : 0;

      browL.position.y = THREE.MathUtils.damp(browL.position.y, browY, 8, rawDt);
      browR.position.y = THREE.MathUtils.damp(browR.position.y, browY, 8, rawDt);
      browL.rotation.z = THREE.MathUtils.damp(browL.rotation.z, browRot, 8, rawDt);
      browR.rotation.z = THREE.MathUtils.damp(browR.rotation.z, -browRot, 8, rawDt);

      // Expressive Smile / Mouthing
      const smileX = target.expression === 'smile' ? 1.22 : target.expression === 'concerned' ? 0.84 : 1.02;
      const smileY =
        target.expression === 'smile'
          ? 1.24
          : target.expression === 'question'
          ? 0.72
          : playingRef.current
          ? 0.96 + Math.sin(t * 6.0) * 0.16
          : 1;
      mouthPivot.scale.x = THREE.MathUtils.damp(mouthPivot.scale.x, smileX, 8, rawDt);
      mouthPivot.scale.y = THREE.MathUtils.damp(mouthPivot.scale.y, smileY, 8, rawDt);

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
        frameId = window.setTimeout(cb, 65);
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
          frameId = window.setTimeout(cb, 65);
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
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    };
  }, []);

  const bot = PRIMARY_BOT;

  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl border border-[#E6DCD0] bg-white ${
        compact ? 'h-[320px]' : 'h-[430px] sm:h-[490px]'
      }`}
    >
      {!webglFailed ? (
        <div
          ref={mountRef}
          className="h-full w-full bg-white"
          aria-label={`3D signing character ${bot.name}`}
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-white p-6 text-center">
          <img
            src={bot.portraitUrl}
            alt={`${bot.name} signing character`}
            referrerPolicy="no-referrer"
            className="h-32 w-32 rounded-2xl border border-[#E6DCD0] object-cover object-top"
          />
          <p className="text-sm text-[#635955]">
            3D WebGL viewport paused in this browser. Showing character preview for {bot.name}.
          </p>
        </div>
      )}

      {/* Top-Left Character Tag */}
      <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-2 rounded-xl border border-[#E6DCD0] bg-white/95 px-2.5 py-1.5 text-xs shadow-sm">
          <img
            src={bot.portraitUrl}
            alt={bot.name}
            referrerPolicy="no-referrer"
            className="h-6 w-6 rounded-lg object-cover object-top"
          />
          <span className="font-semibold text-[#2D2522]">{bot.name}</span>
          <span className="text-[#9E9189]">·</span>
          <span className="text-[#786B64]">{bot.title}</span>
        </div>
      </div>

      {/* Top-Right Active Sign / Fingerspell Indicator */}
      {showGlossOverlay && activeToken && (
        <div
          className={`pointer-events-none absolute top-3 right-3 rounded-xl border px-3 py-1.5 text-right shadow-sm ${
            isFingerspelling
              ? 'border-[#EBC8D3] bg-[#FDF1F5]/95'
              : 'border-[#EAD8AD] bg-[#FDF5DE]/95'
          }`}
        >
          <div className="text-[11px] font-medium text-[#786B64]">
            {isFingerspelling ? 'Fingerspelling Fallback' : 'Verified Sign Gloss'}
          </div>
          <div
            className={`font-mono text-sm font-semibold ${
              isFingerspelling ? 'text-[#9F4B65]' : 'text-[#8F601C]'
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
            <div className="self-start rounded-lg border border-[#E6DCD0] bg-white/95 px-2.5 py-1 text-xs text-[#635955] shadow-sm">
              Non-manual cue: {nonManualCue}
            </div>
          )}
          {caption && (
            <div
              className={`rounded-xl border px-3.5 py-2 text-sm leading-snug shadow-sm ${
                highContrastCaptions
                  ? 'border-[#2D2522] bg-[#2D2522]/96 font-medium text-white'
                  : 'border-[#E6DCD0] bg-white/96 text-[#2D2522]'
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
