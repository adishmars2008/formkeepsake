import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  ImagePlus,
  Layers,
  LayoutTemplate,
  Lock,
  Palette,
  Package,
  Shapes,
  ShieldCheck,
  Trash2,
  Type,
  Unlock,
  Upload,
} from 'lucide-react';
import {
  BACKGROUND_SWATCHES,
  GRAPHIC_LIBRARY,
  PRODUCT_LIST,
  getTemplatesForProduct,
} from '../data/products';
import { formatBytes } from '../lib/sessionAssets';
import {
  CanvasLayer,
  DesignTemplate,
  FontFamilyKey,
  ProductSpec,
  ProductType,
  SessionAsset,
  ShapeKind,
  SidebarTab,
} from '../types/studio';
import { ShapeSvg } from './ShapeSvg';

interface ToolSidebarProps {
  activeTab: SidebarTab;
  onSelectTab: (tab: SidebarTab) => void;
  product: ProductSpec;
  onSelectProduct: (type: ProductType) => void;
  activeTemplateId: string | null;
  onApplyTemplate: (template: DesignTemplate) => void;
  onStartBlank: () => void;
  sessionAssetsList: SessionAsset[];
  sessionId: string;
  onUploadFiles: (files: FileList | File[]) => Promise<void>;
  onInsertSessionAsset: (asset: SessionAsset) => void;
  onRemoveSessionAsset: (assetId: string) => void;
  onPurgeSession: () => void;
  onAddText: (preset: {
    text: string;
    fontFamily: FontFamilyKey;
    fontSize: number;
    fontWeight: 400 | 500 | 600 | 700;
    letterSpacing: number;
    italic?: boolean;
  }) => void;
  onAddGraphic: (kind: ShapeKind) => void;
  backgroundColor: string;
  onChangeBackground: (hex: string) => void;
  layers: CanvasLayer[];
  selectedLayerId: string | null;
  onSelectLayer: (id: string | null) => void;
  onToggleVisibility: (id: string) => void;
  onToggleLock: (id: string) => void;
  onMoveLayer: (id: string, direction: 'up' | 'down') => void;
  onDeleteLayer: (id: string) => void;
}

const RAIL_TABS: { id: SidebarTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'products', label: 'Products', icon: Package },
  { id: 'templates', label: 'Templates', icon: LayoutTemplate },
  { id: 'uploads', label: 'Uploads', icon: ImagePlus },
  { id: 'text', label: 'Text', icon: Type },
  { id: 'graphics', label: 'Graphics', icon: Shapes },
  { id: 'background', label: 'Backdrop', icon: Palette },
  { id: 'layers', label: 'Layers', icon: Layers },
];

