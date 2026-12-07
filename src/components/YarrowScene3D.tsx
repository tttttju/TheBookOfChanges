import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { DemoStep, StalkRole } from '../engine/yarrowDemo';

export type CameraPreset = 'overview' | 'topdown' | 'hexagram';

interface YarrowScene3DProps {
  step: DemoStep;
  cameraPreset: CameraPreset;
  presetVersion: number;
}

const ROLE_COLORS: Record<StalkRole, { color: number; emissive: number }> = {
  taiji: { color: 0xebd7a7, emissive: 0x3b2c12 },
  active: { color: 0xb99356, emissive: 0x160f06 },
  leftGroup: { color: 0xb99356, emissive: 0x160f06 },
  rightGroup: { color: 0x7e8f56, emissive: 0x11170a },
  hung: { color: 0xc9422c, emissive: 0x451209 },
  leftRem: { color: 0xd97b34, emissive: 0x3b1c07 },
  rightRem: { color: 0xd97b34, emissive: 0x3b1c07 },
  removed: { color: 0x6c5942, emissive: 0x0b0805 },
};

const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  overview: { pos: [0.4, 7.6, 8.2], target: [0.4, 0.2, 0.1] },
  topdown: { pos: [0.4, 11.2, 0.9], target: [0.4, 0.0, 0.0] },
  hexagram: { pos: [-0.6, 3.2, 6.4], target: [-0.6, 1.8, -0.3] },
};

// Manual's complete hexagram example: 姤之遁 [8, 9, 7, 7, 7, 7] (bottom to top)
const EXAMPLE_LINES: readonly { value: 6 | 7 | 8 | 9; baseYang: boolean; changedYang: boolean; moving: boolean }[] = [
  { value: 8, baseYang: false, changedYang: false, moving: false },
  { value: 9, baseYang: true, changedYang: false, moving: true },
  { value: 7, baseYang: true, changedYang: true, moving: false },
  { value: 7, baseYang: true, changedYang: true, moving: false },
  { value: 7, baseYang: true, changedYang: true, moving: false },
  { value: 7, baseYang: true, changedYang: true, moving: false },
];

function createMatTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1600;
  canvas.height = 1000;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Warm rice-paper background
    const grad = ctx.createRadialGradient(800, 480, 80, 800, 500, 900);
    grad.addColorStop(0, '#f7ecd6');
    grad.addColorStop(1, '#e4d2b0');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle paper fiber lines
    ctx.strokeStyle = 'rgba(130, 96, 56, 0.06)';
    ctx.lineWidth = 1;
    for (let y = 0; y < canvas.height; y += 14) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y + 6);
      ctx.stroke();
    }

    // Outer double border
    ctx.strokeStyle = 'rgba(142, 50, 37, 0.55)';
    ctx.lineWidth = 4;
    ctx.strokeRect(26, 26, canvas.width - 52, canvas.height - 52);
    ctx.strokeStyle = 'rgba(142, 50, 37, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(38, 38, canvas.width - 76, canvas.height - 76);

    // Zone 1: 太极位 (top-center-left)
    ctx.strokeStyle = 'rgba(142, 50, 37, 0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(430, 62, 500, 118);

    ctx.fillStyle = '#7d3528';
    ctx.font = '600 28px "Noto Serif CJK SC", "Songti SC", serif';
    ctx.textAlign = 'center';
    ctx.fillText('太 极 位 · 单 放 一 根', 680, 104);

    // Zone 2: 演策区 (main area)
    ctx.strokeStyle = 'rgba(120, 92, 58, 0.28)';
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(680, 225);
    ctx.lineTo(680, 915);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = 'rgba(84, 62, 40, 0.65)';
    ctx.font = '600 26px "Noto Serif CJK SC", "Songti SC", serif';
    ctx.fillText('左 堆', 410, 255);
    ctx.fillText('右 堆', 950, 255);

    ctx.fillStyle = 'rgba(142, 50, 37, 0.65)';
    ctx.font = '500 22px "Noto Serif CJK SC", "Songti SC", serif';
    ctx.fillText('挂 一 位', 680, 325);

    ctx.fillStyle = 'rgba(120, 88, 52, 0.55)';
    ctx.font = '500 22px "Noto Serif CJK SC", "Songti SC", serif';
    ctx.fillText('左 余 · 归 奇 暂 放', 440, 895);
    ctx.fillText('右 余 · 归 奇 暂 放', 920, 895);

    // Zone 3: 归奇区 (right tray)
    ctx.fillStyle = 'rgba(116, 86, 52, 0.08)';
    ctx.fillRect(1235, 62, 305, 876);
    ctx.strokeStyle = 'rgba(120, 92, 58, 0.45)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(1235, 62, 305, 876);

    ctx.fillStyle = '#5a3d24';
    ctx.font = '600 28px "Noto Serif CJK SC", "Songti SC", serif';
    ctx.fillText('归 奇 区', 1387, 112);
    ctx.font = '500 20px "Noto Serif CJK SC", "Songti SC", serif';
    ctx.fillStyle = 'rgba(90, 61, 36, 0.72)';
    ctx.fillText('本爻各轮移走之草', 1387, 146);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function createWoodTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#38261b';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 160; i++) {
      const y = (i / 160) * 512;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(24, 15, 10, 0.22)' : 'rgba(92, 62, 41, 0.14)';
      ctx.fillRect(0, y, 512, 2 + (i % 3));
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 3);
  return texture;
}

