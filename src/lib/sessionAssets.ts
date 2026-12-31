import { SessionAsset } from '../types/studio';

/**
 * Ephemeral single-session image store.
 *
 * All customer-uploaded photos live strictly in browser RAM as Object URLs.
 * Nothing is written to localStorage, IndexedDB, cookies, or any remote server.
 * When the user ends their session, navigates away, or closes the tab, every
 * Object URL is immediately revoked so image buffers can be garbage-collected.
 */
class EphemeralSessionAssetManager {
  private assets = new Map<string, SessionAsset>();
  private listeners = new Set<() => void>();
  private sessionId: string;
  private initialized = false;

  constructor() {
    this.sessionId = this.generateSessionId();
  }

  private generateSessionId(): string {
    const bytes = new Uint8Array(6);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < bytes.length; i++) {
        bytes[i] = Math.floor(Math.random() * 256);
      }
    }
    return `ses_${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`;
  }

  getSessionId(): string {
    return this.sessionId;
  }

  initAutoCleanup(): () => void {
    if (this.initialized || typeof window === 'undefined') {
      return () => undefined;
    }
    this.initialized = true;

    const handlePageExit = () => {
      this.purgeAll('tab-exit');
    };

    window.addEventListener('pagehide', handlePageExit);
    window.addEventListener('beforeunload', handlePageExit);

    return () => {
      window.removeEventListener('pagehide', handlePageExit);
      window.removeEventListener('beforeunload', handlePageExit);
      this.initialized = false;
    };
  }

  async registerFile(file: File): Promise<SessionAsset> {
    if (!file.type.startsWith('image/')) {
      throw new Error('Please upload a PNG, JPG, or WebP image file.');
    }
    if (file.size > 20 * 1024 * 1024) {
      throw new Error('Image must be smaller than 20 MB for single-session rendering.');
    }

    const objectUrl = URL.createObjectURL(file);

    try {
      const dims = await this.probeImageDimensions(objectUrl);
      const id = `asset_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const asset: SessionAsset = {
        id,
        fileName: file.name,
        objectUrl,
        mimeType: file.type,
        sizeBytes: file.size,
        width: dims.width,
        height: dims.height,
        createdAt: Date.now(),
      };
      this.assets.set(id, asset);
      this.emit();
      return asset;
    } catch (err) {
      URL.revokeObjectURL(objectUrl);
      throw err;
    }
  }

  private probeImageDimensions(url: string): Promise<{ width: number; height: number }> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        resolve({ width: img.naturalWidth, height: img.naturalHeight });
      };
      img.onerror = () => {
        reject(new Error('Could not decode the uploaded image.'));
      };
      img.src = url;
    });
  }

  removeAsset(id: string): boolean {
    const asset = this.assets.get(id);
    if (!asset) return false;
    URL.revokeObjectURL(asset.objectUrl);
    this.assets.delete(id);
    this.emit();
    return true;
  }

  purgeAll(_reason: 'manual' | 'finish' | 'tab-exit' = 'manual'): number {
    const count = this.assets.size;
    for (const asset of this.assets.values()) {
      URL.revokeObjectURL(asset.objectUrl);
    }
    this.assets.clear();
    this.sessionId = this.generateSessionId();
    this.emit();
    return count;
  }

  list(): SessionAsset[] {
    return Array.from(this.assets.values()).sort((a, b) => b.createdAt - a.createdAt);
  }

  getTotalBytes(): number {
    let total = 0;
    for (const asset of this.assets.values()) {
      total += asset.sizeBytes;
    }
    return total;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit(): void {
    for (const listener of this.listeners) {
      listener();
    }
  }
}

export const sessionAssets = new EphemeralSessionAssetManager();

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
