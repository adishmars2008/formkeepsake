import React from 'react';
import { ViewMode } from '../types/studio';

interface BlueprintViewProps {
  onSelectView: (view: ViewMode) => void;
}

const ARCH_LAYERS = [
  {
    index: '01',
    title: 'Canva-Style Design Frontend',
    detail:
      'React + TypeScript workspace with normalized (0–1) layer coordinates, pointer-captured drag/resize/rotate handles, inline text editing, undo/redo history, and print-accurate bleed & safe-zone overlays.',
    stack: 'React 19 · Tailwind v4 · HTML5 2D Canvas Compositor',
  },
  {
    index: '02',
    title: 'Ephemeral Session Image Engine',
    detail:
      'Zero-persistence photo handling. Uploaded customer photos become in-memory Blob Object URLs keyed to a random session ID. Nothing touches localStorage, cookies, or a database; pagehide/beforeunload and Finish automatically revoke every URL.',
    stack: 'ObjectURL Registry · RAM-only Buffers · Auto-Purge Hook',
  },
  {
    index: '03',
    title: 'Real-Time 3D & AR Pipeline',
    detail:
      'The 2D compositor outputs an offscreen HTMLCanvasElement mapped directly as a Three.js sRGB CanvasTexture onto composite PBR geometries (Photoframe, Lathe Mug, Sculpted Pillow) with RoomEnvironment reflections and GLTFExporter for AR.',
    stack: 'Three.js WebGL2 · RoomEnvironment · WebRTC AR Overlay · .GLB',
  },
  {
    index: '04',
    title: 'Print-Ready Fulfillment Hand-off',
    detail:
      'At checkout/finish, the client exports a full-resolution 300 DPI PNG proof matching exact millimeter print bounds (plus trim bleed) and sends only the one-time order payload through a short-lived signed URL purged after RIP ingestion.',
    stack: 'PNG 300 DPI · Ephemeral Signed TTL (15m) · Post-Print Wipe',
  },
];

const USER_FLOWS = [
  {
    step: '1. Select Product & Format',
    copy: 'Choose Photoframe (8×10 in), Ceramic Mug (11 oz wrap), or Throw Pillow (18×18 in). Print margins, aspect ratio, and 3D model update simultaneously.',
  },
  {
    step: '2. Start From Template or Blank',
    copy: 'Pick a curated editorial template pre-aligned to safe print margins or clear layers to compose from scratch.',
  },
  {
    step: '3. Upload Private Session Photos',
    copy: 'Drag photos onto the canvas or into the Uploads drawer. They stay in browser RAM with a live session ID and zero server upload during design.',
  },
  {
    step: '4. Customize Typography & Finishes',
    copy: 'Scale, rotate, align, adjust corner radius/filters, swap frame wood, ceramic glaze, or linen piping finishes in real time.',
  },
  {
    step: '5. Inspect in 3D & Live AR',
    copy: 'Orbit the customized 3D product under studio lighting, export a .GLB asset, or open AR View to preview true-scale placement on a real tabletop.',
  },
  {
    step: '6. Export Proof & Auto-Purge',
    copy: 'Download the high-res print proof and end the session—immediately revoking every temporary photo Object URL from memory.',
  },
];

const CLEANUP_SNIPPET = `class EphemeralSessionAssetManager {
  private assets = new Map<string, SessionAsset>();

  initAutoCleanup(): () => void {
    const onExit = () => this.purgeAll('tab-exit');
    window.addEventListener('pagehide', onExit);
    window.addEventListener('beforeunload', onExit);
    return () => {
      window.removeEventListener('pagehide', onExit);
      window.removeEventListener('beforeunload', onExit);
    };
  }

  async registerFile(file: File): Promise<SessionAsset> {
    const objectUrl = URL.createObjectURL(file); // RAM-only, never persisted
    const asset = { id: crypto.randomUUID(), objectUrl, sizeBytes: file.size };
    this.assets.set(asset.id, asset);
    return asset;
  }

  purgeAll(_reason: 'manual' | 'finish' | 'tab-exit'): number {
    const count = this.assets.size;
    for (const asset of this.assets.values()) {
      URL.revokeObjectURL(asset.objectUrl); // Immediate memory release
    }
    this.assets.clear();
    return count;
  }
}`;

const CANVAS_SNIPPET = `// Normalized (0..1) coordinates guarantee 2D canvas ↔ 3D texture parity
export async function renderDesignToCanvas(
  canvas: HTMLCanvasElement,
  product: ProductSpec,
  backgroundColor: string,
  layers: CanvasLayer[],
) {
  canvas.width = product.canvasWidth;   // e.g. 1680×760 for 11oz mug wrap
  canvas.height = product.canvasHeight;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = backgroundColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (const layer of layers.filter(l => l.visible !== false)) {
    ctx.save();
    ctx.translate(layer.x * canvas.width, layer.y * canvas.height);
    ctx.rotate((layer.rotation * Math.PI) / 180);
    // Composite image (cover/contain + filter), vector shape, or typography
    ctx.restore();
  }
  // Connected directly to Three.js: designTexture.needsUpdate = true;
}`;