interface StalkAnimState {
  mesh: THREE.Mesh;
  material: THREE.MeshStandardMaterial;
  startPos: THREE.Vector3;
  targetPos: THREE.Vector3;
  startRotY: number;
  targetRotY: number;
  targetColor: THREE.Color;
  targetEmissive: THREE.Color;
  progress: number;
  arcHeight: number;
}

interface YaoMeshGroup {
  group: THREE.Group;
  leftHalf: THREE.Mesh;
  rightHalf: THREE.Mesh;
  centerBridge: THREE.Mesh;
  baseYang: boolean;
  changedYang: boolean;
  moving: boolean;
  flipProgress: number;
}

export function YarrowScene3D({ step, cameraPreset, presetVersion }: YarrowScene3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);

  const stepRef = useRef<DemoStep>(step);
  stepRef.current = step;

  const stalksRef = useRef<StalkAnimState[]>([]);
  const hexGroupRef = useRef<THREE.Group | null>(null);
  const yaoGroupsRef = useRef<YaoMeshGroup[]>([]);
  const cameraGoalRef = useRef<{ pos: THREE.Vector3; target: THREE.Vector3; active: boolean }>({
    pos: new THREE.Vector3(...CAMERA_PRESETS.overview.pos),
    target: new THREE.Vector3(...CAMERA_PRESETS.overview.target),
    active: false,
  });

  // Update stalk targets whenever step changes
  useEffect(() => {
    const stalks = stalksRef.current;
    if (stalks.length !== 50) return;

    step.stalks.forEach((pose, idx) => {
      const s = stalks[idx];
      if (!s) return;
      s.startPos.copy(s.mesh.position);
      s.targetPos.set(pose.x, pose.y, pose.z);
      s.startRotY = s.mesh.rotation.y;
      s.targetRotY = pose.rotY;
      const dist = s.startPos.distanceTo(s.targetPos);
      s.arcHeight = dist > 0.35 ? Math.min(1.15, 0.25 + dist * 0.14) : 0;
      s.progress = 0;

      const palette = ROLE_COLORS[pose.role];
      s.targetColor.setHex(palette.color);
      s.targetEmissive.setHex(palette.emissive);
    });
  }, [step]);

  // Trigger camera glide when preset button is clicked
  useEffect(() => {
    const preset = CAMERA_PRESETS[cameraPreset];
    cameraGoalRef.current.pos.set(...preset.pos);
    cameraGoalRef.current.target.set(...preset.target);
    cameraGoalRef.current.active = true;
  }, [cameraPreset, presetVersion]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth || 640, container.clientHeight || 420);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x241a13);
    scene.fog = new THREE.Fog(0x241a13, 18, 34);

    const camera = new THREE.PerspectiveCamera(
      40,
      (container.clientWidth || 640) / (container.clientHeight || 420),
      0.1,
      60,
    );
    camera.position.set(...CAMERA_PRESETS.overview.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI / 2 - 0.08;
    controls.minDistance = 4.2;
    controls.maxDistance = 16.5;
    controls.target.set(...CAMERA_PRESETS.overview.target);

    const cancelCameraGoal = () => {
      cameraGoalRef.current.active = false;
    };
    controls.addEventListener('start', cancelCameraGoal);

    // Warm studio lighting
    const ambient = new THREE.AmbientLight(0xfff1dc, 0.78);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffe7c2, 1.55);
    keyLight.position.set(4.5, 11.5, 6.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 26;
    keyLight.shadow.camera.left = -8;
    keyLight.shadow.camera.right = 8;
    keyLight.shadow.camera.top = 7;
    keyLight.shadow.camera.bottom = -7;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xd99b66, 0.45);
    rimLight.position.set(-7, 5, -6);
    scene.add(rimLight);

    // Scholar's desk
    const woodTex = createWoodTexture();
    const deskGeo = new THREE.BoxGeometry(22, 0.6, 16);
    const deskMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.85, metalness: 0.05 });
    const desk = new THREE.Mesh(deskGeo, deskMat);
    desk.position.set(0.4, -0.32, 0);
    desk.receiveShadow = true;
    scene.add(desk);

    // Divination mat (筮席)
    const matTex = createMatTexture();
    const matGeo = new THREE.BoxGeometry(12.2, 0.04, 7.6);
    const matMat = new THREE.MeshStandardMaterial({ map: matTex, roughness: 0.92, metalness: 0.02 });
    const matMesh = new THREE.Mesh(matGeo, matMat);
    matMesh.position.set(0.4, -0.01, 0);
    matMesh.receiveShadow = true;
    scene.add(matMesh);

    // Small cinnabar lacquer rest for the Taiji stalk
    const restGeo = new THREE.BoxGeometry(2.6, 0.09, 0.24);
    const restMat = new THREE.MeshStandardMaterial({ color: 0x7b261a, roughness: 0.42, metalness: 0.12 });
    const restMesh = new THREE.Mesh(restGeo, restMat);
    restMesh.position.set(-0.6, 0.055, -3.25);
    restMesh.castShadow = true;
    restMesh.receiveShadow = true;
    scene.add(restMesh);

    // 50 Yarrow stalks
    const stalkGeo = new THREE.CylinderGeometry(0.032, 0.038, 2.25, 10);
    stalkGeo.rotateX(Math.PI / 2);

    const initialStep = stepRef.current;
    const stalkStates: StalkAnimState[] = initialStep.stalks.map(pose => {
      const palette = ROLE_COLORS[pose.role];
      const mat = new THREE.MeshStandardMaterial({
        color: palette.color,
        emissive: palette.emissive,
        roughness: 0.56,
        metalness: 0.08,
      });
      const mesh = new THREE.Mesh(stalkGeo, mat);
      mesh.position.set(pose.x, pose.y, pose.z);
      mesh.rotation.y = pose.rotY;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene.add(mesh);

      return {
        mesh,
        material: mat,
        startPos: new THREE.Vector3(pose.x, pose.y, pose.z),
        targetPos: new THREE.Vector3(pose.x, pose.y, pose.z),
        startRotY: pose.rotY,
        targetRotY: pose.rotY,
        targetColor: new THREE.Color(palette.color),
        targetEmissive: new THREE.Color(palette.emissive),
        progress: 1,
        arcHeight: 0,
      };
    });
    stalksRef.current = stalkStates;

    // 3D Hexagram Sculpture (姤之遁)
    const hexGroup = new THREE.Group();
    hexGroup.position.set(-0.6, 0.65, -0.35);
    hexGroup.visible = initialStep.hexagram.visible;
    scene.add(hexGroup);
    hexGroupRef.current = hexGroup;

    const halfGeo = new THREE.BoxGeometry(1.42, 0.24, 0.34);
    const bridgeGeo = new THREE.BoxGeometry(0.66, 0.24, 0.34);
    const yaoMaterials: THREE.MeshStandardMaterial[] = [];

    const yaoGroups: YaoMeshGroup[] = EXAMPLE_LINES.map((line, i) => {
      const group = new THREE.Group();
      // Slightly wider gap between lower trigram (0,1,2) and upper trigram (3,4,5)
      const trigramGap = i >= 3 ? 0.22 : 0;
      group.position.set(0, i * 0.44 + trigramGap, 0);

      const mat = new THREE.MeshStandardMaterial({
        color: line.moving ? 0xa83625 : 0x2c221b,
        emissive: line.moving ? 0x3b1009 : 0x0a0704,
        roughness: 0.36,
        metalness: 0.16,
      });
      yaoMaterials.push(mat);

      const leftHalf = new THREE.Mesh(halfGeo, mat);
      leftHalf.position.x = -1.0;
      leftHalf.castShadow = true;

      const rightHalf = new THREE.Mesh(halfGeo, mat);
      rightHalf.position.x = 1.0;
      rightHalf.castShadow = true;

      const centerBridge = new THREE.Mesh(bridgeGeo, mat);
      centerBridge.castShadow = true;
      centerBridge.scale.x = line.baseYang ? 1 : 0.001;
      centerBridge.visible = line.baseYang;

      group.add(leftHalf, rightHalf, centerBridge);
      hexGroup.add(group);

      return {
        group,
        leftHalf,
        rightHalf,
        centerBridge,
        baseYang: line.baseYang,
        changedYang: line.changedYang,
        moving: line.moving,
        flipProgress: 0,
      };
    });
    yaoGroupsRef.current = yaoGroups;

    // Resize observer
    const handleResize = () => {
      if (!container) return;
      const width = container.clientWidth || 640;
      const height = container.clientHeight || 420;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // Animation loop
    let animId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);

      // Update stalks
      for (const s of stalkStates) {
        if (s.progress < 1) {
          s.progress = Math.min(1, s.progress + dt * 2.35);
          // Smoothstep easing
          const t = s.progress * s.progress * (3 - 2 * s.progress);
          s.mesh.position.lerpVectors(s.startPos, s.targetPos, t);
          if (s.arcHeight > 0) {
            s.mesh.position.y += Math.sin(t * Math.PI) * s.arcHeight;
          }
          s.mesh.rotation.y = THREE.MathUtils.lerp(s.startRotY, s.targetRotY, t);
        }
        s.material.color.lerp(s.targetColor, Math.min(1, dt * 8));
        s.material.emissive.lerp(s.targetEmissive, Math.min(1, dt * 8));
      }

      // Update 3D hexagram
      const hexState = stepRef.current.hexagram;
      hexGroup.visible = hexState.visible;
      if (hexState.visible) {
        hexGroup.rotation.y = Math.sin(clock.elapsedTime * 0.45) * 0.14;
        for (const yao of yaoGroups) {
          if (yao.moving) {
            const targetFlip = hexState.flipped ? 1 : 0;
            yao.flipProgress = THREE.MathUtils.lerp(yao.flipProgress, targetFlip, Math.min(1, dt * 4.5));
            yao.group.rotation.x = yao.flipProgress * Math.PI;
            const bridgeScale = Math.max(0.001, 1 - yao.flipProgress * 1.4);
            yao.centerBridge.scale.x = bridgeScale;
            yao.centerBridge.visible = bridgeScale > 0.04;
            const gapShift = 0.06 * yao.flipProgress;
            yao.leftHalf.position.x = -1.0 - gapShift;
            yao.rightHalf.position.x = 1.0 + gapShift;
          }
        }
      }

      // Smooth camera preset glide
      if (cameraGoalRef.current.active) {
        camera.position.lerp(cameraGoalRef.current.pos, Math.min(1, dt * 5.5));
        controls.target.lerp(cameraGoalRef.current.target, Math.min(1, dt * 5.5));
        if (
          camera.position.distanceTo(cameraGoalRef.current.pos) < 0.05 &&
          controls.target.distanceTo(cameraGoalRef.current.target) < 0.05
        ) {
          cameraGoalRef.current.active = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', cancelCameraGoal);
      controls.dispose();

      deskGeo.dispose();
      deskMat.dispose();
      woodTex.dispose();
      matGeo.dispose();
      matMat.dispose();
      matTex.dispose();
      restGeo.dispose();
      restMat.dispose();
      stalkGeo.dispose();
      for (const s of stalkStates) s.material.dispose();
      halfGeo.dispose();
      bridgeGeo.dispose();
      for (const m of yaoMaterials) m.dispose();

      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      stalksRef.current = [];
      yaoGroupsRef.current = [];
      hexGroupRef.current = null;
    };
  }, []);

  if (webglError) {
    return (
      <div className="scene3d-fallback" role="status">
        <p>当前浏览器环境暂不支持 WebGL 3D 渲染，仍可阅读下方各步算法原理与计数表。</p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="scene3d-canvas"
      role="img"
      aria-label={`大衍筮法 3D 动画：${step.title}，当前用草 ${step.counts.active} 根`}
    />
  );
}
