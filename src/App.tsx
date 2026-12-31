/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Grid,
  Minus,
  Plus,
  Redo2,
  ShieldCheck,
  SlidersHorizontal,
  Undo2,
} from 'lucide-react';
import {
  GRAPHIC_LIBRARY,
  PRODUCTS,
  PRODUCT_LIST,
  getTemplatesForProduct,
} from './data/products';
import { clearRenderImageCache } from './lib/renderDesignCanvas';
import { sessionAssets } from './lib/sessionAssets';
import {
  CanvasLayer,
  DesignTemplate,
  FontFamilyKey,
  ImageLayer,
  ProductDesignState,
  ProductType,
  SessionAsset,
  ShapeKind,
  ShapeLayer,
  SidebarTab,
  TextLayer,
  ViewMode,
} from './types/studio';
import { ArViewer } from './components/ArViewer';
import { BlueprintView } from './components/BlueprintView';
import { ClientHomeView } from './components/ClientHomeView';
import { DesignCanvas } from './components/DesignCanvas';
import { InspectorBar } from './components/InspectorBar';
import { SessionFinishModal } from './components/SessionFinishModal';
import { ThreePreview } from './components/ThreePreview';
import { ToolSidebar } from './components/ToolSidebar';
import { TopBar } from './components/TopBar';

function cloneLayers(layers: CanvasLayer[]): CanvasLayer[] {
  return layers.map((l) => ({ ...l }));
}

function buildInitialState(): Record<ProductType, ProductDesignState> {
  const result = {} as Record<ProductType, ProductDesignState>;
  for (const type of ['frame', 'mug', 'pillow'] as ProductType[]) {
    const firstTemplate = getTemplatesForProduct(type)[0];
    result[type] = {
      productType: type,
      finishId: PRODUCTS[type].defaultFinishId,
      backgroundColor: firstTemplate.backgroundColor,
      layers: cloneLayers(firstTemplate.layers),
      activeTemplateId: firstTemplate.id,
    };
  }
  return result;
}

