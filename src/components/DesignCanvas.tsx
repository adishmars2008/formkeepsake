import React, { useEffect, useRef, useState } from 'react';
import { RotateCw } from 'lucide-react';
import { CanvasLayer, ImageFilterKey, ProductSpec } from '../types/studio';
import { ShapeSvg } from './ShapeSvg';

interface DesignCanvasProps {
  product: ProductSpec;
  backgroundColor: string;
  layers: CanvasLayer[];
  selectedLayerId: string | null;
  zoom: number;
  showGuides: boolean;
  onSelectLayer: (id: string | null) => void;
  onUpdateLayer: (id: string, patch: Partial<CanvasLayer>, commit?: boolean) => void;
  onDropFiles: (files: FileList | File[]) => Promise<void>;
}

type DragMode =
  | { kind: 'move'; layerId: string; startX: number; startY: number; origX: number; origY: number }
  | {
      kind: 'resize';
      layerId: string;
      handle: string;
      startX: number;
      startY: number;
      origX: number;
      origY: number;
      origW: number;
      origH: number;
    }
  | {
      kind: 'rotate';
      layerId: string;
      centerX: number;
      centerY: number;
      startAngle: number;
      origRotation: number;
    };

function filterToCss(filter: ImageFilterKey): string {
  switch (filter) {
    case 'warm':
      return 'sepia(0.18) saturate(1.08) contrast(1.03) brightness(1.02)';
    case 'mono':
      return 'grayscale(1) contrast(1.08)';
    case 'muted':
      return 'saturate(0.72) contrast(0.95) brightness(0.97)';
    case 'crisp':
      return 'contrast(1.12) saturate(1.1)';
    default:
      return 'none';
  }
}

const RESIZE_HANDLES = [
  { id: 'nw', className: '-top-1.5 -left-1.5 cursor-nwse-resize' },
  { id: 'n', className: '-top-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize' },
  { id: 'ne', className: '-top-1.5 -right-1.5 cursor-nesw-resize' },
  { id: 'e', className: 'top-1/2 -right-1.5 -translate-y-1/2 cursor-ew-resize' },
  { id: 'se', className: '-bottom-1.5 -right-1.5 cursor-nwse-resize' },
  { id: 's', className: '-bottom-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize' },
  { id: 'sw', className: '-bottom-1.5 -left-1.5 cursor-nesw-resize' },
  { id: 'w', className: 'top-1/2 -left-1.5 -translate-y-1/2 cursor-ew-resize' },
];