export const ToolSidebar: React.FC<ToolSidebarProps> = ({
  activeTab,
  onSelectTab,
  product,
  onSelectProduct,
  activeTemplateId,
  onApplyTemplate,
  onStartBlank,
  sessionAssetsList,
  sessionId,
  onUploadFiles,
  onInsertSessionAsset,
  onRemoveSessionAsset,
  onPurgeSession,
  onAddText,
  onAddGraphic,
  backgroundColor,
  onChangeBackground,
  layers,
  selectedLayerId,
  onSelectLayer,
  onToggleVisibility,
  onToggleLock,
  onMoveLayer,
  onDeleteLayer,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const templates = getTemplatesForProduct(product.id);
  const totalBytes = sessionAssetsList.reduce((acc, a) => acc + a.sizeBytes, 0);

  const handleFiles = async (files: FileList | File[]) => {
    setUploadError(null);
    setUploading(true);
    try {
      await onUploadFiles(files);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to read image.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <aside className="flex shrink-0 bg-[#FFFFFF] border-r border-[rgba(24,24,27,0.09)] h-full min-h-0">
      {/* Slim vertical icon rail */}
      <div className="w-[70px] shrink-0 border-r border-[rgba(24,24,27,0.07)] py-3 flex flex-col items-center gap-1 bg-[#FAFAF8]">
        {RAIL_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`w-[58px] py-2.5 rounded-lg flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#E7EEEC] text-[#1F4E46]'
                  : 'text-[#5D5D64] hover:text-[#18181B] hover:bg-[#F0F0EC]'
              }`}
            >
              <Icon className="w-[18px] h-[18px]" />
              <span className="text-[10.5px] font-medium leading-none tracking-[-0.01em] whitespace-nowrap">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Expandable drawer content */}
      <div className="w-[268px] shrink-0 flex flex-col min-h-0 overflow-hidden">
        <div className="px-4 py-3.5 border-b border-[rgba(24,24,27,0.07)] flex items-baseline justify-between">
          <h2 className="text-[13.5px] font-semibold text-[#18181B] capitalize">
            {activeTab === 'background' ? 'Backdrop color' : activeTab}
          </h2>
          <span className="text-[11px] text-[#86868D] font-mono tabular-nums">
            {activeTab === 'layers'
              ? `${layers.length}`
              : activeTab === 'uploads'
                ? `${sessionAssetsList.length} temp`
                : product.shortName}
          </span>
        </div>

        <div className="flex-1 overflow-y-auto studio-scroll p-4 space-y-4">
          {activeTab === 'products' && (
            <div className="space-y-2.5">
              <p className="text-[12.5px] leading-relaxed text-[#5D5D64]">
                Switch product format. Print boundaries and 3D model update automatically.
              </p>
              {PRODUCT_LIST.map((item) => {
                const isSelected = item.id === product.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectProduct(item.id)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#1F4E46] bg-[#F3F7F6]'
                        : 'border-[rgba(24,24,27,0.09)] bg-white hover:border-[rgba(24,24,27,0.22)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[13.5px] font-semibold text-[#18181B]">
                          {item.name}
                        </div>
                        <div className="text-[12px] text-[#5D5D64] mt-0.5">
                          {item.subtitle}
                        </div>
                      </div>
                      <span className="text-[13px] font-medium font-mono tabular-nums text-[#18181B]">
                        ${item.price}
                      </span>
                    </div>
                    <div className="mt-2.5 pt-2.5 border-t border-[rgba(24,24,27,0.06)] flex items-center justify-between text-[11px] font-mono tabular-nums text-[#86868D]">
                      <span>{item.printLabel}</span>
                      <span>{item.dpi} DPI</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {activeTab === 'templates' && (
            <div className="space-y-3">
              <p className="text-[12.5px] leading-relaxed text-[#5D5D64]">
                Editable studio templates sized for {product.shortName.toLowerCase()} print dimensions.
              </p>
              <button
                type="button"
                onClick={onStartBlank}
                className="w-full py-2 px-3 rounded-lg border border-dashed border-[rgba(24,24,27,0.22)] hover:border-[#1F4E46] hover:bg-[#F3F7F6] text-[12.5px] font-medium text-[#18181B] transition-colors cursor-pointer"
              >
                Start with a blank canvas
              </button>
              <div className="space-y-3">
                {templates.map((tpl) => {
                  const isActive = tpl.id === activeTemplateId;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => onApplyTemplate(tpl)}
                      className={`group w-full text-left rounded-xl border overflow-hidden transition-all cursor-pointer ${
                        isActive
                          ? 'border-[#1F4E46] ring-1 ring-[#1F4E46]/25'
                          : 'border-[rgba(24,24,27,0.09)] hover:border-[rgba(24,24,27,0.25)]'
                      }`}
                    >
                      <div className="aspect-[16/10] w-full bg-[#EEEEEA] overflow-hidden relative">
                        <img
                          src={tpl.previewHint}
                          alt={tpl.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                        <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/55 to-transparent" />
                        <span className="absolute left-3 bottom-2 text-[11px] font-medium text-white/95">
                          {tpl.category}
                        </span>
                      </div>
                      <div className="px-3 py-2.5 bg-white flex items-center justify-between gap-2">
                        <span className="text-[13px] font-medium text-[#18181B]">
                          {tpl.name}
                        </span>
                        <span className="text-[11px] text-[#5D5D64]">
                          {isActive ? 'Applied' : 'Use'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'uploads' && (
            <div className="space-y-4">
              {/* Privacy & single-session notice */}
              <div className="p-3 rounded-xl bg-[#F3F7F6] border border-[#1F4E46]/15 space-y-1.5">
                <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#1F4E46]">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>One-time session storage</span>
                </div>
                <p className="text-[11.5px] leading-relaxed text-[#425551]">
                  Photos stay solely in browser memory as temporary Object URLs. Nothing is saved to servers and everything auto-purges when you exit.
                </p>
                <div className="pt-1 flex items-center justify-between text-[10.5px] font-mono tabular-nums text-[#5D6E6A]">
                  <span>{sessionId}</span>
                  <span>{formatBytes(totalBytes)}</span>
                </div>
              </div>

              {/* Dropzone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  if (e.dataTransfer.files?.length) {
                    void handleFiles(e.dataTransfer.files);
                  }
                }}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
                }}
                className={`p-5 rounded-xl border border-dashed text-center transition-colors cursor-pointer ${
                  dragActive
                    ? 'border-[#1F4E46] bg-[#E7EEEC]'
                    : 'border-[rgba(24,24,27,0.22)] bg-[#FAFAF8] hover:border-[#1F4E46]'
                }`}
              >
                <Upload className="w-5 h-5 mx-auto text-[#5D5D64]" />
                <div className="mt-2 text-[13px] font-medium text-[#18181B]">
                  {uploading ? 'Loading photo...' : 'Upload your photo'}
                </div>
                <div className="mt-0.5 text-[11.5px] text-[#86868D]">
                  PNG, JPG, WebP · Max 20 MB
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.length) {
                      void handleFiles(e.target.files);
                      e.target.value = '';
                    }
                  }}
                />
              </div>

              {uploadError && (
                <p className="text-[12px] text-[#8C3B3B] bg-[#FBF2F2] border border-[#8C3B3B]/20 rounded-lg px-3 py-2">
                  {uploadError}
                </p>
              )}

              {/* Current session assets */}
              {sessionAssetsList.length > 0 ? (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-medium text-[#18181B]">
                      Session photos ({sessionAssetsList.length})
                    </span>
                    <button
                      type="button"
                      onClick={onPurgeSession}
                      className="text-[11.5px] font-medium text-[#8C3B3B] hover:underline cursor-pointer"
                    >
                      Purge all now
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    {sessionAssetsList.map((asset) => (
                      <div
                        key={asset.id}
                        className="group relative rounded-lg border border-[rgba(24,24,27,0.1)] overflow-hidden bg-[#F4F4F1]"
                      >
                        <button
                          type="button"
                          onClick={() => onInsertSessionAsset(asset)}
                          className="w-full aspect-square block cursor-pointer"
                          title={`Add ${asset.fileName} to canvas`}
                        >
                          <img
                            src={asset.objectUrl}
                            alt={asset.fileName}
                            className="w-full h-full object-cover"
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveSessionAsset(asset.id)}
                          aria-label={`Remove ${asset.fileName}`}
                          className="absolute top-1.5 right-1.5 w-6 h-6 rounded-md bg-white/95 border border-[rgba(24,24,27,0.12)] flex items-center justify-center text-[#5D5D64] hover:text-[#8C3B3B] opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        <div className="px-2 py-1.5 bg-white border-t border-[rgba(24,24,27,0.06)]">
                          <div className="text-[10.5px] font-medium text-[#18181B] truncate">
                            {asset.fileName}
                          </div>
                          <div className="text-[10px] font-mono tabular-nums text-[#86868D]">
                            {asset.width}×{asset.height}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-[12px] text-[#86868D] text-center py-2">
                  No personal photos uploaded yet. You can also drop an image directly onto the canvas.
                </p>
              )}
            </div>
          )}

          {activeTab === 'text' && (
            <div className="space-y-2.5">
              <p className="text-[12.5px] leading-relaxed text-[#5D5D64]">
                Click to add typography onto the print area. Double-click text on canvas to edit.
              </p>
              <button
                type="button"
                onClick={() =>
                  onAddText({
                    text: 'Quiet Moments',
                    fontFamily: 'Fraunces',
                    fontSize: product.id === 'mug' ? 0.12 : 0.056,
                    fontWeight: 500,
                    letterSpacing: -0.01,
                  })
                }
                className="w-full text-left px-4 py-3.5 rounded-xl border border-[rgba(24,24,27,0.1)] bg-[#FAFAF8] hover:border-[#1F4E46] transition-colors cursor-pointer"
              >
                <div className="font-display text-[22px] font-medium text-[#18181B] leading-tight">
                  Editorial heading
                </div>
                <div className="text-[11px] text-[#86868D] mt-1">Fraunces · Medium</div>
              </button>

              <button
                type="button"
                onClick={() =>
                  onAddText({
                    text: 'With love always',
                    fontFamily: 'Fraunces',
                    fontSize: product.id === 'mug' ? 0.095 : 0.044,
                    fontWeight: 400,
                    italic: true,
                    letterSpacing: 0.0,
                  })
                }
                className="w-full text-left px-4 py-3.5 rounded-xl border border-[rgba(24,24,27,0.1)] bg-[#FAFAF8] hover:border-[#1F4E46] transition-colors cursor-pointer"
              >
                <div className="font-display italic text-[19px] text-[#18181B] leading-tight">
                  Italic dedication
                </div>
                <div className="text-[11px] text-[#86868D] mt-1">Fraunces Italic · Regular</div>
              </button>

              <button
                type="button"
                onClick={() =>
                  onAddText({
                    text: 'Made for your morning table',
                    fontFamily: 'DM Sans',
                    fontSize: product.id === 'mug' ? 0.068 : 0.032,
                    fontWeight: 500,
                    letterSpacing: 0.0,
                  })
                }
                className="w-full text-left px-4 py-3.5 rounded-xl border border-[rgba(24,24,27,0.1)] bg-[#FAFAF8] hover:border-[#1F4E46] transition-colors cursor-pointer"
              >
                <div className="text-[15px] font-medium text-[#18181B]">
                  Clean body note
                </div>
                <div className="text-[11px] text-[#86868D] mt-1">DM Sans · Medium</div>
              </button>

              <button
                type="button"
                onClick={() =>
                  onAddText({
                    text: 'OCTOBER 2026  ·  EDITION 01',
                    fontFamily: 'IBM Plex Mono',
                    fontSize: product.id === 'mug' ? 0.042 : 0.02,
                    fontWeight: 400,
                    letterSpacing: 0.16,
                  })
                }
                className="w-full text-left px-4 py-3.5 rounded-xl border border-[rgba(24,24,27,0.1)] bg-[#FAFAF8] hover:border-[#1F4E46] transition-colors cursor-pointer"
              >
                <div className="font-mono text-[11px] tracking-[0.14em] text-[#18181B]">
                  DATE &amp; CAPTION
                </div>
                <div className="text-[11px] text-[#86868D] mt-1">IBM Plex Mono · Spaced</div>
              </button>
            </div>
          )}

          {activeTab === 'graphics' && (
            <div className="space-y-3">
              <p className="text-[12.5px] leading-relaxed text-[#5D5D64]">
                Crisp vector borders, botanical marks, and layout accents.
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                {GRAPHIC_LIBRARY.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onAddGraphic(item.id)}
                    className="p-3 rounded-xl border border-[rgba(24,24,27,0.09)] bg-[#FAFAF8] hover:border-[#1F4E46] hover:bg-white transition-colors flex flex-col items-center gap-2 cursor-pointer"
                  >
                    <div className="w-12 h-12 flex items-center justify-center">
                      <ShapeSvg
                        shape={item.id}
                        fill={item.defaultFill}
                        stroke={item.defaultStroke}
                        strokeWidthPx={2}
                      />
                    </div>
                    <span className="text-[11.5px] font-medium text-[#18181B] text-center leading-tight">
                      {item.name}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'background' && (
            <div className="space-y-4">
              <p className="text-[12.5px] leading-relaxed text-[#5D5D64]">
                Base ink tone printed across the full bleed area of your {product.shortName.toLowerCase()}.
              </p>
              <div className="grid grid-cols-5 gap-2.5">
                {BACKGROUND_SWATCHES.map((hex) => {
                  const selected = hex.toLowerCase() === backgroundColor.toLowerCase();
                  return (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => onChangeBackground(hex)}
                      aria-label={`Set background ${hex}`}
                      className={`aspect-square rounded-lg border transition-transform cursor-pointer ${
                        selected
                          ? 'border-[#1F4E46] ring-2 ring-[#1F4E46]/30 scale-105'
                          : 'border-[rgba(24,24,27,0.16)] hover:scale-105'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  );
                })}
              </div>
              <div className="pt-2 border-t border-[rgba(24,24,27,0.07)] flex items-center justify-between gap-3">
                <label
                  htmlFor="custom-bg-color"
                  className="text-[12.5px] font-medium text-[#18181B]"
                >
                  Custom hex
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="custom-bg-color"
                    type="color"
                    value={backgroundColor}
                    onChange={(e) => onChangeBackground(e.target.value)}
                    className="w-8 h-8 rounded border border-[rgba(24,24,27,0.15)] cursor-pointer bg-transparent p-0.5"
                  />
                  <span className="text-[12px] font-mono tabular-nums text-[#5D5D64] uppercase">
                    {backgroundColor}
                  </span>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'layers' && (
            <div className="space-y-2">
              {layers.length === 0 ? (
                <p className="text-[12.5px] text-[#86868D] py-6 text-center">
                  Your canvas is empty. Add a template, photo, or text.
                </p>
              ) : (
                [...layers].reverse().map((layer, revIdx) => {
                  const isSelected = layer.id === selectedLayerId;
                  const isVisible = layer.visible !== false;
                  const isLocked = Boolean(layer.locked);
                  return (
                    <div
                      key={layer.id}
                      onClick={() => onSelectLayer(layer.id)}
                      className={`p-2.5 rounded-lg border transition-colors cursor-pointer flex items-center gap-2 ${
                        isSelected
                          ? 'border-[#1F4E46] bg-[#F3F7F6]'
                          : 'border-[rgba(24,24,27,0.08)] bg-white hover:border-[rgba(24,24,27,0.2)]'
                      }`}
                    >
                      <div className="flex-1 min-w-0">
                        <div className="text-[12.5px] font-medium text-[#18181B] truncate">
                          {layer.name}
                        </div>
                        <div className="text-[10.5px] text-[#86868D] capitalize">
                          {layer.type}
                        </div>
                      </div>
                      <div
                        className="flex items-center gap-0.5 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => onMoveLayer(layer.id, 'up')}
                          disabled={revIdx === 0}
                          aria-label="Bring forward"
                          className="p-1 text-[#5D5D64] hover:text-[#18181B] disabled:opacity-25 cursor-pointer disabled:cursor-default"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onMoveLayer(layer.id, 'down')}
                          disabled={revIdx === layers.length - 1}
                          aria-label="Send backward"
                          className="p-1 text-[#5D5D64] hover:text-[#18181B] disabled:opacity-25 cursor-pointer disabled:cursor-default"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleVisibility(layer.id)}
                          aria-label={isVisible ? 'Hide layer' : 'Show layer'}
                          className="p-1 text-[#5D5D64] hover:text-[#18181B] cursor-pointer"
                        >
                          {isVisible ? (
                            <Eye className="w-3.5 h-3.5" />
                          ) : (
                            <EyeOff className="w-3.5 h-3.5 text-[#86868D]" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleLock(layer.id)}
                          aria-label={isLocked ? 'Unlock layer' : 'Lock layer'}
                          className="p-1 text-[#5D5D64] hover:text-[#18181B] cursor-pointer"
                        >
                          {isLocked ? (
                            <Lock className="w-3.5 h-3.5 text-[#1F4E46]" />
                          ) : (
                            <Unlock className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteLayer(layer.id)}
                          aria-label="Delete layer"
                          className="p-1 text-[#5D5D64] hover:text-[#8C3B3B] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};
