import React, { useState } from 'react';
import { Download, ShieldCheck, Trash2, X } from 'lucide-react';
import { renderDesignToCanvas } from '../lib/renderDesignCanvas';
import { formatBytes } from '../lib/sessionAssets';
import { CanvasLayer, ProductFinish, ProductSpec, SessionAsset } from '../types/studio';

interface SessionFinishModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: ProductSpec;
  activeFinish: ProductFinish;
  backgroundColor: string;
  layers: CanvasLayer[];
  sessionAssetsList: SessionAsset[];
  sessionId: string;
  onPurgeAndFinish: () => void;
}

export const SessionFinishModal: React.FC<SessionFinishModalProps> = ({
  isOpen,
  onClose,
  product,
  activeFinish,
  backgroundColor,
  layers,
  sessionAssetsList,
  sessionId,
  onPurgeAndFinish,
}) => {
  const [exporting, setExporting] = useState(false);

  if (!isOpen) return null;

  const totalBytes = sessionAssetsList.reduce((acc, a) => acc + a.sizeBytes, 0);

  const handleDownloadProof = async () => {
    setExporting(true);
    try {
      const offscreen = document.createElement('canvas');
      // Export crisp 2× print proof PNG
      await renderDesignToCanvas(offscreen, product, backgroundColor, layers, {
        width: product.canvasWidth * 2,
        height: product.canvasHeight * 2,
      });
      const url = offscreen.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `form-keepsake-${product.id}-proof.png`;
      a.click();
    } finally {
      setExporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="finish-modal-title"
        className="w-full max-w-md rounded-2xl bg-white border border-[rgba(24,24,27,0.12)] shadow-[0_24px_70px_rgba(0,0,0,0.2)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[rgba(24,24,27,0.08)] flex items-center justify-between">
          <h2
            id="finish-modal-title"
            className="font-display text-[21px] font-medium text-[#18181B]"
          >
            Finish &amp; Export
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-1.5 rounded-lg text-[#5D5D64] hover:text-[#18181B] hover:bg-[#F2F2EE] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="space-y-2 text-[13px]">
            <div className="flex justify-between">
              <span className="text-[#5D5D64]">Product</span>
              <span className="font-medium text-[#18181B]">{product.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5D5D64]">Finish</span>
              <span className="text-[#18181B]">{activeFinish.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5D5D64]">Print proof size</span>
              <span className="font-mono tabular-nums text-[12px] text-[#18181B]">
                {product.canvasWidth * 2} × {product.canvasHeight * 2} px
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5D5D64]">Estimated unit price</span>
              <span className="font-mono tabular-nums font-medium text-[#18181B]">
                ${product.price}.00
              </span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#F3F7F6] border border-[#1F4E46]/15 space-y-1.5">
            <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[#1F4E46]">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Single-session cleanup ready</span>
            </div>
            <p className="text-[12px] leading-relaxed text-[#425551]">
              {sessionAssetsList.length > 0
                ? `${sessionAssetsList.length} uploaded photo(s) (${formatBytes(totalBytes)}) are held in RAM under ${sessionId}. Ending this session immediately revokes their Object URLs.`
                : `No personal photos uploaded in session ${sessionId}. Exiting resets the studio cleanly.`}
            </p>
          </div>

          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={() => void handleDownloadProof()}
              disabled={exporting}
              className="w-full py-2.5 px-4 rounded-lg bg-[#1F4E46] hover:bg-[#173D37] text-white text-[13px] font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
            >
              <Download className="w-4 h-4" />
              <span>{exporting ? 'Generating proof...' : 'Download High-Res Print Proof (PNG)'}</span>
            </button>
            <button
              type="button"
              onClick={onPurgeAndFinish}
              className="w-full py-2.5 px-4 rounded-lg border border-[rgba(24,24,27,0.14)] hover:border-[#8C3B3B] hover:text-[#8C3B3B] text-[#18181B] text-[13px] font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>End Session &amp; Purge Uploaded Photos</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