export default function App() {
  const [activeView, setActiveView] = useState<ViewMode>('home');
  const [activeTab, setActiveTab] = useState<SidebarTab>('templates');
  const [activeProductType, setActiveProductType] = useState<ProductType>('frame');
  const [designs, setDesigns] = useState<Record<ProductType, ProductDesignState>>(buildInitialState);
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [showGuides, setShowGuides] = useState(true);
  const [finishModalOpen, setFinishModalOpen] = useState(false);
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState(false);

  // Undo / Redo history per current design snapshots
  const [history, setHistory] = useState<Record<ProductType, CanvasLayer[][]>>({
    frame: [],
    mug: [],
    pillow: [],
  });
  const [future, setFuture] = useState<Record<ProductType, CanvasLayer[][]>>({
    frame: [],
    mug: [],
    pillow: [],
  });

  // Session asset subscription (in-memory only, zero persistence)
  const [assetsList, setAssetsList] = useState<SessionAsset[]>([]);
  const [sessionId, setSessionId] = useState(() => sessionAssets.getSessionId());
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const notify = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  useEffect(() => {
    const stopCleanup = sessionAssets.initAutoCleanup();
    const unsub = sessionAssets.subscribe(() => {
      setAssetsList(sessionAssets.list());
      setSessionId(sessionAssets.getSessionId());
    });
    return () => {
      unsub();
      stopCleanup();
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  const currentDesign = designs[activeProductType];
  const currentProduct = PRODUCTS[activeProductType];
  const activeFinish = useMemo(
    () =>
      currentProduct.finishes.find((f) => f.id === currentDesign.finishId) ??
      currentProduct.finishes[0],
    [currentProduct, currentDesign.finishId],
  );
  const selectedLayer = useMemo(
    () => currentDesign.layers.find((l) => l.id === selectedLayerId) ?? null,
    [currentDesign.layers, selectedLayerId],
  );

  // Keep a ref to latest layers so drag-commit snapshots stay accurate
  const lastCommittedLayersRef = useRef<CanvasLayer[] | null>(null);

  const pushHistory = useCallback((type: ProductType, snapshot: CanvasLayer[]) => {
    setHistory((prev) => ({
      ...prev,
      [type]: [...prev[type].slice(-29), cloneLayers(snapshot)],
    }));
    setFuture((prev) => ({ ...prev, [type]: [] }));
  }, []);

  const handleSelectProduct = useCallback((type: ProductType) => {
    setActiveProductType(type);
    setSelectedLayerId(null);
    lastCommittedLayersRef.current = null;
  }, []);

  const handleSelectFinish = useCallback(
    (finishId: string) => {
      setDesigns((prev) => ({
        ...prev,
        [activeProductType]: {
          ...prev[activeProductType],
          finishId,
        },
      }));
    },
    [activeProductType],
  );

  const handleChangeBackground = useCallback(
    (hex: string) => {
      setDesigns((prev) => ({
        ...prev,
        [activeProductType]: {
          ...prev[activeProductType],
          backgroundColor: hex,
        },
      }));
    },
    [activeProductType],
  );

  const handleApplyTemplate = useCallback(
    (template: DesignTemplate) => {
      pushHistory(template.productType, designs[template.productType].layers);
      setDesigns((prev) => ({
        ...prev,
        [template.productType]: {
          ...prev[template.productType],
          backgroundColor: template.backgroundColor,
          layers: cloneLayers(template.layers),
          activeTemplateId: template.id,
        },
      }));
      setSelectedLayerId(null);
      notify(`Applied "${template.name}" template`);
    },
    [designs, notify, pushHistory],
  );

  const handleStartBlank = useCallback(
    (type: ProductType = activeProductType) => {
      pushHistory(type, designs[type].layers);
      setDesigns((prev) => ({
        ...prev,
        [type]: {
          ...prev[type],
          backgroundColor: '#FFFFFF',
          layers: [],
          activeTemplateId: null,
        },
      }));
      setSelectedLayerId(null);
      notify(`Started blank ${PRODUCTS[type].shortName.toLowerCase()} canvas`);
    },
    [activeProductType, designs, notify, pushHistory],
  );

  const handleUpdateLayer = useCallback(
    (id: string, patch: Partial<CanvasLayer>, commit = true) => {
      setDesigns((prev) => {
        const cur = prev[activeProductType];
        if (!lastCommittedLayersRef.current && Object.keys(patch).length > 0) {
          lastCommittedLayersRef.current = cloneLayers(cur.layers);
        }

        const nextLayers =
          Object.keys(patch).length === 0
            ? cur.layers
            : cur.layers.map((layer) =>
                layer.id === id ? ({ ...layer, ...patch } as CanvasLayer) : layer,
              );

        if (commit && lastCommittedLayersRef.current) {
          pushHistory(activeProductType, lastCommittedLayersRef.current);
          lastCommittedLayersRef.current = null;
        }

        return {
          ...prev,
          [activeProductType]: {
            ...cur,
            layers: nextLayers,
          },
        };
      });
    },
    [activeProductType, pushHistory],
  );

  const handleAddLayer = useCallback(
    (newLayer: CanvasLayer) => {
      pushHistory(activeProductType, designs[activeProductType].layers);
      setDesigns((prev) => ({
        ...prev,
        [activeProductType]: {
          ...prev[activeProductType],
          layers: [...prev[activeProductType].layers, newLayer],
        },
      }));
      setSelectedLayerId(newLayer.id);
    },
    [activeProductType, designs, pushHistory],
  );

  const handleInsertSessionAsset = useCallback(
    (asset: SessionAsset) => {
      const productRatio = currentProduct.canvasWidth / currentProduct.canvasHeight;
      const imgRatio = asset.width / Math.max(1, asset.height);

      let width = 0.56;
      let height = (width * productRatio) / imgRatio;
      if (height > 0.65) {
        height = 0.65;
        width = (height * imgRatio) / productRatio;
      }

      const layer: ImageLayer = {
        id: `img_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        type: 'image',
        name: asset.fileName.replace(/\.[^/.]+$/, '').slice(0, 28) || 'Uploaded Photo',
        src: asset.objectUrl,
        assetId: asset.id,
        isSessionUpload: true,
        x: 0.5,
        y: 0.5,
        width: Math.min(0.86, Math.max(0.16, width)),
        height: Math.min(0.86, Math.max(0.16, height)),
        rotation: 0,
        opacity: 1,
        fit: 'cover',
        borderRadius: 0.015,
        filter: 'none',
      };
      handleAddLayer(layer);
    },
    [currentProduct, handleAddLayer],
  );

  const handleUploadFiles = useCallback(
    async (files: FileList | File[]) => {
      const fileArray = Array.from(files);
      for (const file of fileArray) {
        const asset = await sessionAssets.registerFile(file);
        handleInsertSessionAsset(asset);
      }
      setActiveTab('uploads');
      notify(
        `${fileArray.length} photo${fileArray.length > 1 ? 's' : ''} added for this session only`,
      );
    },
    [handleInsertSessionAsset, notify],
  );

  const handleReplaceImageLayer = useCallback(
    async (layerId: string, file: File) => {
      try {
        const asset = await sessionAssets.registerFile(file);
        handleUpdateLayer(
          layerId,
          {
            src: asset.objectUrl,
            assetId: asset.id,
            isSessionUpload: true,
            name: asset.fileName.replace(/\.[^/.]+$/, '').slice(0, 28) || 'Replaced Photo',
          },
          true,
        );
        notify('Photo replaced in template slot (session only)');
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Unable to replace photo.');
      }
    },
    [handleUpdateLayer, notify],
  );

  const handleRemoveSessionAsset = useCallback(
    (assetId: string) => {
      const asset = sessionAssets.list().find((a) => a.id === assetId);
      if (asset) {
        clearRenderImageCache(asset.objectUrl);
      }
      sessionAssets.removeAsset(assetId);
      // Remove any canvas layers referencing the revoked temporary Object URL
      setDesigns((prev) => {
        const next = { ...prev };
        for (const key of ['frame', 'mug', 'pillow'] as ProductType[]) {
          next[key] = {
            ...next[key],
            layers: next[key].layers.filter(
              (l) => !(l.type === 'image' && l.assetId === assetId),
            ),
          };
        }
        return next;
      });
      setSelectedLayerId(null);
      notify('Photo removed and released from session memory');
    },
    [notify],
  );

  const handlePurgeSession = useCallback(() => {
    const purgedCount = sessionAssets.purgeAll('manual');
    clearRenderImageCache('blob:');
    setDesigns((prev) => {
      const next = { ...prev };
      for (const key of ['frame', 'mug', 'pillow'] as ProductType[]) {
        next[key] = {
          ...next[key],
          layers: next[key].layers.filter(
            (l) => !(l.type === 'image' && l.isSessionUpload),
          ),
        };
      }
      return next;
    });
    setSelectedLayerId(null);
    notify(
      purgedCount > 0
        ? `Purged ${purgedCount} uploaded photo${purgedCount > 1 ? 's' : ''} from memory`
        : 'Session reset cleanly',
    );
  }, [notify]);

  const handlePurgeAndFinish = useCallback(() => {
    handlePurgeSession();
    setFinishModalOpen(false);
    setDesigns(buildInitialState());
    setHistory({ frame: [], mug: [], pillow: [] });
    setFuture({ frame: [], mug: [], pillow: [] });
    setActiveView('studio');
  }, [handlePurgeSession]);

  const handleAddText = useCallback(
    (preset: {
      text: string;
      fontFamily: FontFamilyKey;
      fontSize: number;
      fontWeight: 400 | 500 | 600 | 700;
      letterSpacing: number;
      italic?: boolean;
    }) => {
      const layer: TextLayer = {
        id: `txt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        type: 'text',
        name: preset.text.slice(0, 22),
        text: preset.text,
        fontFamily: preset.fontFamily,
        fontSize: preset.fontSize,
        fontWeight: preset.fontWeight,
        italic: preset.italic,
        color: '#18181B',
        align: 'center',
        letterSpacing: preset.letterSpacing,
        lineHeight: 1.15,
        x: 0.5,
        y: 0.5,
        width: 0.56,
        height: Math.max(0.08, preset.fontSize * 1.9),
        rotation: 0,
        opacity: 1,
      };
      handleAddLayer(layer);
    },
    [handleAddLayer],
  );

  const handleAddGraphic = useCallback(
    (kind: ShapeKind) => {
      const def = GRAPHIC_LIBRARY.find((g) => g.id === kind) ?? GRAPHIC_LIBRARY[0];
      const layer: ShapeLayer = {
        id: `shp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        type: 'shape',
        name: def.name,
        shape: def.id,
        fill: def.defaultFill,
        stroke: def.defaultStroke,
        strokeWidth: def.defaultStrokeWidth,
        x: 0.5,
        y: 0.5,
        width: def.width,
        height: def.height,
        rotation: 0,
        opacity: 1,
      };
      handleAddLayer(layer);
    },
    [handleAddLayer],
  );

  const handleDeleteLayer = useCallback(
    (id: string) => {
      pushHistory(activeProductType, designs[activeProductType].layers);
      setDesigns((prev) => ({
        ...prev,
        [activeProductType]: {
          ...prev[activeProductType],
          layers: prev[activeProductType].layers.filter((l) => l.id !== id),
        },
      }));
      if (selectedLayerId === id) setSelectedLayerId(null);
    },
    [activeProductType, designs, pushHistory, selectedLayerId],
  );

  const handleDuplicateLayer = useCallback(
    (id: string) => {
      const src = currentDesign.layers.find((l) => l.id === id);
      if (!src) return;
      const copy: CanvasLayer = {
        ...src,
        id: `${src.type}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        name: `${src.name} copy`,
        x: Math.min(0.92, src.x + 0.03),
        y: Math.min(0.92, src.y + 0.03),
      };
      handleAddLayer(copy);
    },
    [currentDesign.layers, handleAddLayer],
  );

  const handleMoveLayer = useCallback(
    (id: string, direction: 'up' | 'down') => {
      const layers = [...currentDesign.layers];
      const idx = layers.findIndex((l) => l.id === id);
      if (idx === -1) return;
      const targetIdx = direction === 'up' ? idx + 1 : idx - 1;
      if (targetIdx < 0 || targetIdx >= layers.length) return;
      pushHistory(activeProductType, currentDesign.layers);
      const [item] = layers.splice(idx, 1);
      layers.splice(targetIdx, 0, item);
      setDesigns((prev) => ({
        ...prev,
        [activeProductType]: {
          ...prev[activeProductType],
          layers,
        },
      }));
    },
    [activeProductType, currentDesign.layers, pushHistory],
  );

  const handleUndo = useCallback(() => {
    const stack = history[activeProductType];
    if (!stack.length) return;
    const previous = stack[stack.length - 1];
    setHistory((prev) => ({
      ...prev,
      [activeProductType]: prev[activeProductType].slice(0, -1),
    }));
    setFuture((prev) => ({
      ...prev,
      [activeProductType]: [...prev[activeProductType], cloneLayers(currentDesign.layers)],
    }));
    setDesigns((prev) => ({
      ...prev,
      [activeProductType]: {
        ...prev[activeProductType],
        layers: previous,
      },
    }));
    setSelectedLayerId(null);
  }, [activeProductType, currentDesign.layers, history]);

  const handleRedo = useCallback(() => {
    const stack = future[activeProductType];
    if (!stack.length) return;
    const next = stack[stack.length - 1];
    setFuture((prev) => ({
      ...prev,
      [activeProductType]: prev[activeProductType].slice(0, -1),
    }));
    setHistory((prev) => ({
      ...prev,
      [activeProductType]: [...prev[activeProductType], cloneLayers(currentDesign.layers)],
    }));
    setDesigns((prev) => ({
      ...prev,
      [activeProductType]: {
        ...prev[activeProductType],
        layers: next,
      },
    }));
    setSelectedLayerId(null);
  }, [activeProductType, currentDesign.layers, future]);

  // Keyboard shortcuts (Undo/Redo, Delete, Arrow nudging)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT');
      if (typing || activeView !== 'studio') return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }

      if (!selectedLayerId) return;

      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        handleDeleteLayer(selectedLayerId);
      } else if (e.key.startsWith('Arrow')) {
        const layer = currentDesign.layers.find((l) => l.id === selectedLayerId);
        if (!layer || layer.locked) return;
        e.preventDefault();
        const step = e.shiftKey ? 0.015 : 0.004;
        if (e.key === 'ArrowLeft') handleUpdateLayer(layer.id, { x: layer.x - step }, true);
        if (e.key === 'ArrowRight') handleUpdateLayer(layer.id, { x: layer.x + step }, true);
        if (e.key === 'ArrowUp') handleUpdateLayer(layer.id, { y: layer.y - step }, true);
        if (e.key === 'ArrowDown') handleUpdateLayer(layer.id, { y: layer.y + step }, true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeView,
    currentDesign.layers,
    handleDeleteLayer,
    handleRedo,
    handleUndo,
    handleUpdateLayer,
    selectedLayerId,
  ]);

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#F5F5F2] text-[#18181B]">
      <TopBar
        activeView={activeView}
        onSelectView={setActiveView}
        onOpenFinish={() => setFinishModalOpen(true)}
      />

      {activeView === 'home' && (
        <ClientHomeView
          onCustomizeProduct={(type, startBlank) => {
            setActiveProductType(type);
            setSelectedLayerId(null);
            if (startBlank) {
              handleStartBlank(type);
              setActiveTab('uploads');
            } else {
              setActiveTab('templates');
            }
            setActiveView('studio');
          }}
          onSelectTemplate={(tpl) => {
            setActiveProductType(tpl.productType);
            handleApplyTemplate(tpl);
            setActiveTab('templates');
            setActiveView('studio');
          }}
          onOpen3D={() => setActiveView('preview3d')}
          onOpenAR={() => setActiveView('ar')}
          onOpenBlueprint={() => setActiveView('blueprint')}
        />
      )}

      {activeView === 'studio' && (
        <div className="flex-1 flex min-h-0 overflow-hidden relative">
          <ToolSidebar
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            product={currentProduct}
            onSelectProduct={handleSelectProduct}
            activeTemplateId={currentDesign.activeTemplateId}
            onApplyTemplate={handleApplyTemplate}
            onStartBlank={() => handleStartBlank(activeProductType)}
            sessionAssetsList={assetsList}
            sessionId={sessionId}
            onUploadFiles={handleUploadFiles}
            onInsertSessionAsset={handleInsertSessionAsset}
            onRemoveSessionAsset={handleRemoveSessionAsset}
            onPurgeSession={handlePurgeSession}
            onAddText={handleAddText}
            onAddGraphic={handleAddGraphic}
            backgroundColor={currentDesign.backgroundColor}
            onChangeBackground={handleChangeBackground}
            layers={currentDesign.layers}
            selectedLayerId={selectedLayerId}
            onSelectLayer={setSelectedLayerId}
            onToggleVisibility={(id) => {
              const target = currentDesign.layers.find((l) => l.id === id);
              if (target) handleUpdateLayer(id, { visible: target.visible === false }, true);
            }}
            onToggleLock={(id) => {
              const target = currentDesign.layers.find((l) => l.id === id);
              if (target) handleUpdateLayer(id, { locked: !target.locked }, true);
            }}
            onMoveLayer={handleMoveLayer}
            onDeleteLayer={handleDeleteLayer}
          />

          <main className="flex-1 flex flex-col min-w-0 min-h-0">
            {/* Compact Studio Workspace Toolbar */}
            <div className="h-12 shrink-0 bg-[#FFFFFF] border-b border-[rgba(24,24,27,0.08)] px-4 flex items-center justify-between gap-4 overflow-x-auto">
              <div className="flex items-center gap-1 p-0.5 bg-[#F2F2EE] rounded-lg shrink-0">
                {PRODUCT_LIST.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectProduct(item.id)}
                    className={`px-3 py-1 rounded-md text-[12px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      item.id === activeProductType
                        ? 'bg-white text-[#18181B] shadow-xs'
                        : 'text-[#5D5D64] hover:text-[#18181B]'
                    }`}
                  >
                    {item.shortName}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={!history[activeProductType].length}
                  aria-label="Undo"
                  className="p-1.5 rounded-md text-[#5D5D64] hover:text-[#18181B] hover:bg-[#F2F2EE] disabled:opacity-30 cursor-pointer disabled:cursor-default"
                >
                  <Undo2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleRedo}
                  disabled={!future[activeProductType].length}
                  aria-label="Redo"
                  className="p-1.5 rounded-md text-[#5D5D64] hover:text-[#18181B] hover:bg-[#F2F2EE] disabled:opacity-30 cursor-pointer disabled:cursor-default"
                >
                  <Redo2 className="w-4 h-4" />
                </button>

                <div className="w-px h-5 bg-[rgba(24,24,27,0.1)] mx-1" />

                <button
                  type="button"
                  onClick={() => setShowGuides((v) => !v)}
                  className={`px-2.5 py-1 rounded-md text-[12px] font-medium flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                    showGuides
                      ? 'bg-[#E7EEEC] text-[#1F4E46]'
                      : 'text-[#5D5D64] hover:bg-[#F2F2EE]'
                  }`}
                >
                  <Grid className="w-3.5 h-3.5" />
                  <span>Print Guides</span>
                </button>

                <div className="w-px h-5 bg-[rgba(24,24,27,0.1)] mx-1" />

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.15).toFixed(2)))}
                    aria-label="Zoom out"
                    className="p-1.5 rounded-md text-[#5D5D64] hover:bg-[#F2F2EE] cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-[11.5px] font-mono tabular-nums text-[#5D5D64] w-10 text-center">
                    {Math.round(zoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(1.6, +(z + 0.15).toFixed(2)))}
                    aria-label="Zoom in"
                    className="p-1.5 rounded-md text-[#5D5D64] hover:bg-[#F2F2EE] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="w-px h-5 bg-[rgba(24,24,27,0.1)] mx-1 hidden sm:block" />

                <button
                  type="button"
                  onClick={() => setMobileInspectorOpen(true)}
                  className="xl:hidden px-2.5 py-1.5 rounded-md text-[12px] font-medium border border-[rgba(24,24,27,0.14)] text-[#18181B] hover:bg-[#F2F2EE] flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveView('preview3d')}
                  className="px-3 py-1.5 rounded-md text-[12px] font-medium bg-[#18181B] hover:bg-[#2E2E33] text-white flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Box className="w-3.5 h-3.5" />
                  <span>Preview in 3D</span>
                </button>
              </div>
            </div>

            <DesignCanvas
              product={currentProduct}
              backgroundColor={currentDesign.backgroundColor}
              layers={currentDesign.layers}
              selectedLayerId={selectedLayerId}
              zoom={zoom}
              showGuides={showGuides}
              onSelectLayer={setSelectedLayerId}
              onUpdateLayer={handleUpdateLayer}
              onDropFiles={handleUploadFiles}
            />
          </main>

          {mobileInspectorOpen && (
            <div
              className="xl:hidden fixed inset-0 z-30 bg-black/25"
              onClick={() => setMobileInspectorOpen(false)}
            />
          )}

          <InspectorBar
            product={currentProduct}
            activeFinish={activeFinish}
            onSelectFinish={handleSelectFinish}
            selectedLayer={selectedLayer}
            onUpdateLayer={handleUpdateLayer}
            onDuplicateLayer={handleDuplicateLayer}
            onCenterLayer={(id) => handleUpdateLayer(id, { x: 0.5, y: 0.5 }, true)}
            onDeleteLayer={handleDeleteLayer}
            onReplaceImageLayer={handleReplaceImageLayer}
            onOpen3D={() => {
              setMobileInspectorOpen(false);
              setActiveView('preview3d');
            }}
            mobileOpen={mobileInspectorOpen}
            onCloseMobile={() => setMobileInspectorOpen(false)}
          />
        </div>
      )}

      {activeView === 'preview3d' && (
        <ThreePreview
          product={currentProduct}
          activeFinish={activeFinish}
          backgroundColor={currentDesign.backgroundColor}
          layers={currentDesign.layers}
          onSelectProduct={handleSelectProduct}
          onSelectFinish={handleSelectFinish}
          onSwitchToAr={() => setActiveView('ar')}
          onNotify={notify}
        />
      )}

      {activeView === 'ar' && (
        <ArViewer
          product={currentProduct}
          activeFinish={activeFinish}
          backgroundColor={currentDesign.backgroundColor}
          layers={currentDesign.layers}
          onBackToStudio={() => setActiveView('studio')}
        />
      )}

      {activeView === 'blueprint' && <BlueprintView onSelectView={setActiveView} />}

      <SessionFinishModal
        isOpen={finishModalOpen}
        onClose={() => setFinishModalOpen(false)}
        product={currentProduct}
        activeFinish={activeFinish}
        backgroundColor={currentDesign.backgroundColor}
        layers={currentDesign.layers}
        sessionAssetsList={assetsList}
        sessionId={sessionId}
        onPurgeAndFinish={handlePurgeAndFinish}
      />

      {/* Quiet ephemeral toast feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-[#18181B] text-white text-[12.5px] font-medium shadow-[0_12px_32px_rgba(0,0,0,0.2)] flex items-center gap-2"
        >
          <ShieldCheck className="w-4 h-4 text-[#8FC5B9] shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
