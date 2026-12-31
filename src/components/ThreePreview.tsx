import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Download,
  RotateCcw,
  Sun,
} from 'lucide-react';
import { PRODUCT_LIST } from '../data/products';
import { renderDesignToCanvas } from '../lib/renderDesignCanvas';
import { createContactShadowTexture } from '../three/proceduralTextures';
import { BuiltProductModel, createProductModel } from '../three/productModels';
import {
  CameraPreset,
  CanvasLayer,
  ProductFinish,
  ProductSpec,
  ProductType,
} from '../types/studio';

interface ThreePreviewProps {
  product: ProductSpec;
  activeFinish: ProductFinish;
  backgroundColor: string;
  layers: CanvasLayer[];
  onSelectProduct: (type: ProductType) => void;
  onSelectFinish: (finishId: string) => void;
  onSwitchToAr: () => void;
  onNotify: (msg: string) => void;
}

type StudioLightPreset = 'gallery' | 'daylight' | 'moody';

const CAMERA_PRESETS: Record<ProductType, CameraPreset[]> = {
  frame: [
    { id: 'hero', label: '3/4 View', position: [1.55, 1.48, 3.65], target: [0, 1.15, 0] },
    { id: 'front', label: 'Front', position: [0, 1.24, 3.9], target: [0, 1.15, 0] },
    { id: 'angle', label: 'Profile', position: [3.2, 1.5, 1.6], target: [0, 1.15, -0.05] },
    { id: 'back', label: 'Rear Easel', position: [-1.4, 1.55, -3.5], target: [0, 1.1, -0.1] },
  ],
  mug: [
    { id: 'hero', label: '3/4 View', position: [1.4, 1.45, 3.25], target: [0, 0.78, 0] },
    { id: 'front', label: 'Front Print', position: [-0.85, 0.92, 3.35], target: [0, 0.78, 0] },
    { id: 'handle', label: 'Handle', position: [3.1, 1.2, 1.15], target: [0, 0.78, 0] },
    { id: 'top', label: 'Rim & Inside', position: [0.3, 3.1, 2.0], target: [0, 0.8, 0] },
  ],
  pillow: [
    { id: 'hero', label: '3/4 View', position: [1.7, 1.45, 3.45], target: [0, 1.0, 0] },
    { id: 'front', label: 'Front', position: [0, 1.12, 3.65], target: [0, 1.0, 0] },
    { id: 'seam', label: 'Piping Edge', position: [3.1, 1.25, 1.1], target: [0, 1.0, 0] },
    { id: 'back', label: 'Back Linen', position: [-1.3, 1.45, -3.3], target: [0, 1.0, 0] },
  ],
};