export const DesignCanvas: React.FC<DesignCanvasProps> = ({
  product,
  backgroundColor,
  layers,
  selectedLayerId,
  zoom,
  showGuides,
  onSelectLayer,
  onUpdateLayer,
  onDropFiles,
}) => {
  const viewportRef = useRef<HTMLDivElement>(null);
  const artboardRef = useRef<HTMLDivElement>(null);
  const [fitScale, setFitScale] = useState(0.5);
  const [dragState, setDragState] = useState<DragMode | null>(null);
  const [snapGuide, setSnapGuide] = useState<{ x: boolean; y: boolean }>({ x: false, y: false });
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [fileDropHover, setFileDropHover] = useState(false);

  // Fit artboard comfortably within viewport
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const computeFit = () => {
      const rect = el.getBoundingClientRect();
      const padX = 72;
      const padY = 96;
      const scaleW = Math.max(0.1, (rect.width - padX) / product.canvasWidth);
      const scaleH = Math.max(0.1, (rect.height - padY) / product.canvasHeight);
      setFitScale(Math.min(scaleW, scaleH, 1));
    };

    computeFit();
    const ro = new ResizeObserver(computeFit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [product.canvasWidth, product.canvasHeight]);

  const effectiveScale = fitScale * zoom;
  const displayW = Math.round(product.canvasWidth * effectiveScale);
  const displayH = Math.round(product.canvasHeight * effectiveScale);

  // Pointer drag / resize / rotate lifecycle
  useEffect(() => {
    if (!dragState) return;

    const handleMove = (e: PointerEvent) => {
      const rect = artboardRef.current?.getBoundingClientRect();
      if (!rect) return;

      if (dragState.kind === 'move') {
        const dx = (e.clientX - dragState.startX) / rect.width;
        const dy = (e.clientY - dragState.startY) / rect.height;
        let nextX = dragState.origX + dx;
        let nextY = dragState.origY + dy;

        const snapThreshold = 0.014;
        const snappedX = Math.abs(nextX - 0.5) < snapThreshold;
        const snappedY = Math.abs(nextY - 0.5) < snapThreshold;
        if (snappedX) nextX = 0.5;
        if (snappedY) nextY = 0.5;

        setSnapGuide({ x: snappedX, y: snappedY });
        onUpdateLayer(dragState.layerId, { x: nextX, y: nextY }, false);
      } else if (dragState.kind === 'resize') {
        const dx = (e.clientX - dragState.startX) / rect.width;
        const dy = (e.clientY - dragState.startY) / rect.height;
        const { handle, origX, origY, origW, origH } = dragState;

        let nextW = origW;
        let nextH = origH;
        let nextX = origX;
        let nextY = origY;

        if (handle.includes('e')) {
          nextW = Math.max(0.05, origW + dx);
          nextX = origX + (nextW - origW) / 2;
        }
        if (handle.includes('w')) {
          nextW = Math.max(0.05, origW - dx);
          nextX = origX - (nextW - origW) / 2;
        }
        if (handle.includes('s')) {
          nextH = Math.max(0.03, origH + dy);
          nextY = origY + (nextH - origH) / 2;
        }
        if (handle.includes('n')) {
          nextH = Math.max(0.03, origH - dy);
          nextY = origY - (nextH - origH) / 2;
        }

        // Preserve aspect ratio on corner drags when shift is NOT inverted
        const isCorner = handle.length === 2;
        if (isCorner && !e.shiftKey) {
          const origRatio = origW / origH;
          const scaledH = nextW / origRatio;
          const diffH = scaledH - origH;
          nextH = Math.max(0.03, scaledH);
          nextY = handle.includes('s') ? origY + diffH / 2 : origY - diffH / 2;
        }

        onUpdateLayer(
          dragState.layerId,
          { x: nextX, y: nextY, width: nextW, height: nextH },
          false,
        );
      } else if (dragState.kind === 'rotate') {
        const angle =
          Math.atan2(e.clientY - dragState.centerY, e.clientX - dragState.centerX) *
          (180 / Math.PI);
        let nextRot = dragState.origRotation + (angle - dragState.startAngle);
        // Gentle magnetic snap to 0, ±90, ±180, ±45 degrees
        const snaps = [-180, -135, -90, -45, 0, 45, 90, 135, 180];
        for (const s of snaps) {
          if (Math.abs(nextRot - s) < 4) {
            nextRot = s;
            break;
          }
        }
        onUpdateLayer(dragState.layerId, { rotation: Math.round(nextRot) }, false);
      }
    };

    const handleUp = () => {
      setSnapGuide({ x: false, y: false });
      onUpdateLayer(dragState.layerId, {}, true);
      setDragState(null);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
  }, [dragState, onUpdateLayer]);

  return (
    <div
      ref={viewportRef}
      className="relative flex-1 min-w-0 min-h-0 studio-grid flex flex-col items-center justify-center overflow-auto select-none"
      onPointerDown={() => {
        onSelectLayer(null);
        setEditingTextId(null);
      }}
      onDragOver={(e) => {
        e.preventDefault();
        setFileDropHover(true);
      }}
      onDragLeave={() => setFileDropHover(false)}
      onDrop={(e) => {
        e.preventDefault();
        setFileDropHover(false);
        if (e.dataTransfer.files?.length) {
          void onDropFiles(e.dataTransfer.files);
        }
      }}
    >
      {/* Print dimension header above artboard */}
      <div className="mb-3 flex items-center gap-2 text-[11.5px] font-mono tabular-nums text-[#5D5D64] pointer-events-none">
        <span>{product.name}</span>
        <span aria-hidden="true">·</span>
        <span>{product.printLabel}</span>
        <span aria-hidden="true">·</span>
        <span>{Math.round(zoom * 100)}%</span>
      </div>

      {/* Main Artboard Print Boundary */}
      <div
        ref={artboardRef}
        className={`relative shrink-0 shadow-[0_18px_50px_rgba(24,24,27,0.12)] transition-shadow ${
          fileDropHover ? 'ring-2 ring-[#1F4E46] ring-offset-4 ring-offset-[#F5F5F2]' : ''
        }`}
        style={{
          width: displayW,
          height: displayH,
          backgroundColor,
        }}
        onPointerDown={(e) => {
          e.stopPropagation();
          onSelectLayer(null);
          setEditingTextId(null);
        }}
      >
        {/* Clipped Layer Stage */}
        <div className="absolute inset-0 overflow-hidden">
          {layers.map((layer) => {
            if (layer.visible === false) return null;
            const left = `${(layer.x - layer.width / 2) * 100}%`;
            const top = `${(layer.y - layer.height / 2) * 100}%`;
            const width = `${layer.width * 100}%`;
            const height = `${layer.height * 100}%`;

            const isEditing = editingTextId === layer.id;

            return (
              <div
                key={layer.id}
                style={{
                  position: 'absolute',
                  left,
                  top,
                  width,
                  height,
                  opacity: layer.opacity,
                  transform: `rotate(${layer.rotation}deg)`,
                  transformOrigin: 'center center',
                }}
                className={`${layer.locked ? 'cursor-default' : 'cursor-move'}`}
                onPointerDown={(e) => {
                  if (isEditing) {
                    e.stopPropagation();
                    return;
                  }
                  e.stopPropagation();
                  onSelectLayer(layer.id);
                  if (layer.locked) return;
                  setDragState({
                    kind: 'move',
                    layerId: layer.id,
                    startX: e.clientX,
                    startY: e.clientY,
                    origX: layer.x,
                    origY: layer.y,
                  });
                }}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  if (layer.type === 'text' && !layer.locked) {
                    onSelectLayer(layer.id);
                    setEditingTextId(layer.id);
                  }
                }}
              >
                {layer.type === 'image' && (
                  <img
                    src={layer.src}
                    alt={layer.name}
                    draggable={false}
                    className="w-full h-full pointer-events-none select-none"
                    style={{
                      objectFit: layer.fit,
                      borderRadius: `${layer.borderRadius * 100}%`,
                      filter: filterToCss(layer.filter),
                    }}
                  />
                )}

                {layer.type === 'shape' && (
                  <div className="w-full h-full pointer-events-none">
                    <ShapeSvg
                      shape={layer.shape}
                      fill={layer.fill}
                      stroke={layer.stroke}
                      strokeWidthPx={Math.max(1, layer.strokeWidth * Math.min(displayW, displayH))}
                    />
                  </div>
                )}

                {layer.type === 'text' &&
                  (isEditing ? (
                    <textarea
                      autoFocus
                      value={layer.text}
                      onChange={(e) =>
                        onUpdateLayer(layer.id, { text: e.target.value }, false)
                      }
                      onBlur={() => {
                        onUpdateLayer(layer.id, {}, true);
                        setEditingTextId(null);
                      }}
                      className="w-full h-full bg-white/75 text-[#18181B] resize-none border border-[#1F4E46] rounded p-0.5 focus:outline-none"
                      style={{
                        fontFamily:
                          layer.fontFamily === 'Fraunces'
                            ? '"Fraunces", Georgia, serif'
                            : layer.fontFamily === 'IBM Plex Mono'
                              ? '"IBM Plex Mono", ui-monospace, monospace'
                              : layer.fontFamily === 'Georgia'
                                ? 'Georgia, serif'
                                : '"DM Sans", sans-serif',
                        fontSize: `${Math.max(10, layer.fontSize * displayH)}px`,
                        fontWeight: layer.fontWeight,
                        fontStyle: layer.italic ? 'italic' : 'normal',
                        color: layer.color,
                        textAlign: layer.align,
                        letterSpacing: `${layer.letterSpacing}em`,
                        lineHeight: layer.lineHeight,
                      }}
                    />
                  ) : (
                    <div
                      className="w-full h-full flex items-center whitespace-pre-wrap break-words pointer-events-none"
                      style={{
                        justifyContent:
                          layer.align === 'left'
                            ? 'flex-start'
                            : layer.align === 'right'
                              ? 'flex-end'
                              : 'center',
                        fontFamily:
                          layer.fontFamily === 'Fraunces'
                            ? '"Fraunces", Georgia, serif'
                            : layer.fontFamily === 'IBM Plex Mono'
                              ? '"IBM Plex Mono", ui-monospace, monospace'
                              : layer.fontFamily === 'Georgia'
                                ? 'Georgia, serif'
                                : '"DM Sans", sans-serif',
                        fontSize: `${Math.max(8, layer.fontSize * displayH)}px`,
                        fontWeight: layer.fontWeight,
                        fontStyle: layer.italic ? 'italic' : 'normal',
                        color: layer.color,
                        textAlign: layer.align,
                        letterSpacing: `${layer.letterSpacing}em`,
                        lineHeight: layer.lineHeight,
                      }}
                    >
                      <span className="w-full">{layer.text}</span>
                    </div>
                  ))}
              </div>
            );
          })}
        </div>

        {/* Bleed & Safe-Zone Print Guides */}
        {showGuides && (
          <div className="absolute inset-0 pointer-events-none">
            <div
              className="absolute border border-dashed border-[#8C3B3B]/45"
              style={{
                left: `${product.bleedMarginX * 100}%`,
                right: `${product.bleedMarginX * 100}%`,
                top: `${product.bleedMarginY * 100}%`,
                bottom: `${product.bleedMarginY * 100}%`,
              }}
            />
            <div
              className="absolute border border-dashed border-[#1F4E46]/50"
              style={{
                left: `${product.safeMarginX * 100}%`,
                right: `${product.safeMarginX * 100}%`,
                top: `${product.safeMarginY * 100}%`,
                bottom: `${product.safeMarginY * 100}%`,
              }}
            />
            {product.id === 'mug' && (
              <div className="absolute left-1/2 top-0 bottom-0 border-l border-dotted border-[#18181B]/20" />
            )}
          </div>
        )}

        {/* Active Center Snap Guides */}
        {snapGuide.x && (
          <div className="absolute top-0 bottom-0 left-1/2 w-[1px] bg-[#1F4E46] pointer-events-none" />
        )}
        {snapGuide.y && (
          <div className="absolute left-0 right-0 top-1/2 h-[1px] bg-[#1F4E46] pointer-events-none" />
        )}

        {/* Unclipped Selection Overlay with Resize & Rotate Handles */}
        {layers
          .filter((l) => l.id === selectedLayerId && l.visible !== false)
          .map((layer) => {
            if (editingTextId === layer.id) return null;
            return (
              <div
                key={`sel-${layer.id}`}
                className="absolute pointer-events-none border-[1.5px] border-[#1F4E46]"
                style={{
                  left: `${(layer.x - layer.width / 2) * 100}%`,
                  top: `${(layer.y - layer.height / 2) * 100}%`,
                  width: `${layer.width * 100}%`,
                  height: `${layer.height * 100}%`,
                  transform: `rotate(${layer.rotation}deg)`,
                  transformOrigin: 'center center',
                }}
              >
                {!layer.locked && (
                  <>
                    {RESIZE_HANDLES.map((h) => (
                      <button
                        key={h.id}
                        type="button"
                        aria-label={`Resize ${h.id}`}
                        className={`pointer-events-auto absolute w-3 h-3 rounded-full bg-white border-[1.5px] border-[#1F4E46] shadow-sm ${h.className}`}
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          setDragState({
                            kind: 'resize',
                            layerId: layer.id,
                            handle: h.id,
                            startX: e.clientX,
                            startY: e.clientY,
                            origX: layer.x,
                            origY: layer.y,
                            origW: layer.width,
                            origH: layer.height,
                          });
                        }}
                      />
                    ))}
                    <button
                      type="button"
                      aria-label="Rotate layer"
                      className="pointer-events-auto absolute -top-9 left-1/2 -translate-x-1/2 w-6 h-6 rounded-full bg-white border border-[#1F4E46] shadow-sm flex items-center justify-center text-[#1F4E46] cursor-grab active:cursor-grabbing"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        const rect = artboardRef.current?.getBoundingClientRect();
                        if (!rect) return;
                        const cx = rect.left + layer.x * rect.width;
                        const cy = rect.top + layer.y * rect.height;
                        const startAngle =
                          Math.atan2(e.clientY - cy, e.clientX - cx) * (180 / Math.PI);
                        setDragState({
                          kind: 'rotate',
                          layerId: layer.id,
                          centerX: cx,
                          centerY: cy,
                          startAngle,
                          origRotation: layer.rotation,
                        });
                      }}
                    >
                      <RotateCw className="w-3 h-3" />
                    </button>
                  </>
                )}
              </div>
            );
          })}
      </div>

      {/* Subtle legend under artboard */}
      <div className="mt-3 flex items-center gap-4 text-[11px] text-[#86868D] pointer-events-none">
        {showGuides && (
          <>
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-3 border-t border-dashed border-[#1F4E46]/70" />
              Safe zone
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-3 border-t border-dashed border-[#8C3B3B]/60" />
              Trim bleed
            </span>
          </>
        )}
        <span>Drop an image directly onto the print area to add it</span>
      </div>
    </div>
  );
};