export const BlueprintView: React.FC<BlueprintViewProps> = ({ onSelectView }) => {
  return (
    <div className="flex-1 overflow-y-auto studio-scroll bg-[#F5F5F2]">
      <div className="max-w-5xl mx-auto px-6 lg:px-10 py-12 lg:py-16 space-y-16">
        {/* Intro */}
        <section className="space-y-4 max-w-2xl">
          <div className="text-[12px] font-mono text-[#1F4E46] tracking-[0.06em]">
            Technical Architecture Specification
          </div>
          <h1 className="font-display text-[36px] sm:text-[42px] font-medium leading-[1.1] tracking-[-0.02em] text-[#18181B] [text-wrap:balance]">
            System blueprint for ephemeral gift customization
          </h1>
          <p className="text-[15.5px] leading-[1.65] text-[#5D5D64]">
            A visual overview of the exact frontend canvas engine, single-session privacy lifecycle, and real-time 3D/AR rendering pipeline powering this studio.
          </p>
          <div className="pt-2 flex items-center gap-3">
            <button
              type="button"
              onClick={() => onSelectView('studio')}
              className="px-4 py-2 rounded-lg text-[13px] font-medium bg-[#1F4E46] text-white hover:bg-[#173D37] cursor-pointer"
            >
              Open Design Studio
            </button>
            <button
              type="button"
              onClick={() => onSelectView('preview3d')}
              className="px-4 py-2 rounded-lg text-[13px] font-medium bg-white border border-[rgba(24,24,27,0.14)] text-[#18181B] hover:bg-[#F0F0EC] cursor-pointer"
            >
              Inspect 3D Engine
            </button>
          </div>
        </section>

        {/* System Architecture */}
        <section className="space-y-6">
          <div className="border-b border-[rgba(24,24,27,0.1)] pb-3 flex items-baseline justify-between">
            <h2 className="font-display text-[24px] font-medium text-[#18181B]">
              01. High-level system architecture
            </h2>
            <span className="text-[12px] text-[#86868D]">4 core subsystems</span>
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            {ARCH_LAYERS.map((layer) => (
              <article
                key={layer.index}
                className="bg-white rounded-xl border border-[rgba(24,24,27,0.09)] p-6 space-y-3"
              >
                <div className="text-[12px] font-mono tabular-nums text-[#86868D]">
                  {layer.index}
                </div>
                <h3 className="text-[17px] font-semibold text-[#18181B] leading-snug">
                  {layer.title}
                </h3>
                <p className="text-[13.5px] leading-[1.6] text-[#5D5D64]">
                  {layer.detail}
                </p>
                <div className="pt-2 border-t border-[rgba(24,24,27,0.07)] text-[11.5px] font-mono text-[#1F4E46]">
                  {layer.stack}
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Key User Flows */}
        <section className="space-y-6">
          <div className="border-b border-[rgba(24,24,27,0.1)] pb-3 flex items-baseline justify-between">
            <h2 className="font-display text-[24px] font-medium text-[#18181B]">
              02. End-to-end user flow
            </h2>
            <span className="text-[12px] text-[#86868D]">Selection to AR &amp; cleanup</span>
          </div>

          <ol className="divide-y divide-[rgba(24,24,27,0.09)] bg-white rounded-xl border border-[rgba(24,24,27,0.09)]">
            {USER_FLOWS.map((item) => (
              <li
                key={item.step}
                className="px-6 py-4 grid sm:grid-cols-[240px_1fr] gap-2 sm:gap-6 items-baseline"
              >
                <span className="text-[14px] font-semibold text-[#18181B]">
                  {item.step}
                </span>
                <span className="text-[13.5px] leading-relaxed text-[#5D5D64]">
                  {item.copy}
                </span>
              </li>
            ))}
          </ol>
        </section>

        {/* Code Snippets */}
        <section className="space-y-6">
          <div className="border-b border-[rgba(24,24,27,0.1)] pb-3">
            <h2 className="font-display text-[24px] font-medium text-[#18181B]">
              03. Reference implementation snippets
            </h2>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <div className="space-y-2.5">
              <div className="text-[13px] font-semibold text-[#18181B]">
                Session-based image cleanup engine
              </div>
              <pre className="rounded-xl bg-[#18181B] text-[#E4E4E7] p-5 text-[11.5px] leading-[1.65] font-mono overflow-x-auto">
                <code>{CLEANUP_SNIPPET}</code>
              </pre>
            </div>
            <div className="space-y-2.5">
              <div className="text-[13px] font-semibold text-[#18181B]">
                Canvas compositor synced to Three.js texture
              </div>
              <pre className="rounded-xl bg-[#18181B] text-[#E4E4E7] p-5 text-[11.5px] leading-[1.65] font-mono overflow-x-auto">
                <code>{CANVAS_SNIPPET}</code>
              </pre>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