function detectSoftwareGl(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export const ThreePreview: React.FC<ThreePreviewProps> = ({
  product,
  activeFinish,
  backgroundColor,
  layers,
  onSelectProduct,
  onSelectFinish,
  onSwitchToAr,
  onNotify,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [dockOpen, setDockOpen] = useState(true);
  const [lightPreset, setLightPreset] = useState<StudioLightPreset>('gallery');
  const [activePresetId, setActivePresetId] = useState<string>('hero');
  const [contextLost, setContextLost] = useState(false);

  // Refs to hold imperative Three.js handles without triggering remounts
  const sceneRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    keyLight: THREE.DirectionalLight;
    fillLight: THREE.DirectionalLight;
    hemiLight: THREE.HemisphereLight;
    rimLight: THREE.DirectionalLight;
    shadowFloor: THREE.Mesh;
    designCanvas: HTMLCanvasElement;
    designTexture: THREE.CanvasTexture;
    model: BuiltProductModel | null;
    currentProductType: ProductType | null;
    isSoftwareGl: boolean;
    maxAnisotropy: number;
    requestRender: () => void;
    transitionTarget: { pos: THREE.Vector3; target: THREE.Vector3 } | null;
  } | null>(null);

  // Mount Three.js scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || 800, container.clientHeight || 600);

    container.appendChild(renderer.domElement);

    const handleLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xefeee9);
    scene.fog = new THREE.Fog(0xefeee9, 10, 26);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      34,
      (container.clientWidth || 800) / Math.max(1, container.clientHeight || 600),
      0.1,
      100,
    );
    camera.position.set(1.55, 1.48, 3.65);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 2.0;
    controls.maxDistance = 8.0;
    controls.maxPolarAngle = Math.PI * 0.51;
    controls.target.set(0, 1.15, 0);

    // 3-point warm/cool studio rig
    const hemiLight = new THREE.HemisphereLight(0xf6f8fb, 0xd8d2c6, 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff6e9, 1.8);
    keyLight.position.set(4.5, 6.2, 5.0);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 18;
    keyLight.shadow.camera.left = -3.2;
    keyLight.shadow.camera.right = 3.2;
    keyLight.shadow.camera.top = 3.5;
    keyLight.shadow.camera.bottom = -1.5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xdfe8f2, 0.65);
    fillLight.position.set(-4.5, 3.0, 2.5);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffffff, 0.55);
    rimLight.position.set(-1.5, 4.2, -5.0);
    scene.add(rimLight);

    // Studio seamless cyclorama floor & contact shadow
    const floorGeo = new THREE.CircleGeometry(14, 64);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xeae9e3,
      roughness: 0.95,
      metalness: 0.0,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const shadowTex = createContactShadowTexture();
    const shadowFloorGeo = new THREE.PlaneGeometry(3.2, 3.2);
    const shadowFloorMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    });
    const shadowFloor = new THREE.Mesh(shadowFloorGeo, shadowFloorMat);
    shadowFloor.rotation.x = -Math.PI / 2;
    shadowFloor.position.y = 0.004;
    scene.add(shadowFloor);

    // Live shared design canvas texture
    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const designCanvas = document.createElement('canvas');
    designCanvas.width = 960;
    designCanvas.height = 1200;
    const designTexture = new THREE.CanvasTexture(designCanvas);
    designTexture.colorSpace = THREE.SRGBColorSpace;
    designTexture.anisotropy = maxAnisotropy;

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || !gl.fenceSync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const requestRender = () => {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        renderDirty = false;
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;

        const api = sceneRef.current;
        let animatingTransition = false;
        if (api?.transitionTarget) {
          const lambda = 7.5;
          camera.position.x = THREE.MathUtils.damp(
            camera.position.x,
            api.transitionTarget.pos.x,
            lambda,
            dt,
          );
          camera.position.y = THREE.MathUtils.damp(
            camera.position.y,
            api.transitionTarget.pos.y,
            lambda,
            dt,
          );
          camera.position.z = THREE.MathUtils.damp(
            camera.position.z,
            api.transitionTarget.pos.z,
            lambda,
            dt,
          );
          controls.target.x = THREE.MathUtils.damp(
            controls.target.x,
            api.transitionTarget.target.x,
            lambda,
            dt,
          );
          controls.target.y = THREE.MathUtils.damp(
            controls.target.y,
            api.transitionTarget.target.y,
            lambda,
            dt,
          );
          controls.target.z = THREE.MathUtils.damp(
            controls.target.z,
            api.transitionTarget.target.z,
            lambda,
            dt,
          );
          const dist =
            camera.position.distanceTo(api.transitionTarget.pos) +
            controls.target.distanceTo(api.transitionTarget.target);
          if (dist < 0.01) {
            camera.position.copy(api.transitionTarget.pos);
            controls.target.copy(api.transitionTarget.target);
            api.transitionTarget = null;
          } else {
            animatingTransition = true;
          }
        }

        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || animatingTransition) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    controls.addEventListener('change', requestRender);
    controls.addEventListener('start', () => {
      if (sceneRef.current) sceneRef.current.transitionTarget = null;
    });

    sceneRef.current = {
      renderer,
      scene,
      camera,
      controls,
      keyLight,
      fillLight,
      hemiLight,
      rimLight,
      shadowFloor,
      designCanvas,
      designTexture,
      model: null,
      currentProductType: null,
      isSoftwareGl,
      maxAnisotropy,
      requestRender,
      transitionTarget: null,
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 800;
      const h = Math.max(1, container.clientHeight || 600);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    requestRender();

    return () => {
      ro.disconnect();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', handleLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleRestored);
      sceneRef.current?.model?.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      shadowFloorGeo.dispose();
      shadowFloorMat.dispose();
      shadowTex.dispose();
      designTexture.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneRef.current = null;
    };
  }, []);

  // Swap 3D product model when product type changes
  useEffect(() => {
    const api = sceneRef.current;
    if (!api) return;

    if (api.currentProductType !== product.id) {
      if (api.model) {
        api.scene.remove(api.model.group);
        api.model.dispose();
      }
      const built = createProductModel(product.id, api.designTexture, api.maxAnisotropy);
      built.applyFinish(activeFinish);
      api.scene.add(built.group);
      api.model = built;
      api.currentProductType = product.id;

      // Scale soft contact shadow to match product footprint
      const shadowScale = product.id === 'mug' ? 0.72 : product.id === 'pillow' ? 0.92 : 0.98;
      api.shadowFloor.scale.set(shadowScale, shadowScale, 1);

      const hero = CAMERA_PRESETS[product.id][0];
      api.camera.position.set(...hero.position);
      api.controls.target.set(...hero.target);
      api.transitionTarget = null;
      setActivePresetId(hero.id);
    } else if (api.model) {
      api.model.applyFinish(activeFinish);
    }

    api.requestRender();
  }, [product.id, activeFinish]);

  // Re-composite live CanvasTexture whenever design layers or background change
  useEffect(() => {
    let cancelled = false;
    const api = sceneRef.current;
    if (!api) return;

    void renderDesignToCanvas(api.designCanvas, product, backgroundColor, layers).then(() => {
      if (cancelled || !sceneRef.current) return;
      api.designTexture.needsUpdate = true;
      api.requestRender();
    });

    return () => {
      cancelled = true;
    };
  }, [product, backgroundColor, layers]);

  // Apply lighting preset
  useEffect(() => {
    const api = sceneRef.current;
    if (!api) return;

    if (lightPreset === 'gallery') {
      api.scene.background = new THREE.Color(0xefeee9);
      api.scene.fog = new THREE.Fog(0xefeee9, 10, 26);
      api.keyLight.color.setHex(0xfff6e9);
      api.keyLight.intensity = 1.8;
      api.fillLight.intensity = 0.65;
      api.hemiLight.intensity = 0.95;
      api.rimLight.intensity = 0.55;
    } else if (lightPreset === 'daylight') {
      api.scene.background = new THREE.Color(0xf6f7f8);
      api.scene.fog = new THREE.Fog(0xf6f7f8, 12, 28);
      api.keyLight.color.setHex(0xffffff);
      api.keyLight.intensity = 2.05;
      api.fillLight.intensity = 0.85;
      api.hemiLight.intensity = 1.1;
      api.rimLight.intensity = 0.45;
    } else {
      api.scene.background = new THREE.Color(0x1e2124);
      api.scene.fog = new THREE.Fog(0x1e2124, 10, 24);
      api.keyLight.color.setHex(0xffeed8);
      api.keyLight.intensity = 2.2;
      api.fillLight.intensity = 0.35;
      api.hemiLight.intensity = 0.42;
      api.rimLight.intensity = 1.1;
    }
    api.requestRender();
  }, [lightPreset]);

  const jumpToPreset = (preset: CameraPreset) => {
    const api = sceneRef.current;
    if (!api) return;
    setActivePresetId(preset.id);
    if (api.isSoftwareGl) {
      api.camera.position.set(...preset.position);
      api.controls.target.set(...preset.target);
      api.transitionTarget = null;
      api.requestRender();
    } else {
      api.transitionTarget = {
        pos: new THREE.Vector3(...preset.position),
        target: new THREE.Vector3(...preset.target),
      };
      api.requestRender();
    }
  };

  const handleExportGlb = () => {
    const api = sceneRef.current;
    if (!api?.model) return;
    const exporter = new GLTFExporter();
    exporter.parse(
      api.model.group,
      (result) => {
        if (result instanceof ArrayBuffer) {
          const blob = new Blob([result], { type: 'model/gltf-binary' });
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `keepsake-${product.id}.glb`;
          link.click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          onNotify(`Exported keepsake-${product.id}.glb for AR viewers`);
        }
      },
      () => onNotify('Could not export 3D model.'),
      { binary: true },
    );
  };

  const presets = CAMERA_PRESETS[product.id];
  const isDark = lightPreset === 'moody';

  return (
    <div className="relative flex-1 w-full min-h-0 overflow-hidden bg-[#EFEEE9]">
      {/* Isolated WebGL canvas container */}
      <div ref={mountRef} className="w-full h-full" />

      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#EFEEE9] text-[#18181B]">
          <div className="text-center space-y-2 p-6">
            <p className="font-display text-xl">3D view paused</p>
            <p className="text-sm text-[#5D5D64]">WebGL context was interrupted. Return to Studio or reload.</p>
          </div>
        </div>
      )}

      {/* Quiet top-left specification title (zero occlusion) */}
      <div
        className={`absolute top-5 left-6 pointer-events-none select-none ${
          isDark ? 'text-white' : 'text-[#18181B]'
        }`}
      >
        <div className="font-display text-[22px] font-medium leading-tight tracking-[-0.015em]">
          {product.name}
        </div>
        <div
          className={`mt-0.5 text-[12px] font-mono tabular-nums ${
            isDark ? 'text-white/65' : 'text-[#5D5D64]'
          }`}
        >
          {activeFinish.name} · {product.realWidthCm} × {product.realHeightCm} cm · Drag to orbit
        </div>
      </div>

      {/* Collapsible unified bottom control dock (zero backdrop-blur over WebGL) */}
      <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center max-w-[94vw]">
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          className={`mb-1.5 px-3 py-1 rounded-full text-[11.5px] font-medium border flex items-center gap-1 cursor-pointer transition-colors ${
            isDark
              ? 'bg-[#1D2024]/95 text-white/85 border-white/15 hover:bg-[#262A2F]'
              : 'bg-white/95 text-[#5D5D64] border-[rgba(24,24,27,0.12)] hover:text-[#18181B]'
          }`}
        >
          {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          <span>{dockOpen ? 'Hide controls' : 'Show controls'}</span>
        </button>

        {dockOpen && (
          <div
            className={`rounded-2xl border shadow-[0_14px_40px_rgba(0,0,0,0.12)] px-4 py-2.5 flex items-center gap-4 overflow-x-auto max-w-[94vw] ${
              isDark
                ? 'bg-[#1D2024]/95 border-white/12 text-white'
                : 'bg-[#FFFFFF]/95 border-[rgba(24,24,27,0.12)] text-[#18181B]'
            }`}
          >
            {/* Product switcher */}
            <div className="flex items-center gap-1 shrink-0">
              {PRODUCT_LIST.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectProduct(p.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-[12px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    p.id === product.id
                      ? 'bg-[#1F4E46] text-white'
                      : isDark
                        ? 'text-white/70 hover:text-white'
                        : 'text-[#5D5D64] hover:text-[#18181B]'
                  }`}
                >
                  {p.shortName}
                </button>
              ))}
            </div>

            <div className={`w-px h-6 shrink-0 ${isDark ? 'bg-white/15' : 'bg-[rgba(24,24,27,0.1)]'}`} />

            {/* Finish swatches */}
            <div className="flex items-center gap-1.5 shrink-0">
              {product.finishes.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onSelectFinish(f.id)}
                  title={f.name}
                  aria-label={`Select finish ${f.name}`}
                  className={`w-6 h-6 rounded-full border transition-transform cursor-pointer ${
                    f.id === activeFinish.id
                      ? 'border-[#1F4E46] ring-2 ring-[#1F4E46]/35 scale-110'
                      : 'border-[rgba(24,24,27,0.2)] hover:scale-105'
                  }`}
                  style={{ backgroundColor: f.swatch }}
                />
              ))}
            </div>

            <div className={`w-px h-6 shrink-0 ${isDark ? 'bg-white/15' : 'bg-[rgba(24,24,27,0.1)]'}`} />

            {/* Camera presets */}
            <div className="flex items-center gap-1 shrink-0">
              {presets.map((pr) => (
                <button
                  key={pr.id}
                  type="button"
                  onClick={() => jumpToPreset(pr)}
                  className={`px-2.5 py-1.5 rounded-lg text-[12px] whitespace-nowrap transition-colors cursor-pointer ${
                    activePresetId === pr.id
                      ? isDark
                        ? 'bg-white/15 text-white font-medium'
                        : 'bg-[#EFEFEA] text-[#18181B] font-medium'
                      : isDark
                        ? 'text-white/65 hover:text-white'
                        : 'text-[#5D5D64] hover:text-[#18181B]'
                  }`}
                >
                  {pr.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => jumpToPreset(presets[0])}
                aria-label="Reset camera"
                className={`p-1.5 rounded-lg cursor-pointer ${
                  isDark ? 'text-white/70 hover:text-white' : 'text-[#5D5D64] hover:text-[#18181B]'
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className={`w-px h-6 shrink-0 ${isDark ? 'bg-white/15' : 'bg-[rgba(24,24,27,0.1)]'}`} />

            {/* Lighting preset */}
            <button
              type="button"
              onClick={() =>
                setLightPreset((prev) =>
                  prev === 'gallery' ? 'daylight' : prev === 'daylight' ? 'moody' : 'gallery',
                )
              }
              className={`px-2.5 py-1.5 rounded-lg text-[12px] font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                isDark
                  ? 'bg-white/10 text-white hover:bg-white/15'
                  : 'bg-[#F3F3EF] text-[#18181B] hover:bg-[#E8E8E2]'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span className="capitalize">{lightPreset}</span>
            </button>

            {/* AR & Export actions */}
            <button
              type="button"
              onClick={handleExportGlb}
              className={`px-2.5 py-1.5 rounded-lg text-[12px] font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                isDark
                  ? 'bg-white/10 text-white hover:bg-white/15'
                  : 'bg-[#F3F3EF] text-[#18181B] hover:bg-[#E8E8E2]'
              }`}
            >
              <Download className="w-3.5 h-3.5" />
              <span>.GLB</span>
            </button>
            <button
              type="button"
              onClick={onSwitchToAr}
              className="px-3 py-1.5 rounded-lg text-[12px] font-medium bg-[#1F4E46] hover:bg-[#173D37] text-white flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Place in AR</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
