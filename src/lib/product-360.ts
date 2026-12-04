import {
  resolveMediaUrl,
  type PerspectiveImages,
  type PerspectiveKey,
  type Product,
} from '@/lib/store-api';

export type { PerspectiveImages, PerspectiveKey };

export type PerspectiveSpec = {
  key: PerspectiveKey;
  label: string;
  shortLabel: string;
  /** Target camera azimuth (deg) and polar angle (deg from top) for genuine 3D GLB/GLTF models */
  azimuthDeg: number;
  polarDeg: number;
  /** Target frame position (0..360) for multi-frame 360° turntable photography */
  frameAngleDeg: number;
};

export const PERSPECTIVE_SPECS: PerspectiveSpec[] = [
  { key: 'front', label: 'Front View', shortLabel: 'Front', azimuthDeg: 0, polarDeg: 82, frameAngleDeg: 0 },
  { key: 'three_quarter', label: 'Three-Quarter View', shortLabel: '3/4 View', azimuthDeg: 38, polarDeg: 68, frameAngleDeg: 45 },
  { key: 'right', label: 'Right-Side View', shortLabel: 'Right', azimuthDeg: 90, polarDeg: 82, frameAngleDeg: 90 },
  { key: 'back', label: 'Back View', shortLabel: 'Back', azimuthDeg: 180, polarDeg: 82, frameAngleDeg: 180 },
  { key: 'left', label: 'Left-Side View', shortLabel: 'Left', azimuthDeg: -90, polarDeg: 82, frameAngleDeg: 270 },
  { key: 'top', label: 'Top View', shortLabel: 'Top', azimuthDeg: 0, polarDeg: 18, frameAngleDeg: 0 },
  { key: 'bottom', label: 'Bottom View', shortLabel: 'Bottom', azimuthDeg: 0, polarDeg: 162, frameAngleDeg: 0 },
];

export type StaticInspectionManifestEntry = {
  /** Ordered 24, 36, 48, or 72 turntable frames (e.g. /360/<slug>/frame-01.webp) */
  frames360?: string[];
  /** Dedicated photographs for individual perspectives */
  perspectiveImages?: PerspectiveImages;
  /** Genuine GLB/GLTF 3D model URL (e.g. /models/<slug>.glb) */
  model3dUrl?: string;
};

/**
 * Optional static manifest for products whose 360° frame sequences, perspective
 * photographs, or GLB/GLTF models are deployed under `public/360/` or `public/models/`.
 * Database/API fields (`product.frames_360`, `product.perspective_images`, `product.model_3d_url`)
 * always take precedence when populated.
 */
export const STATIC_PRODUCT_INSPECTION_ASSETS: Record<string, StaticInspectionManifestEntry> = {
  'gulshan-ivory-top-handle-satchel': {
    frames360: [
      '/360/gulshan-ivory-top-handle-satchel/frame-01.webp',
      '/images/products/bag-ivory-satchel.webp',
      '/360/gulshan-ivory-top-handle-satchel/frame-03.webp',
      '/360/gulshan-ivory-top-handle-satchel/frame-04.webp',
      '/360/gulshan-ivory-top-handle-satchel/frame-05.webp',
      '/360/gulshan-ivory-top-handle-satchel/frame-06.webp',
      '/360/gulshan-ivory-top-handle-satchel/frame-07.webp',
      '/360/gulshan-ivory-top-handle-satchel/frame-08.webp',
    ],
    perspectiveImages: {
      front: '/360/gulshan-ivory-top-handle-satchel/frame-01.webp',
      three_quarter: '/images/products/bag-ivory-satchel.webp',
      right: '/360/gulshan-ivory-top-handle-satchel/frame-03.webp',
      back: '/360/gulshan-ivory-top-handle-satchel/frame-05.webp',
      left: '/360/gulshan-ivory-top-handle-satchel/frame-07.webp',
      top: '/360/gulshan-ivory-top-handle-satchel/top.webp',
      bottom: '/360/gulshan-ivory-top-handle-satchel/bottom.webp',
    },
  },
};

/** Helper for generating sequential frame URLs (e.g. 24, 36, 48, or 72 frames) */
export function buildSequentialFrameUrls(
  basePath: string,
  count: 24 | 36 | 48 | 72,
  ext: 'webp' | 'jpg' | 'png' = 'webp',
  padLength = 2,
): string[] {
  const cleanBase = basePath.replace(/\/+$/, '');
  return Array.from({ length: count }, (_, idx) => {
    const num = String(idx + 1).padStart(padLength, '0');
    return `${cleanBase}/frame-${num}.${ext}`;
  });
}

export type ResolvedInspectionAssets = {
  /** Mode B: Genuine GLB/GLTF 3D model URL when available */
  model3dUrl: string | null;
  /** Mode A: True ordered 360° photography frames (empty when no 360° sequence is supplied) */
  frames360: string[];
  /** True only when a genuine multi-frame 360° photography sequence is supplied */
  has360Photography: boolean;
  /** True only when a genuine GLB/GLTF 3D model is supplied */
  has3DModel: boolean;
  /** Separately supplied real perspective photographs (never simulated or distorted) */
  perspectiveImages: PerspectiveImages;
  /** Ordered list of perspectives that have genuine photography or 3D camera support */
  availablePerspectives: PerspectiveKey[];
  /** Standard high-resolution gallery photographs */
  galleryImages: string[];
};

