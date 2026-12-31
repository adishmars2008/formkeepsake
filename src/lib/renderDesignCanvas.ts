import {
  CanvasLayer,
  ImageFilterKey,
  ImageLayer,
  ProductSpec,
  ShapeLayer,
  TextLayer,
} from '../types/studio';

const imageCache = new Map<string, HTMLImageElement>();

export function clearRenderImageCache(srcPrefix?: string): void {
  if (!srcPrefix) {
    imageCache.clear();
    return;
  }
  for (const key of Array.from(imageCache.keys())) {
    if (key === srcPrefix || key.startsWith(srcPrefix)) {
      imageCache.delete(key);
    }
  }
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  const cached = imageCache.get(src);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return Promise.resolve(cached);
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imageCache.set(src, img);
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function getCssFilter(filter: ImageFilterKey): string {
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

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawShape(
  ctx: CanvasRenderingContext2D,
  layer: ShapeLayer,
  w: number,
  h: number,
  minCanvasDim: number,
): void {
  const hw = w / 2;
  const hh = h / 2;
  const strokeW = Math.max(1, layer.strokeWidth * minCanvasDim);
  ctx.lineWidth = strokeW;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const hasFill = layer.fill && layer.fill !== 'transparent';
  const hasStroke = layer.stroke && layer.stroke !== 'transparent' && strokeW > 0;

  switch (layer.shape) {
    case 'frame-border': {
      ctx.beginPath();
      ctx.rect(-hw, -hh, w, h);
      if (hasFill) {
        ctx.fillStyle = layer.fill;
        ctx.fill();
      }
      if (hasStroke) {
        ctx.strokeStyle = layer.stroke;
        ctx.stroke();
      }
      break;
    }
    case 'arch': {
      const archR = hw;
      ctx.beginPath();
      ctx.moveTo(-hw, hh);
      ctx.lineTo(-hw, -hh + archR);
      ctx.arc(0, -hh + archR, archR, Math.PI, 0, false);
      ctx.lineTo(hw, hh);
      ctx.closePath();
      if (hasFill) {
        ctx.fillStyle = layer.fill;
        ctx.fill();
      }
      if (hasStroke) {
        ctx.strokeStyle = layer.stroke;
        ctx.stroke();
      }
      break;
    }
    case 'circle': {
      ctx.beginPath();
      ctx.ellipse(0, 0, hw, hh, 0, 0, Math.PI * 2);
      if (hasFill) {
        ctx.fillStyle = layer.fill;
        ctx.fill();
      }
      if (hasStroke) {
        ctx.strokeStyle = layer.stroke;
        ctx.stroke();
      }
      break;
    }
    case 'pill-line': {
      drawRoundedRectPath(ctx, -hw, -hh, w, h, Math.min(w, h) / 2);
      if (hasFill) {
        ctx.fillStyle = layer.fill;
        ctx.fill();
      }
      break;
    }
    case 'botanical-sprig': {
      const s = Math.min(w, h);
      ctx.save();
      ctx.scale(s / 100, s / 100);
      ctx.strokeStyle = hasStroke ? layer.stroke : layer.fill;
      ctx.fillStyle = hasFill ? layer.fill : layer.stroke;
      ctx.lineWidth = 2.6;
      // Stem
      ctx.beginPath();
      ctx.moveTo(0, 44);
      ctx.quadraticCurveTo(-4, 0, 2, -42);
      ctx.stroke();
      // Leaves
      const leafPositions = [
        { x: -1, y: 20, rx: -22, ry: 4, rot: -0.5 },
        { x: 0, y: 12, rx: 22, ry: -2, rot: 0.5 },
        { x: -2, y: -4, rx: -20, ry: -20, rot: -0.45 },
        { x: 0, y: -12, rx: 20, ry: -26, rot: 0.45 },
      ];
      for (const lp of leafPositions) {
        ctx.beginPath();
        ctx.moveTo(lp.x, lp.y);
        ctx.quadraticCurveTo(lp.x + (lp.rx - lp.x) * 0.55, lp.y - 12, lp.rx, lp.ry);
        ctx.quadraticCurveTo(lp.x + (lp.rx - lp.x) * 0.45, lp.y + 4, lp.x, lp.y);
        ctx.fill();
      }
      // Top bud
      ctx.beginPath();
      ctx.ellipse(2, -44, 5, 10, 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }
    case 'sunburst': {
      const r = Math.min(w, h) * 0.48;
      ctx.strokeStyle = hasStroke ? layer.stroke : layer.fill;
      ctx.fillStyle = hasFill ? layer.fill : layer.stroke;
      ctx.lineWidth = Math.max(1.5, r * 0.07);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.44, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62);
        ctx.lineTo(Math.cos(a) * r * 0.96, Math.sin(a) * r * 0.96);
        ctx.stroke();
      }
      break;
    }
    case 'star-four': {
      ctx.fillStyle = hasFill ? layer.fill : layer.stroke;
      ctx.beginPath();
      ctx.moveTo(0, -hh);
      ctx.quadraticCurveTo(hw * 0.12, -hh * 0.12, hw, 0);
      ctx.quadraticCurveTo(hw * 0.12, hh * 0.12, 0, hh);
      ctx.quadraticCurveTo(-hw * 0.12, hh * 0.12, -hw, 0);
      ctx.quadraticCurveTo(-hw * 0.12, -hh * 0.12, 0, -hh);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'heart': {
      ctx.fillStyle = hasFill ? layer.fill : layer.stroke;
      ctx.beginPath();
      ctx.moveTo(0, hh * 0.78);
      ctx.bezierCurveTo(-hw * 1.15, hh * 0.1, -hw * 0.95, -hh * 0.95, 0, -hh * 0.25);
      ctx.bezierCurveTo(hw * 0.95, -hh * 0.95, hw * 1.15, hh * 0.1, 0, hh * 0.78);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'wave-divider': {
      ctx.strokeStyle = hasStroke ? layer.stroke : layer.fill;
      ctx.lineWidth = Math.max(2, strokeW);
      ctx.beginPath();
      ctx.moveTo(-hw, 0);
      ctx.bezierCurveTo(-hw * 0.5, -hh, -hw * 0.15, hh, 0, 0);
      ctx.bezierCurveTo(hw * 0.15, -hh, hw * 0.5, hh, hw, 0);
      ctx.stroke();
      break;
    }
    case 'corner-ornament': {
      ctx.strokeStyle = hasStroke ? layer.stroke : layer.fill;
      ctx.lineWidth = Math.max(2, strokeW);
      const inset = Math.min(w, h) * 0.14;
      ctx.beginPath();
      ctx.moveTo(-hw, hh * 0.2);
      ctx.lineTo(-hw, -hh);
      ctx.lineTo(hw * 0.2, -hh);
      ctx.moveTo(-hw + inset, hh * 0.05);
      ctx.lineTo(-hw + inset, -hh + inset);
      ctx.lineTo(hw * 0.05, -hh + inset);
      ctx.stroke();
      break;
    }
  }
}

function drawTextLayer(
  ctx: CanvasRenderingContext2D,
  layer: TextLayer,
  canvasW: number,
  canvasH: number,
  boxW: number,
): void {
  const fontSizePx = Math.max(10, layer.fontSize * canvasH);
  const stylePrefix = layer.italic ? 'italic ' : '';
  const family =
    layer.fontFamily === 'Fraunces'
      ? '"Fraunces", Georgia, serif'
      : layer.fontFamily === 'IBM Plex Mono'
        ? '"IBM Plex Mono", ui-monospace, monospace'
        : layer.fontFamily === 'Georgia'
          ? 'Georgia, serif'
          : '"DM Sans", -apple-system, sans-serif';

  ctx.font = `${stylePrefix}${layer.fontWeight} ${fontSizePx}px ${family}`;
  ctx.fillStyle = layer.color;
  ctx.textBaseline = 'middle';

  const lines = layer.text.split('\n');
  const lineStep = fontSizePx * layer.lineHeight;
  const totalH = (lines.length - 1) * lineStep;
  const letterSpacingPx = layer.letterSpacing * fontSizePx;

  lines.forEach((line, idx) => {
    const y = -totalH / 2 + idx * lineStep;

    if (Math.abs(letterSpacingPx) < 0.05) {
      ctx.textAlign = layer.align;
      const x =
        layer.align === 'left'
          ? -boxW / 2
          : layer.align === 'right'
            ? boxW / 2
            : 0;
      ctx.fillText(line, x, y);
    } else {
      const chars = Array.from(line);
      let lineWidth = 0;
      for (let i = 0; i < chars.length; i++) {
        lineWidth += ctx.measureText(chars[i]).width;
        if (i < chars.length - 1) lineWidth += letterSpacingPx;
      }
      let cursorX =
        layer.align === 'left'
          ? -boxW / 2
          : layer.align === 'right'
            ? boxW / 2 - lineWidth
            : -lineWidth / 2;

      ctx.textAlign = 'left';
      for (let i = 0; i < chars.length; i++) {
        const ch = chars[i];
        ctx.fillText(ch, cursorX, y);
        cursorX += ctx.measureText(ch).width + letterSpacingPx;
      }
    }
  });

  // Subtle unused safeguard so TS doesn't complain
  void canvasW;
}

function drawImageLayer(
  ctx: CanvasRenderingContext2D,
  layer: ImageLayer,
  img: HTMLImageElement,
  w: number,
  h: number,
): void {
  const hw = w / 2;
  const hh = h / 2;
  const radius = layer.borderRadius * Math.min(w, h);

  ctx.save();
  if (radius > 0.5) {
    drawRoundedRectPath(ctx, -hw, -hh, w, h, radius);
    ctx.clip();
  } else {
    ctx.beginPath();
    ctx.rect(-hw, -hh, w, h);
    ctx.clip();
  }

  ctx.filter = getCssFilter(layer.filter);

  const imgRatio = img.naturalWidth / img.naturalHeight;
  const boxRatio = w / h;

  let drawW = w;
  let drawH = h;

  if (layer.fit === 'cover') {
    if (imgRatio > boxRatio) {
      drawH = h;
      drawW = h * imgRatio;
    } else {
      drawW = w;
      drawH = w / imgRatio;
    }
  } else {
    if (imgRatio > boxRatio) {
      drawW = w;
      drawH = w / imgRatio;
    } else {
      drawH = h;
      drawW = h * imgRatio;
    }
  }

  ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();
}

export async function renderDesignToCanvas(
  canvas: HTMLCanvasElement,
  product: ProductSpec,
  backgroundColor: string,
  layers: CanvasLayer[],
  options?: { width?: number; height?: number },
): Promise<HTMLCanvasElement> {
  const targetW = options?.width ?? product.canvasWidth;
  const targetH = options?.height ?? product.canvasHeight;

  if (canvas.width !== targetW) canvas.width = targetW;
  if (canvas.height !== targetH) canvas.height = targetH;

  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  // Ensure fonts are ready before drawing text to print canvas
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Ignore font readiness failures
    }
  }

  // Preload all visible image layers
  const visibleLayers = layers.filter((l) => l.visible !== false);
  const loadedImages = new Map<string, HTMLImageElement>();
  await Promise.all(
    visibleLayers
      .filter((l): l is ImageLayer => l.type === 'image')
      .map(async (layer) => {
        const img = await loadImage(layer.src);
        if (img) loadedImages.set(layer.id, img);
      }),
  );

  // Fill background
  ctx.save();
  ctx.fillStyle = backgroundColor;
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.restore();

  const minDim = Math.min(targetW, targetH);

  // Composite layers bottom-to-top
  for (const layer of visibleLayers) {
    const cx = layer.x * targetW;
    const cy = layer.y * targetH;
    const w = layer.width * targetW;
    const h = layer.height * targetH;

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, layer.opacity));
    ctx.translate(cx, cy);
    if (layer.rotation) {
      ctx.rotate((layer.rotation * Math.PI) / 180);
    }

    if (layer.type === 'image') {
      const img = loadedImages.get(layer.id);
      if (img) {
        drawImageLayer(ctx, layer, img, w, h);
      } else {
        ctx.fillStyle = '#E4E4E0';
        ctx.fillRect(-w / 2, -h / 2, w, h);
      }
    } else if (layer.type === 'shape') {
      drawShape(ctx, layer, w, h, minDim);
    } else if (layer.type === 'text') {
      drawTextLayer(ctx, layer, targetW, targetH, w);
    }

    ctx.restore();
  }

  return canvas;
}
