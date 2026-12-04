import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { PERSPECTIVE_SPECS, type PerspectiveKey } from '@/lib/product-360';

export type ProductModel3DViewerProps = {
  modelUrl: string;
  productName: string;
  perspective: PerspectiveKey;
  zoomStepSignal: { seq: number; delta: number };
  resetSignal: number;
  onError?: () => void;
};

export default function ProductModel3DViewer({
  modelUrl,
  productName,
  perspective,
  zoomStepSignal,
  resetSignal,
  onError,
}: ProductModel3DViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const baseRadiusRef = useRef<number>(2.8);
  const targetCameraPosRef = useRef<THREE.Vector3 | null>(null);
  const targetLookAtRef = useRef<THREE.Vector3 | null>(null);

  const [loadPct, setLoadPct] = useState<number>(0);
  const [ready, setReady] = useState(false);

  // Move camera smoothly to the selected perspective
  const moveToPerspective = (key: PerspectiveKey) => {
    const spec = PERSPECTIVE_SPECS.find((p) => p.key === key) ?? PERSPECTIVE_SPECS[0];
    const radius = baseRadiusRef.current;
    const az = THREE.MathUtils.degToRad(spec.azimuthDeg);
    const pol = THREE.MathUtils.degToRad(spec.polarDeg);
    const x = radius * Math.sin(pol) * Math.sin(az);
    const y = radius * Math.cos(pol);
    const z = radius * Math.sin(pol) * Math.cos(az);
    targetCameraPosRef.current = new THREE.Vector3(x, y, z);
    targetLookAtRef.current = new THREE.Vector3(0, 0, 0);
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let rafId = 0;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#07241d');

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.05, 100);
    camera.position.set(0, 0.35, 2.8);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Neutral studio environment lighting that preserves true material color & sheen
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;

    const hemiLight = new THREE.HemisphereLight(0xfff9f0, 0x1a2824, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffaf2, 1.35);
    keyLight.position.set(3.5, 5.2, 4.0);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xeef5f2, 0.65);
    fillLight.position.set(-4.0, 2.5, -2.5);
    scene.add(fillLight);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = true;
    controls.enableZoom = true;
    controls.rotateSpeed = 0.85;
    controls.zoomSpeed = 0.85;
    controls.minDistance = 0.85;
    controls.maxDistance = 6.5;
    controls.target.set(0, 0, 0);
    controlsRef.current = controls;

    // Cancel camera tween if user manually interacts
    const cancelTween = () => {
      targetCameraPosRef.current = null;
      targetLookAtRef.current = null;
    };
    controls.addEventListener('start', cancelTween);

    // Load GLB / GLTF model
    const loader = new GLTFLoader();
    let loadedRoot: THREE.Object3D | null = null;
    setReady(false);
    setLoadPct(5);

    loader.load(
      modelUrl,
      (gltf) => {
        if (disposed) return;
        const root = gltf.scene;
        loadedRoot = root;

        // Normalize model center & size so proportions remain exact and centered
        const box = new THREE.Box3().setFromObject(root);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z, 0.001);
        const scale = 1.65 / maxDim;
        root.scale.setScalar(scale);
        root.position.sub(center.multiplyScalar(scale));

        scene.add(root);

        baseRadiusRef.current = 2.8;
        controls.minDistance = 1.1;
        controls.maxDistance = 5.5;
        moveToPerspective('front');
        setLoadPct(100);
        setReady(true);
      },
      (progress) => {
        if (disposed) return;
        if (progress.total > 0) {
          setLoadPct(Math.min(99, Math.round((progress.loaded / progress.total) * 100)));
        }
      },
      () => {
        if (!disposed) {
          onError?.();
        }
      },
    );

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(1, entry.contentRect.width);
        const h = Math.max(1, entry.contentRect.height);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    const animate = () => {
      if (disposed) return;
      if (targetCameraPosRef.current && targetLookAtRef.current) {
        camera.position.lerp(targetCameraPosRef.current, 0.12);
        controls.target.lerp(targetLookAtRef.current, 0.12);
        if (
          camera.position.distanceTo(targetCameraPosRef.current) < 0.015 &&
          controls.target.distanceTo(targetLookAtRef.current) < 0.015
        ) {
          camera.position.copy(targetCameraPosRef.current);
          controls.target.copy(targetLookAtRef.current);
          targetCameraPosRef.current = null;
          targetLookAtRef.current = null;
        }
      }
      controls.update();
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', cancelTween);
      controls.dispose();
      envTexture.dispose();
      pmremGenerator.dispose();
      if (loadedRoot) {
        loadedRoot.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.geometry?.dispose();
            const mats = Array.isArray(child.material) ? child.material : [child.material];
            for (const mat of mats) {
              if (!mat) continue;
              for (const val of Object.values(mat)) {
                if (val instanceof THREE.Texture) val.dispose();
              }
              mat.dispose();
            }
          }
        });
      }
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [modelUrl, onError]);

  // Smoothly transition camera when perspective changes
  useEffect(() => {
    if (!ready) return;
    moveToPerspective(perspective);
  }, [perspective, ready]);

  // Respond to toolbar Zoom In / Zoom Out clicks
  useEffect(() => {
    if (!ready || zoomStepSignal.seq === 0) return;
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;
    const offset = camera.position.clone().sub(controls.target);
    const factor = zoomStepSignal.delta > 0 ? 0.8 : 1.25;
    const nextDist = THREE.MathUtils.clamp(offset.length() * factor, controls.minDistance, controls.maxDistance);
    offset.setLength(nextDist);
    targetCameraPosRef.current = controls.target.clone().add(offset);
    targetLookAtRef.current = controls.target.clone();
  }, [zoomStepSignal, ready]);

  // Respond to toolbar Reset button
  useEffect(() => {
    if (!ready || resetSignal === 0) return;
    moveToPerspective('front');
  }, [resetSignal, ready]);

  return (
    <div
      className="relative h-full w-full"
      aria-label={`${productName} interactive 3D model viewer`}
    >
      <div ref={containerRef} className="h-full w-full" />
      {!ready && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-[#07241d]/85 text-[#e3c88f]">
          <p className="mono text-[10px] uppercase tracking-[.2em]">Loading 3D Studio Model · {loadPct}%</p>
          <div className="mt-3 h-0.5 w-40 overflow-hidden bg-[#184136]">
            <div className="h-full bg-[#d3b46e] transition-all duration-200" style={{ width: `${loadPct}%` }} />
          </div>
        </div>
      )}
    </div>
  );
}
