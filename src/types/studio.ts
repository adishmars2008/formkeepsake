export type ProductType = 'frame' | 'mug' | 'pillow';

export type ViewMode = 'home' | 'studio' | 'preview3d' | 'ar' | 'blueprint';

export type SidebarTab =
  | 'products'
  | 'templates'
  | 'uploads'
  | 'text'
  | 'graphics'
  | 'background'
  | 'layers';

export type FontFamilyKey = 'Fraunces' | 'DM Sans' | 'IBM Plex Mono' | 'Georgia';

export type LayerType = 'image' | 'text' | 'shape';

export type ImageFilterKey = 'none' | 'warm' | 'mono' | 'muted' | 'crisp';

export type ShapeKind =
  | 'frame-border'
  | 'arch'
  | 'circle'
  | 'pill-line'
  | 'botanical-sprig'
  | 'sunburst'
  | 'star-four'
  | 'heart'
  | 'wave-divider'
  | 'corner-ornament';

export interface BaseLayer {
  id: string;
  type: LayerType;
  name: string;
  /** Center position in normalized canvas coordinates (0..1) */
  x: number;
  y: number;
  /** Box width & height in normalized canvas coordinates relative to canvas width/height */
  width: number;
  height: number;
  /** Rotation in degrees */
  rotation: number;
  opacity: number;
  locked?: boolean;
  visible?: boolean;
}

export interface ImageLayer extends BaseLayer {
  type: 'image';
  src: string;
  assetId?: string;
  isSessionUpload: boolean;
  fit: 'cover' | 'contain';
  borderRadius: number; // 0..0.5 relative to shorter side
  filter: ImageFilterKey;
}

export interface TextLayer extends BaseLayer {
  type: 'text';
  text: string;
  fontFamily: FontFamilyKey;
  fontSize: number; // relative to canvas height (e.g. 0.06 = 6% of height)
  fontWeight: 400 | 500 | 600 | 700;
  italic?: boolean;
  color: string;
  align: 'left' | 'center' | 'right';
  letterSpacing: number; // in em units
  lineHeight: number;
}

export interface ShapeLayer extends BaseLayer {
  type: 'shape';
  shape: ShapeKind;
  fill: string;
  stroke: string;
  strokeWidth: number; // relative to min dimension
}

export type CanvasLayer = ImageLayer | TextLayer | ShapeLayer;

export interface ProductFinish {
  id: string;
  name: string;
  swatch: string;
  /** Extra hex color applied to secondary hardware (handle/trim/mat/frame) */
  secondaryColor?: string;
  roughness: number;
  metalness: number;
}

export interface ProductSpec {
  id: ProductType;
  name: string;
  shortName: string;
  subtitle: string;
  price: number;
  /** Physical print area dimensions */
  printWidthMm: number;
  printHeightMm: number;
  printLabel: string;
  dpi: number;
  /** Canvas export pixel dimensions (proportional to print area) */
  canvasWidth: number;
  canvasHeight: number;
  /** Safe margin and bleed as fraction of print dimensions */
  safeMarginX: number;
  safeMarginY: number;
  bleedMarginX: number;
  bleedMarginY: number;
  /** Real-world AR bounding width in centimeters */
  realWidthCm: number;
  realHeightCm: number;
  materialNote: string;
  finishes: ProductFinish[];
  defaultFinishId: string;
}

export interface DesignTemplate {
  id: string;
  productType: ProductType;
  name: string;
  category: string;
  backgroundColor: string;
  previewHint: string;
  accentColor: string;
  layers: CanvasLayer[];
}

export interface SessionAsset {
  id: string;
  fileName: string;
  objectUrl: string;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
  createdAt: number;
}

export interface ProductDesignState {
  productType: ProductType;
  finishId: string;
  backgroundColor: string;
  layers: CanvasLayer[];
  activeTemplateId: string | null;
}

export interface CameraPreset {
  id: string;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}
