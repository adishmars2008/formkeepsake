import React, { useRef } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Copy,
  Crosshair,
  Trash2,
  Upload,
} from 'lucide-react';
import { TEXT_COLOR_SWATCHES } from '../data/products';
import {
  CanvasLayer,
  FontFamilyKey,
  ImageFilterKey,
  ProductFinish,
  ProductSpec,
} from '../types/studio';

interface InspectorBarProps {
  product: ProductSpec;
  activeFinish: ProductFinish;
  onSelectFinish: (finishId: string) => void;
  selectedLayer: CanvasLayer | null;
  onUpdateLayer: (id: string, patch: Partial<CanvasLayer>, commit?: boolean) => void;
  onDuplicateLayer: (id: string) => void;
  onCenterLayer: (id: string) => void;
  onDeleteLayer: (id: string) => void;
  onReplaceImageLayer: (id: string, file: File) => Promise<void>;
  onOpen3D: () => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

const FONT_OPTIONS: FontFamilyKey[] = ['Fraunces', 'DM Sans', 'IBM Plex Mono', 'Georgia'];
const FILTER_OPTIONS: { id: ImageFilterKey; label: string }[] = [
  { id: 'none', label: 'Original' },
  { id: 'warm', label: 'Warm' },
  { id: 'mono', label: 'Mono' },
  { id: 'muted', label: 'Muted' },
  { id: 'crisp', label: 'Crisp' },
];

export const InspectorBar: React.FC<InspectorBarProps> = ({
  product,
  activeFinish,
  onSelectFinish,
  selectedLayer,
  onUpdateLayer,
  onDuplicateLayer,
  onCenterLayer,
  onDeleteLayer,
  onReplaceImageLayer,
  onOpen3D,
  mobileOpen = false,
  onCloseMobile,
}) => {
  const replaceInputRef = useRef<HTMLInputElement>(null);
  return (
    <aside
      className={`${
        mobileOpen
          ? 'fixed inset-y-0 right-0 z-40 flex shadow-[0_0_40px_rgba(0,0,0,0.18)]'
          : 'hidden xl:flex'
      } w-[278px] shrink-0 bg-[#FFFFFF] border-l border-[rgba(24,24,27,0.09)] flex-col h-full min-h-0`}
    >
      <div className="px-4 py-3.5 border-b border-[rgba(24,24,27,0.07)] flex items-center justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <h2 className="text-[13.5px] font-semibold text-[#18181B]">
            {selectedLayer ? 'Layer settings' : 'Product specs'}
          </h2>
          <span className="text-[11px] text-[#86868D] capitalize">
            {selectedLayer ? selectedLayer.type : product.shortName}
          </span>
        </div>
        {mobileOpen && onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="xl:hidden text-[12px] font-medium text-[#1F4E46] hover:underline cursor-pointer"
          >
            Done
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto studio-scroll p-4 space-y-5">
        {!selectedLayer ? (
          <>
            <div className="space-y-1.5">
              <div className="font-display text-[19px] font-medium text-[#18181B] leading-tight">
                {product.name}
              </div>
              <p className="text-[12.5px] leading-relaxed text-[#5D5D64]">
                {product.materialNote}
              </p>
            </div>

            <div className="pt-4 border-t border-[rgba(24,24,27,0.07)] space-y-2.5 text-[12.5px]">
              <div className="flex items-center justify-between">
                <span className="text-[#5D5D64]">Print boundary</span>
                <span className="font-mono tabular-nums text-[11.5px] text-[#18181B]">
                  {product.printWidthMm} × {product.printHeightMm} mm
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#5D5D64]">Resolution</span>
                <span className="font-mono tabular-nums text-[11.5px] text-[#18181B]">
                  {product.dpi} DPI
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#5D5D64]">Physical size</span>
                <span className="font-mono tabular-nums text-[11.5px] text-[#18181B]">
                  {product.realWidthCm} × {product.realHeightCm} cm
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#5D5D64]">Unit price</span>
                <span className="font-mono tabular-nums font-medium text-[#18181B]">
                  ${product.price}.00
                </span>
              </div>
            </div>

            <div className="pt-4 border-t border-[rgba(24,24,27,0.07)] space-y-2.5">
              <div className="flex items-baseline justify-between">
                <span className="text-[12px] font-medium text-[#18181B]">Material finish</span>
                <span className="text-[11.5px] text-[#5D5D64]">{activeFinish.name}</span>
              </div>
              <div className="flex items-center gap-2">
                {product.finishes.map((f) => {
                  const active = f.id === activeFinish.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => onSelectFinish(f.id)}
                      title={f.name}
                      aria-label={`Finish ${f.name}`}
                      className={`w-9 h-9 rounded-full border transition-transform cursor-pointer ${
                        active
                          ? 'border-[#1F4E46] ring-2 ring-[#1F4E46]/30 scale-105'
                          : 'border-[rgba(24,24,27,0.18)] hover:scale-105'
                      }`}
                      style={{ backgroundColor: f.swatch }}
                    />
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-[rgba(24,24,27,0.07)]">
              <button
                type="button"
                onClick={onOpen3D}
                className="w-full py-2.5 px-4 text-[13px] font-medium text-[#18181B] bg-[#F5F5F2] hover:bg-[#EAEAE5] border border-[rgba(24,24,27,0.12)] rounded-lg transition-colors cursor-pointer"
              >
                Inspect on 3D Model
              </button>
              <p className="mt-2.5 text-[11.5px] text-[#86868D] leading-relaxed">
                Select any photo, text, or graphic on the canvas to adjust sizing, rotation, color, or filters.
              </p>
            </div>
          </>
        ) : (
          <>
            {/* Quick actions */}
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => onCenterLayer(selectedLayer.id)}
                className="py-2 px-2 rounded-lg border border-[rgba(24,24,27,0.1)] hover:border-[rgba(24,24,27,0.28)] text-[11.5px] font-medium text-[#18181B] flex items-center justify-center gap-1 cursor-pointer"
              >
                <Crosshair className="w-3.5 h-3.5" />
                Center
              </button>
              <button
                type="button"
                onClick={() => onDuplicateLayer(selectedLayer.id)}
                className="py-2 px-2 rounded-lg border border-[rgba(24,24,27,0.1)] hover:border-[rgba(24,24,27,0.28)] text-[11.5px] font-medium text-[#18181B] flex items-center justify-center gap-1 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                Copy
              </button>
              <button
                type="button"
                onClick={() => onDeleteLayer(selectedLayer.id)}
                className="py-2 px-2 rounded-lg border border-[rgba(24,24,27,0.1)] hover:border-[#8C3B3B] hover:text-[#8C3B3B] text-[11.5px] font-medium text-[#5D5D64] flex items-center justify-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </button>
            </div>

            {/* Transform sliders */}
            <div className="pt-4 border-t border-[rgba(24,24,27,0.07)] space-y-3.5">
              <div className="space-y-1.5">
                <div className="flex justify-between text-[12px]">
                  <span className="text-[#5D5D64]">Opacity</span>
                  <span className="font-mono tabular-nums text-[#18181B]">
                    {Math.round(selectedLayer.opacity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.05}
                  max={1}
                  step={0.01}
                  value={selectedLayer.opacity}
                  onChange={(e) =>
                    onUpdateLayer(selectedLayer.id, { opacity: Number(e.target.value) }, false)
                  }
                  onMouseUp={() => onUpdateLayer(selectedLayer.id, {}, true)}
                  className="studio-range"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-[12px]">
                  <span className="text-[#5D5D64]">Rotation</span>
                  <span className="font-mono tabular-nums text-[#18181B]">
                    {Math.round(selectedLayer.rotation)}°
                  </span>
                </div>
                <input
                  type="range"
                  min={-180}
                  max={180}
                  step={1}
                  value={selectedLayer.rotation}
                  onChange={(e) =>
                    onUpdateLayer(selectedLayer.id, { rotation: Number(e.target.value) }, false)
                  }
                  onMouseUp={() => onUpdateLayer(selectedLayer.id, {}, true)}
                  className="studio-range"
                />
              </div>
            </div>

            {/* Image controls */}
            {selectedLayer.type === 'image' && (
              <div className="pt-4 border-t border-[rgba(24,24,27,0.07)] space-y-4">
                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => replaceInputRef.current?.click()}
                    className="w-full py-2 px-3 rounded-lg bg-[#F3F7F6] hover:bg-[#E7EEEC] border border-[#1F4E46]/20 text-[12.5px] font-medium text-[#1F4E46] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Replace photo</span>
                  </button>
                  <p className="text-[11px] text-[#86868D] leading-snug">
                    Swaps in your photo while preserving template crop and position. Deleted when you exit.
                  </p>
                  <input
                    ref={replaceInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        void onReplaceImageLayer(selectedLayer.id, file);
                        e.target.value = '';
                      }
                    }}
                  />
                </div>

                <div className="space-y-2">
                  <span className="text-[12px] font-medium text-[#18181B]">Image fit</span>
                  <div className="grid grid-cols-2 gap-1 p-1 bg-[#F2F2EE] rounded-lg">
                    {(['cover', 'contain'] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => onUpdateLayer(selectedLayer.id, { fit: mode }, true)}
                        className={`py-1.5 text-[12px] font-medium rounded-md capitalize transition-colors cursor-pointer ${
                          selectedLayer.fit === mode
                            ? 'bg-white text-[#18181B] shadow-xs'
                            : 'text-[#5D5D64] hover:text-[#18181B]'
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-[12px]">
                    <span className="text-[#5D5D64]">Corner radius</span>
                    <span className="font-mono tabular-nums text-[#18181B]">
                      {Math.round(selectedLayer.borderRadius * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={0.5}
                    step={0.01}
                    value={selectedLayer.borderRadius}
                    onChange={(e) =>
                      onUpdateLayer(
                        selectedLayer.id,
                        { borderRadius: Number(e.target.value) },
                        false,
                      )
                    }
                    onMouseUp={() => onUpdateLayer(selectedLayer.id, {}, true)}
                    className="studio-range"
                  />
                </div>

                <div className="space-y-2">
                  <span className="text-[12px] font-medium text-[#18181B]">Tone filter</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {FILTER_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdateLayer(selectedLayer.id, { filter: opt.id }, true)}
                        className={`py-1.5 px-2 text-[11.5px] font-medium rounded-md border transition-colors cursor-pointer ${
                          selectedLayer.filter === opt.id
                            ? 'border-[#1F4E46] bg-[#E7EEEC] text-[#1F4E46]'
                            : 'border-[rgba(24,24,27,0.1)] text-[#5D5D64] hover:text-[#18181B]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Text controls */}
            {selectedLayer.type === 'text' && (
              <div className="pt-4 border-t border-[rgba(24,24,27,0.07)] space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="layer-text-input" className="text-[12px] font-medium text-[#18181B]">
                    Copy
                  </label>
                  <textarea
                    id="layer-text-input"
                    rows={2}
                    value={selectedLayer.text}
                    onChange={(e) =>
                      onUpdateLayer(selectedLayer.id, { text: e.target.value }, false)
                    }
                    onBlur={() => onUpdateLayer(selectedLayer.id, {}, true)}
                    className="w-full rounded-lg border border-[rgba(24,24,27,0.14)] px-2.5 py-2 text-[12.5px] text-[#18181B] bg-[#FAFAF8] focus:bg-white"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="layer-font-select" className="text-[12px] font-medium text-[#18181B]">
                    Typeface
                  </label>
                  <select
                    id="layer-font-select"
                    value={selectedLayer.fontFamily}
                    onChange={(e) =>
                      onUpdateLayer(
                        selectedLayer.id,
                        { fontFamily: e.target.value as FontFamilyKey },
                        true,
                      )
                    }
                    className="w-full rounded-lg border border-[rgba(24,24,27,0.14)] px-2.5 py-2 text-[12.5px] text-[#18181B] bg-[#FAFAF8]"
                  >
                    {FONT_OPTIONS.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-[12px]">
                    <span className="text-[#5D5D64]">Size</span>
                    <span className="font-mono tabular-nums text-[#18181B]">
                      {Math.round(selectedLayer.fontSize * 1000)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.015}
                    max={0.22}
                    step={0.002}
                    value={selectedLayer.fontSize}
                    onChange={(e) =>
                      onUpdateLayer(selectedLayer.id, { fontSize: Number(e.target.value) }, false)
                    }
                    onMouseUp={() => onUpdateLayer(selectedLayer.id, {}, true)}
                    className="studio-range"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-[12px]">
                    <span className="text-[#5D5D64]">Letter spacing</span>
                    <span className="font-mono tabular-nums text-[#18181B]">
                      {selectedLayer.letterSpacing.toFixed(2)}em
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-0.05}
                    max={0.4}
                    step={0.01}
                    value={selectedLayer.letterSpacing}
                    onChange={(e) =>
                      onUpdateLayer(
                        selectedLayer.id,
                        { letterSpacing: Number(e.target.value) },
                        false,
                      )
                    }
                    onMouseUp={() => onUpdateLayer(selectedLayer.id, {}, true)}
                    className="studio-range"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex-1 grid grid-cols-3 gap-0.5 p-0.5 bg-[#F2F2EE] rounded-lg">
                    {(
                      [
                        { id: 'left', icon: AlignLeft },
                        { id: 'center', icon: AlignCenter },
                        { id: 'right', icon: AlignRight },
                      ] as const
                    ).map((opt) => {
                      const Icon = opt.icon;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onUpdateLayer(selectedLayer.id, { align: opt.id }, true)}
                          className={`py-1.5 rounded-md flex items-center justify-center cursor-pointer ${
                            selectedLayer.align === opt.id
                              ? 'bg-white text-[#18181B] shadow-xs'
                              : 'text-[#5D5D64]'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateLayer(selectedLayer.id, { italic: !selectedLayer.italic }, true)
                    }
                    className={`px-3 py-1.5 rounded-lg border text-[12px] italic font-display cursor-pointer ${
                      selectedLayer.italic
                        ? 'border-[#1F4E46] bg-[#E7EEEC] text-[#1F4E46]'
                        : 'border-[rgba(24,24,27,0.12)] text-[#5D5D64]'
                    }`}
                  >
                    I
                  </button>
                </div>

                <div className="space-y-2">
                  <span className="text-[12px] font-medium text-[#18181B]">Text color</span>
                  <div className="flex flex-wrap gap-1.5">
                    {TEXT_COLOR_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => onUpdateLayer(selectedLayer.id, { color: hex }, true)}
                        className={`w-7 h-7 rounded-md border cursor-pointer ${
                          selectedLayer.color.toLowerCase() === hex.toLowerCase()
                            ? 'border-[#1F4E46] ring-2 ring-[#1F4E46]/30'
                            : 'border-[rgba(24,24,27,0.18)]'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Shape controls */}
            {selectedLayer.type === 'shape' && (
              <div className="pt-4 border-t border-[rgba(24,24,27,0.07)] space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-medium text-[#18181B]">Fill color</span>
                    <button
                      type="button"
                      onClick={() => onUpdateLayer(selectedLayer.id, { fill: 'transparent' }, true)}
                      className="text-[11px] text-[#5D5D64] hover:text-[#18181B] cursor-pointer"
                    >
                      None
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {TEXT_COLOR_SWATCHES.map((hex) => (
                      <button
                        key={`fill-${hex}`}
                        type="button"
                        onClick={() => onUpdateLayer(selectedLayer.id, { fill: hex }, true)}
                        className={`w-7 h-7 rounded-md border cursor-pointer ${
                          selectedLayer.fill.toLowerCase() === hex.toLowerCase()
                            ? 'border-[#1F4E46] ring-2 ring-[#1F4E46]/30'
                            : 'border-[rgba(24,24,27,0.18)]'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-medium text-[#18181B]">Stroke color</span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateLayer(selectedLayer.id, { stroke: 'transparent' }, true)
                      }
                      className="text-[11px] text-[#5D5D64] hover:text-[#18181B] cursor-pointer"
                    >
                      None
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {TEXT_COLOR_SWATCHES.map((hex) => (
                      <button
                        key={`str-${hex}`}
                        type="button"
                        onClick={() => onUpdateLayer(selectedLayer.id, { stroke: hex }, true)}
                        className={`w-7 h-7 rounded-md border cursor-pointer ${
                          selectedLayer.stroke.toLowerCase() === hex.toLowerCase()
                            ? 'border-[#1F4E46] ring-2 ring-[#1F4E46]/30'
                            : 'border-[rgba(24,24,27,0.18)]'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </aside>
  );
};
