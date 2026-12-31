import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Camera, CameraOff, RotateCcw } from 'lucide-react';
import { renderDesignToCanvas } from '../lib/renderDesignCanvas';
import { createContactShadowTexture } from '../three/proceduralTextures';
import { BuiltProductModel, createProductModel } from '../three/productModels';
import { CanvasLayer, ProductFinish, ProductSpec } from '../types/studio';

interface ArViewerProps {
  product: ProductSpec;
  activeFinish: ProductFinish;
  backgroundColor: string;
  layers: CanvasLayer[];
  onBackToStudio: () => void;
}

export const ArViewer: React.FC<ArViewerProps> = ({
  product,
  activeFinish,
  backgroundColor,
  layers,
  onBackToStudio,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraState, setCameraState] = useState<'idle' | 'active' | 'denied'>('idle');
  const [scale, setScale] = useState(1.0);
  const [yawDeg, setYawDeg] = useState(-16);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(
    null,
  );

  const modelRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    pivot: THREE.Group;
    model: BuiltProductModel | null;
    designCanvas: HTMLCanvasElement;
    designTexture: THREE.CanvasTexture;
    requestRender: () => void;
  } | null>(null);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraState('active');
    } catch {
      setCameraState('denied');
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraState('idle');
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  // Transparent WebGL overlay stage for AR product placement
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.setSize(host.clientWidth || 800, host.clientHeight || 600);
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      36,
      (host.clientWidth || 800) / Math.max(1, host.clientHeight || 600),
      0.1,
      50,
    );
    camera.position.set(0, 1.35, 5.2);
    camera.lookAt(0, 0.95, 0);

    const hemi = new THREE.HemisphereLight(0xffffff, 0xcac4b8, 1.05);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfff8ee, 1.75);
    key.position.set(4, 6, 5);
    scene.add(key);

    const pivot = new THREE.Group();
    scene.add(pivot);

    const shadowTex = createContactShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(3.0, 3.0);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    });
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.y = 0.004;
    pivot.add(shadowMesh);

    const designCanvas = document.createElement('canvas');
    designCanvas.width = product.canvasWidth;
    designCanvas.height = product.canvasHeight;
    const designTexture = new THREE.CanvasTexture(designCanvas);
    designTexture.colorSpace = THREE.SRGBColorSpace;
    designTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();

    const built = createProductModel(
      product.id,
      designTexture,
      renderer.capabilities.getMaxAnisotropy(),
    );
    built.applyFinish(activeFinish);
    pivot.add(built.group);

    let raf = 0;
    const requestRender = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        renderer.render(scene, camera);
      });
    };

    modelRef.current = {
      renderer,
      scene,
      camera,
      pivot,
      model: built,
      designCanvas,
      designTexture,
      requestRender,
    };

    void renderDesignToCanvas(designCanvas, product, backgroundColor, layers).then(() => {
      designTexture.needsUpdate = true;
      requestRender();
    });

    const ro = new ResizeObserver(() => {
      const w = host.clientWidth || 800;
      const h = Math.max(1, host.clientHeight || 600);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    });
    ro.observe(host);

    return () => {
      ro.disconnect();
      cancelAnimationFrame(raf);
      built.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      shadowTex.dispose();
      designTexture.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
      modelRef.current = null;
    };
    // Rebuild cleanly when product switches
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.id]);

  // Update texture & finish live
  useEffect(() => {
    const api = modelRef.current;
    if (!api) return;
    api.model?.applyFinish(activeFinish);
    void renderDesignToCanvas(api.designCanvas, product, backgroundColor, layers).then(() => {
      api.designTexture.needsUpdate = true;
      api.requestRender();
    });
  }, [activeFinish, product, backgroundColor, layers]);

  // Apply placement transform
  useEffect(() => {
    const api = modelRef.current;
    if (!api) return;
    api.pivot.scale.setScalar(scale);
    api.pivot.rotation.y = (yawDeg * Math.PI) / 180;
    api.pivot.position.set(offset.x, offset.y, 0);
    api.requestRender();
  }, [scale, yawDeg, offset]);

  return (
    <div className="relative flex-1 w-full min-h-0 overflow-hidden bg-[#DDDAD2]">
      {/* Architectural room backdrop when live camera is off */}
      <div
        className={`absolute inset-0 transition-opacity duration-300 ${
          cameraState === 'active' ? 'opacity-0' : 'opacity-100'
        }`}
        style={{
          background:
            'linear-gradient(180deg, #E7E4DC 0%, #E7E4DC 58%, #CFC9BC 58.2%, #BEB7A8 100%)',
        }}
      >
        {/* Subtle tabletop horizon line & window light patch */}
        <div
          className="absolute top-[12%] right-[14%] w-[28vw] h-[40vh] opacity-35 pointer-events-none"
          style={{
            background: 'linear-gradient(135deg, #FFFFFF 0%, rgba(255,255,255,0) 75%)',
            transform: 'skewX(-12deg)',
          }}
        />
      </div>

      {/* Live Camera Video Stream */}
      <video
        ref={videoRef}
        playsInline
        muted
        className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
          cameraState === 'active' ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      />

      {/* Interactive Transparent 3D Overlay */}
      <div
        ref={canvasHostRef}
        className="absolute inset-0 cursor-grab active:cursor-grabbing"
        onPointerDown={(e) => {
          dragRef.current = {
            startX: e.clientX,
            startY: e.clientY,
            origX: offset.x,
            origY: offset.y,
          };
        }}
        onPointerMove={(e) => {
          if (!dragRef.current) return;
          const dx = (e.clientX - dragRef.current.startX) / 140;
          const dy = -(e.clientY - dragRef.current.startY) / 140;
          setOffset({
            x: Math.max(-2.2, Math.min(2.2, dragRef.current.origX + dx)),
            y: Math.max(-1.0, Math.min(1.4, dragRef.current.origY + dy)),
          });
        }}
        onPointerUp={() => {
          dragRef.current = null;
        }}
        onPointerLeave={() => {
          dragRef.current = null;
        }}
      />

      {/* Quiet top-left label */}
      <div className="absolute top-5 left-6 pointer-events-none select-none">
        <div className="font-display text-[22px] font-medium text-[#18181B] leading-tight">
          AR Room Placement
        </div>
        <div className="mt-0.5 text-[12px] font-mono tabular-nums text-[#4E4E55]">
          {product.name} · True scale {Math.round(product.realWidthCm * scale)} ×{' '}
          {Math.round(product.realHeightCm * scale)} cm · Drag to position
        </div>
      </div>

      {/* Bottom Placement Control Bar */}
      <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-20 max-w-[94vw] rounded-2xl bg-white/95 border border-[rgba(24,24,27,0.12)] shadow-[0_14px_40px_rgba(0,0,0,0.12)] px-4 py-3 flex flex-wrap sm:flex-nowrap items-center gap-4">
        {cameraState === 'active' ? (
          <button
            type="button"
            onClick={stopCamera}
            className="px-3.5 py-2 rounded-lg text-[12.5px] font-medium bg-[#2B2B30] text-white flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <CameraOff className="w-4 h-4" />
            <span>Stop Camera</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void startCamera()}
            className="px-3.5 py-2 rounded-lg text-[12.5px] font-medium bg-[#1F4E46] hover:bg-[#173D37] text-white flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Camera className="w-4 h-4" />
            <span>{cameraState === 'denied' ? 'Retry Camera' : 'Enable Live Camera'}</span>
          </button>
        )}

        <div className="w-px h-6 bg-[rgba(24,24,27,0.1)] hidden sm:block" />

        <div className="flex items-center gap-2 min-w-[130px]">
          <span className="text-[11.5px] text-[#5D5D64] whitespace-nowrap">Scale</span>
          <input
            type="range"
            min={0.5}
            max={1.6}
            step={0.05}
            value={scale}
            onChange={(e) => setScale(Number(e.target.value))}
            className="studio-range"
          />
          <span className="text-[11.5px] font-mono tabular-nums text-[#18181B] w-9 text-right">
            {Math.round(scale * 100)}%
          </span>
        </div>

        <div className="flex items-center gap-2 min-w-[135px]">
          <span className="text-[11.5px] text-[#5D5D64] whitespace-nowrap">Angle</span>
          <input
            type="range"
            min={-180}
            max={180}
            step={1}
            value={yawDeg}
            onChange={(e) => setYawDeg(Number(e.target.value))}
            className="studio-range"
          />
        </div>

        <button
          type="button"
          onClick={() => {
            setScale(1);
            setYawDeg(-16);
            setOffset({ x: 0, y: 0 });
          }}
          aria-label="Reset AR placement"
          className="p-2 rounded-lg text-[#5D5D64] hover:text-[#18181B] hover:bg-[#F2F2EE] cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onBackToStudio}
          className="px-3 py-2 rounded-lg text-[12.5px] font-medium border border-[rgba(24,24,27,0.14)] text-[#18181B] hover:bg-[#F2F2EE] whitespace-nowrap cursor-pointer"
        >
          Edit Design
        </button>
      </div>

      {cameraState === 'denied' && (
        <div className="absolute top-5 right-6 max-w-xs rounded-xl bg-white/95 border border-[rgba(24,24,27,0.12)] px-3.5 py-2.5 text-[12px] text-[#5D5D64] leading-relaxed">
          Camera access was unavailable. Showing the room tabletop backdrop at real-world scale.
        </div>
      )}
    </div>
  );
};