export function resolveProductInspectionAssets(
  product: Product,
  gallery: string[],
): ResolvedInspectionAssets {
  const staticEntry = STATIC_PRODUCT_INSPECTION_ASSETS[product.slug];

  const rawModelUrl = (product.model_3d_url ?? staticEntry?.model3dUrl ?? '').trim();
  const model3dUrl = rawModelUrl ? resolveMediaUrl(rawModelUrl) : null;
  const has3DModel = Boolean(model3dUrl);

  const rawFrames =
    Array.isArray(product.frames_360) && product.frames_360.length >= 2
      ? product.frames_360
      : Array.isArray(staticEntry?.frames360) && staticEntry.frames360.length >= 2
        ? staticEntry.frames360
        : [];
  const frames360 = rawFrames.filter(Boolean).map((url) => resolveMediaUrl(url));
  const has360Photography = frames360.length >= 2;

  const mergedPerspectives: PerspectiveImages = {};
  const sourcePerspectives: PerspectiveImages = {
    ...(staticEntry?.perspectiveImages ?? {}),
    ...(product.perspective_images ?? {}),
  };

  for (const spec of PERSPECTIVE_SPECS) {
    const candidate = sourcePerspectives[spec.key];
    if (typeof candidate === 'string' && candidate.trim()) {
      mergedPerspectives[spec.key] = resolveMediaUrl(candidate.trim());
    }
  }

  // Only include `front` automatically when at least one other real angle photo is supplied
  if (Object.keys(mergedPerspectives).length > 0 && !mergedPerspectives.front && product.image) {
    mergedPerspectives.front = resolveMediaUrl(product.image);
  }

  const availablePerspectives: PerspectiveKey[] = has3DModel
    ? PERSPECTIVE_SPECS.map((spec) => spec.key)
    : PERSPECTIVE_SPECS.filter((spec) => Boolean(mergedPerspectives[spec.key])).map((spec) => spec.key);

  const galleryImages = (gallery.length > 0 ? gallery : [product.image])
    .filter(Boolean)
    .map((url) => resolveMediaUrl(url));

  return {
    model3dUrl,
    frames360,
    has360Photography,
    has3DModel,
    perspectiveImages: mergedPerspectives,
    availablePerspectives,
    galleryImages,
  };
}

const preloadedFrameUrls = new Set<string>();

function loadSingleFrame(url: string, signal?: AbortSignal): Promise<void> {
  if (!url || preloadedFrameUrls.has(url) || signal?.aborted) {
    return Promise.resolve();
  }
  return new Promise<void>((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    const done = () => {
      preloadedFrameUrls.add(url);
      resolve();
    };
    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(done).catch(done);
      } else {
        done();
      }
    };
    img.onerror = () => resolve();
    img.src = url;
  });
}

/**
 * Preload adjacent frames (±radius) immediately around the active frame index so
 * left/right horizontal rotation remains instantaneous and tear-free.
 */
export function preloadAdjacentFrames(frames: string[], currentIndex: number, radius = 3): void {
  const total = frames.length;
  if (total <= 1) return;
  for (let offset = -radius; offset <= radius; offset += 1) {
    const idx = (((currentIndex + offset) % total) + total) % total;
    void loadSingleFrame(frames[idx]);
  }
}

/**
 * Progressive lazy loader for 24, 36, 48, or 72 frame 360° photography sequences.
 * Loads cardinal angles first (0°, 90°, 180°, 270°), then 45° intermediates,
 * then fills remaining frames in small batches so initial activation is near-instant.
 */
export function progressivePreloadFrames(
  frames: string[],
  onProgress?: (loaded: number, total: number) => void,
  signal?: AbortSignal,
): Promise<void> {
  const total = frames.length;
  if (total === 0) {
    onProgress?.(0, 0);
    return Promise.resolve();
  }

  const orderedIndices: number[] = [];
  const seen = new Set<number>();
  const pushIndex = (raw: number) => {
    const idx = ((raw % total) + total) % total;
    if (!seen.has(idx)) {
      seen.add(idx);
      orderedIndices.push(idx);
    }
  };

  // Pass 1: cardinal viewpoints
  [0, Math.floor(total * 0.25), Math.floor(total * 0.5), Math.floor(total * 0.75)].forEach(pushIndex);
  // Pass 2: 45-degree intermediates
  [
    Math.floor(total * 0.125),
    Math.floor(total * 0.375),
    Math.floor(total * 0.625),
    Math.floor(total * 0.875),
  ].forEach(pushIndex);
  // Pass 3: fill remaining frames
  for (let i = 0; i < total; i += 1) pushIndex(i);

  let loadedCount = 0;
  let cursor = 0;
  const concurrency = 4;

  return new Promise<void>((resolve) => {
    const workers = Array.from({ length: Math.min(concurrency, total) }, async () => {
      while (cursor < orderedIndices.length && !signal?.aborted) {
        const nextIdx = orderedIndices[cursor];
        cursor += 1;
        await loadSingleFrame(frames[nextIdx], signal);
        loadedCount += 1;
        if (!signal?.aborted) {
          onProgress?.(loadedCount, total);
        }
      }
    });
    Promise.all(workers).then(() => resolve());
  });
}
