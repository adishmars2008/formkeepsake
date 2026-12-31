import React, { useState } from 'react';
import { ArrowRight, Box, Camera, ShieldCheck } from 'lucide-react';
import {
  DEFAULT_TEMPLATES,
  PRODUCT_LIST,
  TEMPLATE_IMAGES,
} from '../data/products';
import { DesignTemplate, ProductType } from '../types/studio';

interface ClientHomeViewProps {
  onCustomizeProduct: (type: ProductType, startBlank?: boolean) => void;
  onSelectTemplate: (template: DesignTemplate) => void;
  onOpen3D: () => void;
  onOpenAR: () => void;
  onOpenBlueprint: () => void;
}

const PRODUCT_PREVIEW_IMAGE: Record<ProductType, string> = {
  frame: TEMPLATE_IMAGES.coastal,
  mug: TEMPLATE_IMAGES.peaks,
  pillow: TEMPLATE_IMAGES.botanical,
};

const PRODUCT_CUSTOMER_LABEL: Record<ProductType, string> = {
  frame: 'Photoframe',
  mug: 'Ceramic Cup',
  pillow: 'Throw Pillow',
};

export const ClientHomeView: React.FC<ClientHomeViewProps> = ({
  onCustomizeProduct,
  onSelectTemplate,
  onOpen3D,
  onOpenAR,
  onOpenBlueprint,
}) => {
  const [filter, setFilter] = useState<'all' | ProductType>('all');

  const visibleTemplates =
    filter === 'all'
      ? DEFAULT_TEMPLATES
      : DEFAULT_TEMPLATES.filter((t) => t.productType === filter);

  return (
    <div className="flex-1 overflow-y-auto studio-scroll bg-[#F5F5F2]">
      {/* Hero Section */}
      <section className="max-w-[1200px] mx-auto px-6 lg:px-10 pt-12 lg:pt-16 pb-14">
        <div className="grid lg:grid-cols-[1.08fr_0.92fr] gap-10 lg:gap-14 items-stretch">
          <div className="flex flex-col justify-center space-y-6">
            <div className="text-[12.5px] font-medium text-[#1F4E46]">
              Photoframe · Ceramic Cup · Throw Pillow
            </div>
            <h1 className="font-display text-[clamp(2.25rem,4vw,3.45rem)] font-medium leading-[1.08] tracking-[-0.025em] text-[#18181B] [text-wrap:balance]">
              Design custom gifts and see them in 3D before you print
            </h1>
            <p className="text-[15.5px] leading-[1.65] text-[#5D5D64] max-w-[54ch]">
              No guessing image sizes or print placement. Pick your product with pre-set print boundaries, start from a ready-made template or a blank canvas, and preview your finished piece in 3D or live AR. Your uploaded photos are used only for this session and automatically deleted when you leave.
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onCustomizeProduct('frame', false)}
                className="px-5 py-3 rounded-lg bg-[#1F4E46] hover:bg-[#173D37] text-white text-[14px] font-medium flex items-center gap-2 transition-colors cursor-pointer"
              >
                <span>Start Designing</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onOpen3D}
                className="px-5 py-3 rounded-lg bg-white hover:bg-[#EEEEEA] border border-[rgba(24,24,27,0.14)] text-[#18181B] text-[14px] font-medium flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Box className="w-4 h-4" />
                <span>View 3D Model</span>
              </button>
            </div>
          </div>

          <div className="rounded-2xl overflow-hidden bg-[#EAE9E4] border border-[rgba(24,24,27,0.08)] min-h-[300px] lg:min-h-[380px]">
            <img
              src={TEMPLATE_IMAGES.wildflower}
              alt="Custom keepsake gifts styled on natural oak wood"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Product Selector Grid */}
      <section className="max-w-[1200px] mx-auto px-6 lg:px-10 py-10 border-t border-[rgba(24,24,27,0.08)]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-8">
          <div>
            <h2 className="font-display text-[28px] font-medium tracking-[-0.02em] text-[#18181B]">
              Choose your product
            </h2>
            <p className="text-[14px] text-[#5D5D64] mt-1">
              Each workspace is already sized to our exact studio print dimensions.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAR}
            className="text-[13px] font-medium text-[#1F4E46] hover:underline flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
          >
            <Camera className="w-4 h-4" />
            <span>Try live AR placement</span>
          </button>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {PRODUCT_LIST.map((product) => (
            <article
              key={product.id}
              className="group bg-white rounded-xl border border-[rgba(24,24,27,0.09)] overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(24,24,27,0.07)]"
            >
              <div className="aspect-[4/3] w-full bg-[#ECECE7] overflow-hidden">
                <img
                  src={PRODUCT_PREVIEW_IMAGE[product.id]}
                  alt={product.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <div className="text-[11.5px] font-mono tabular-nums text-[#86868D]">
                  {product.printLabel} · {product.dpi} DPI
                </div>
                <div className="mt-1 flex items-baseline justify-between gap-2">
                  <h3 className="text-[17px] font-semibold text-[#18181B]">
                    {PRODUCT_CUSTOMER_LABEL[product.id]}
                  </h3>
                  <span className="text-[14.5px] font-mono tabular-nums font-medium text-[#18181B]">
                    ${product.price}
                  </span>
                </div>
                <p className="mt-2 text-[13px] leading-relaxed text-[#5D5D64] flex-1">
                  {product.materialNote}
                </p>
                <div className="mt-5 pt-4 border-t border-[rgba(24,24,27,0.07)] flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onCustomizeProduct(product.id, false)}
                    className="flex-1 py-2 px-3 rounded-lg bg-[#1F4E46] hover:bg-[#173D37] text-white text-[12.5px] font-medium transition-colors cursor-pointer"
                  >
                    Use template
                  </button>
                  <button
                    type="button"
                    onClick={() => onCustomizeProduct(product.id, true)}
                    className="py-2 px-3 rounded-lg border border-[rgba(24,24,27,0.14)] hover:bg-[#F3F3EF] text-[#18181B] text-[12.5px] font-medium transition-colors cursor-pointer"
                  >
                    Start blank
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Reference Templates Showcase */}
      <section className="max-w-[1200px] mx-auto px-6 lg:px-10 py-10 border-t border-[rgba(24,24,27,0.08)]">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-[28px] font-medium tracking-[-0.02em] text-[#18181B]">
              Default reference templates
            </h2>
            <p className="text-[14px] text-[#5D5D64] mt-1">
              Start with a layout already balanced for safe print zones, then replace the photo or text.
            </p>
          </div>
          <div className="inline-flex items-center gap-1 p-1 bg-[#E9E9E4] rounded-lg self-start">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'frame', label: 'Photoframe' },
                { id: 'mug', label: 'Ceramic Cup' },
                { id: 'pillow', label: 'Pillow' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilter(opt.id)}
                className={`px-3 py-1.5 rounded-md text-[12.5px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  filter === opt.id
                    ? 'bg-white text-[#18181B] shadow-xs'
                    : 'text-[#5D5D64] hover:text-[#18181B]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleTemplates.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => onSelectTemplate(tpl)}
              className="group text-left bg-white rounded-xl border border-[rgba(24,24,27,0.09)] overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-[#1F4E46] cursor-pointer"
            >
              <div className="aspect-[16/10] w-full bg-[#ECECE7] overflow-hidden relative">
                <img
                  src={tpl.previewHint}
                  alt={tpl.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/60 to-transparent" />
                <span className="absolute left-3.5 bottom-2.5 text-[11.5px] font-medium text-white/95">
                  {PRODUCT_CUSTOMER_LABEL[tpl.productType]} · {tpl.category}
                </span>
              </div>
              <div className="px-4 py-3 flex items-center justify-between gap-2">
                <span className="text-[14px] font-semibold text-[#18181B]">
                  {tpl.name}
                </span>
                <span className="text-[12px] font-medium text-[#1F4E46] group-hover:underline">
                  Edit design
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Quiet Privacy & How It Works Strip */}
      <section className="max-w-[1200px] mx-auto px-6 lg:px-10 py-12 border-t border-[rgba(24,24,27,0.08)]">
        <div className="grid md:grid-cols-3 gap-8">
          <div className="space-y-1.5">
            <div className="text-[12px] font-mono text-[#86868D]">01.</div>
            <h3 className="text-[15px] font-semibold text-[#18181B]">Exact print sizing</h3>
            <p className="text-[13.5px] leading-relaxed text-[#5D5D64]">
              Safe margins and trim bleed guides are built right onto the cup, frame, and pillow canvas so nothing important gets cropped.
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="text-[12px] font-mono text-[#86868D]">02.</div>
            <h3 className="text-[15px] font-semibold text-[#18181B] flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#1F4E46]" />
              <span>One-time private photos</span>
            </h3>
            <p className="text-[13.5px] leading-relaxed text-[#5D5D64]">
              Uploaded pictures stay strictly in temporary browser memory for your current session and are automatically deleted when you exit.
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="text-[12px] font-mono text-[#86868D]">03.</div>
            <h3 className="text-[15px] font-semibold text-[#18181B]">3D &amp; AR inspection</h3>
            <p className="text-[13.5px] leading-relaxed text-[#5D5D64]">
              Rotate your finished product in 3D from every angle or preview true-scale placement in your own room with AR camera mode.
            </p>
          </div>
        </div>
      </section>

      {/* Clean Footer */}
      <footer className="max-w-[1200px] mx-auto px-6 lg:px-10 py-6 border-t border-[rgba(24,24,27,0.08)] flex flex-col sm:flex-row items-center justify-between gap-3 text-[12.5px] text-[#86868D]">
        <span>Form &amp; Keepsake · Custom Gift Design Studio</span>
        <button
          type="button"
          onClick={onOpenBlueprint}
          className="hover:text-[#18181B] transition-colors cursor-pointer"
        >
          Platform architecture &amp; privacy spec
        </button>
      </footer>
    </div>
  );
};
