export type HdTextureKey =
  | 'wetAsphalt'
  | 'townCobble'
  | 'darkForest'
  | 'upsideDown'
  | 'vintageRoof'
  | 'interiorFloor';

export const HD_TEXTURE_MANIFEST: Record<HdTextureKey, string> = {
  wetAsphalt: 'src/assets/images/tex_wet_asphalt_1796900849109.jpg',
  townCobble: 'src/assets/images/tex_town_cobble_1796900851111.jpg',
  darkForest: 'src/assets/images/tex_dark_forest_1796900850559.jpg',
  upsideDown: 'src/assets/images/tex_upside_down_1796900851204.jpg',
  vintageRoof: 'src/assets/images/tex_vintage_roof_1796900853832.jpg',
  interiorFloor: 'src/assets/images/tex_interior_floor_1796900852388.jpg',
};

const loadedImages = new Map<HdTextureKey, HTMLImageElement>();
const listeners = new Set<() => void>();
let preloadStarted = false;
let notifyTimer: ReturnType<typeof setTimeout> | null = null;

function resolveAssetUrl(relativePath: string): string {
  const env = (import.meta as unknown as { env?: { BASE_URL?: string } }).env;
  const base = env?.BASE_URL ?? './';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}${relativePath.replace(/^\/+/, '')}`;
}

function scheduleNotify(): void {
  if (notifyTimer !== null) return;
  notifyTimer = setTimeout(() => {
    notifyTimer = null;
    for (const listener of listeners) {
      try {
        listener();
      } catch {
        // Never allow a listener error to break asset notifications
      }
    }
  }, 16);
}

export function preloadHdTextures(): void {
  if (preloadStarted) return;
  if (typeof window === 'undefined' || typeof Image === 'undefined') return;
  preloadStarted = true;

  (Object.keys(HD_TEXTURE_MANIFEST) as HdTextureKey[]).forEach((key) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        loadedImages.set(key, img);
        scheduleNotify();
      }
    };
    img.onerror = () => {
      // Graceful fallback to procedural shading if image cannot load
    };
    img.src = resolveAssetUrl(HD_TEXTURE_MANIFEST[key]);
  });
}

export function getHdTexture(key: HdTextureKey): HTMLImageElement | null {
  if (!preloadStarted) {
    preloadHdTextures();
  }
  const img = loadedImages.get(key);
  if (img && img.complete && img.naturalWidth > 0) {
    return img;
  }
  return null;
}

export function getLoadedHdTextureCount(): number {
  return loadedImages.size;
}

export function areAllHdTexturesLoaded(): boolean {
  return loadedImages.size >= Object.keys(HD_TEXTURE_MANIFEST).length;
}

export function onHdTexturesChange(listener: () => void): () => void {
  listeners.add(listener);
  preloadHdTextures();
  return () => {
    listeners.delete(listener);
  };
}
