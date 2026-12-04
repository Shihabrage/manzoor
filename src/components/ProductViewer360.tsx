import {
  Box,
  ChevronLeft,
  ChevronRight,
  Images,
  Maximize2,
  Minimize2,
  MoveHorizontal,
  Pause,
  Play,
  Rotate3d,
  RotateCcw,
  Search,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  PERSPECTIVE_SPECS,
  preloadAdjacentFrames,
  progressivePreloadFrames,
  resolveProductInspectionAssets,
  type PerspectiveKey,
} from '@/lib/product-360';
import { resolveMediaUrl, type Product } from '@/lib/store-api';

// Code-split Three.js GLB/GLTF viewer so 0 KB of 3D code loads unless a product has a real 3D model
const LazyProductModel3DViewer = lazy(() => import('@/components/ProductModel3DViewer'));

type ViewerMode = 'gallery' | '360' | '3d';

type ProductViewer360Props = {
  product: Product;
  gallery: string[];
  activeImage: string;
  onSelectImage: (imgUrl: string) => void;
};

const MIN_ZOOM = 1;
const MAX_ZOOM = 3.5;
const DOUBLE_CLICK_ZOOM = 2.4;
const LOUPE_SIZE = 176;
const LOUPE_MAGNIFICATION = 2.5;

type LoupeSnapshot = {
  visible: boolean;
  /** Position inside stage container for placing the circular lens */
  stageX: number;
  stageY: number;
  /** Exact cursor position inside the rendered <img> box */
  imgX: number;
  imgY: number;
  /** Exact rendered dimensions of the <img> box */
  imgWidth: number;
  imgHeight: number;
};

export function ProductViewer360({
  product,
  gallery,
  activeImage,
  onSelectImage,
}: ProductViewer360Props) {
  const assets = useMemo(() => resolveProductInspectionAssets(product, gallery), [product, gallery]);
  const defaultMode: ViewerMode = assets.has3DModel ? '3d' : assets.has360Photography ? '360' : 'gallery';
  const defaultFrameIndex = useMemo(() => {
    if (!assets.has360Photography) return 0;
    const heroUrl = resolveMediaUrl(product.image);
    const idx = assets.frames360.indexOf(heroUrl);
    return idx >= 0 ? idx : 0;
  }, [assets.has360Photography, assets.frames360, product.image]);
  const defaultPerspective: PerspectiveKey = useMemo(() => {
    const heroUrl = resolveMediaUrl(product.image);
    const matched = PERSPECTIVE_SPECS.find((spec) => assets.perspectiveImages[spec.key] === heroUrl);
    return matched?.key ?? 'front';
  }, [assets.perspectiveImages, product.image]);

  const [mode, setMode] = useState<ViewerMode>(defaultMode);
  const [modelFailed, setModelFailed] = useState(false);
  const [activePerspective, setActivePerspective] = useState<PerspectiveKey>(defaultPerspective);
  const [perspectiveOverrideUrl, setPerspectiveOverrideUrl] = useState<string | null>(null);
  const [frameIndex, setFrameIndex] = useState(defaultFrameIndex);
  const [autoSpin, setAutoSpin] = useState<boolean>(defaultMode === '360');
  const [isStageHovered, setIsStageHovered] = useState(false);

  // Zoom & Pan state (for 2D photography modes)
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [smoothTransition, setSmoothTransition] = useState(true);

  // Signals for Three.js 3D camera controls
  const [modelZoomSignal, setModelZoomSignal] = useState({ seq: 0, delta: 0 });
  const [modelResetSignal, setModelResetSignal] = useState(0);

  // Hover magnifying lens state
  const [loupeEnabled, setLoupeEnabled] = useState(true);
  const [loupe, setLoupe] = useState<LoupeSnapshot>({
    visible: false,
    stageX: 0,
    stageY: 0,
    imgX: 0,
    imgY: 0,
    imgWidth: 0,
    imgHeight: 0,
  });

  // Interaction feedback state
  const [isDragging, setIsDragging] = useState(false);
  const [hasRotated360, setHasRotated360] = useState(false);
  const [unavailableHint, setUnavailableHint] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [nativeFullscreen, setNativeFullscreen] = useState(false);

  // Progressive 360° frame sequence loader state
  const [sequenceLoaded, setSequenceLoaded] = useState(false);
  const [loadProgress, setLoadProgress] = useState<{ loaded: number; total: number } | null>(null);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  // Active pointers map (supports single-pointer drag + two-finger mobile pinch-to-zoom)
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStateRef = useRef<{ active: boolean; startDist: number; startZoom: number }>({
    active: false,
    startDist: 0,
    startZoom: 1,
  });
  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    startPanX: number;
    startPanY: number;
    startFrame: number;
    lastTapTime: number;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    startPanX: 0,
    startPanY: 0,
    startFrame: 0,
    lastTapTime: 0,
  });

  const canUse3D = assets.has3DModel && !modelFailed;
  const canUse360 = assets.has360Photography;
  const hasInteractive360Or3D = canUse3D || canUse360;
  const hasRealPerspectives = canUse3D || assets.availablePerspectives.length > 1;
  const total360Frames = assets.frames360.length;

  // Automatically turn on 3D or 360° inspection whenever a product with those assets loads
  useEffect(() => {
    setMode(defaultMode);
    setModelFailed(false);
    setActivePerspective(defaultPerspective);
    setPerspectiveOverrideUrl(null);
    setFrameIndex(defaultFrameIndex);
    setAutoSpin(defaultMode === '360');
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setHasRotated360(false);
    setUnavailableHint(false);
    setSequenceLoaded(false);
    setLoadProgress(null);
    setLoupe((prev) => (prev.visible ? { ...prev, visible: false } : prev));
  }, [product.slug, defaultMode, defaultFrameIndex, defaultPerspective]);

  // Lazy-load 360° photography frames progressively once 360° mode is active
  useEffect(() => {
    if (mode !== '360' || !canUse360 || sequenceLoaded) return;
    const controller = new AbortController();
    setLoadProgress({ loaded: 0, total: total360Frames });

    progressivePreloadFrames(
      assets.frames360,
      (loaded, total) => {
        if (!controller.signal.aborted) {
          setLoadProgress({ loaded, total });
          if (loaded >= total) {
            setSequenceLoaded(true);
            setTimeout(() => setLoadProgress(null), 400);
          }
        }
      },
      controller.signal,
    );

    return () => controller.abort();
  }, [mode, canUse360, sequenceLoaded, assets.frames360, total360Frames]);

  // Gentle automatic turntable rotation in 360° mode (pauses immediately on hover, drag, zoom, or dedicated top/bottom view)
  useEffect(() => {
    if (
      !autoSpin ||
      mode !== '360' ||
      !canUse360 ||
      !sequenceLoaded ||
      isDragging ||
      isStageHovered ||
      zoom > 1.01 ||
      Boolean(perspectiveOverrideUrl)
    ) {
      return;
    }
    const intervalMs = total360Frames >= 24 ? Math.max(70, Math.round(4200 / total360Frames)) : 850;
    const timer = window.setInterval(() => {
      setFrameIndex((i) => (i + 1) % total360Frames);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [autoSpin, mode, canUse360, sequenceLoaded, isDragging, isStageHovered, zoom, perspectiveOverrideUrl, total360Frames]);

  // Always preload adjacent frames (±3) whenever active 360° frame index changes
  useEffect(() => {
    if (mode === '360' && canUse360) {
      preloadAdjacentFrames(assets.frames360, frameIndex, 3);
    }
  }, [mode, canUse360, assets.frames360, frameIndex]);

  // Sync browser native Fullscreen exit
  useEffect(() => {
    const onFullscreenChange = () => {
      const active = Boolean(document.fullscreenElement);
      setNativeFullscreen(active);
      if (!active) setIsFullscreen(false);
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  // Lock background page scroll during fixed-overlay fullscreen fallback (e.g. iOS Safari)
  useEffect(() => {
    if (!isFullscreen || nativeFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isFullscreen, nativeFullscreen]);

  const clampPan = useCallback((nextX: number, nextY: number, currentZoom: number) => {
    if (currentZoom <= 1) return { x: 0, y: 0 };
    const rect = stageRef.current?.getBoundingClientRect();
    const maxX = rect ? ((rect.width * (currentZoom - 1)) / 2) * 0.92 : (currentZoom - 1) * 200;
    const maxY = rect ? ((rect.height * (currentZoom - 1)) / 2) * 0.92 : (currentZoom - 1) * 240;
    return {
      x: Math.max(-maxX, Math.min(maxX, nextX)),
      y: Math.max(-maxY, Math.min(maxY, nextY)),
    };
  }, []);

  const applyZoom = useCallback(
    (targetZoom: number, focalPctX = 50, focalPctY = 50) => {
      if (mode === '3d') {
        setModelZoomSignal((prev) => ({ seq: prev.seq + 1, delta: targetZoom >= zoom ? 1 : -1 }));
        return;
      }
      const clamped = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number(targetZoom.toFixed(2))));
      setSmoothTransition(true);
      setZoom(clamped);
      if (clamped <= 1.01) {
        setZoom(1);
        setPan({ x: 0, y: 0 });
        return;
      }
      setLoupe((prev) => (prev.visible ? { ...prev, visible: false } : prev));
      const rect = stageRef.current?.getBoundingClientRect();
      if (rect) {
        const offsetX = ((50 - focalPctX) / 100) * rect.width * (clamped - 1);
        const offsetY = ((50 - focalPctY) / 100) * rect.height * (clamped - 1);
        setPan(clampPan(offsetX, offsetY, clamped));
      }
    },
    [mode, zoom, clampPan],
  );

  // Non-passive wheel listener for smooth zoom without conflicting with normal downward page scrolling at 1x
  useEffect(() => {
    const el = stageRef.current;
    if (!el || mode === '3d') return;

    const onWheel = (e: WheelEvent) => {
      if (!isFullscreen && zoom <= 1.01 && e.deltaY > 0) {
        // Allow normal downward page scrolling when not zoomed
        return;
      }
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const pctX = ((e.clientX - rect.left) / rect.width) * 100;
      const pctY = ((e.clientY - rect.top) / rect.height) * 100;
      const delta = -e.deltaY * 0.0022;
      const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number((zoom + delta).toFixed(2))));

      setSmoothTransition(false);
      setZoom(nextZoom);
      if (nextZoom <= 1.01) {
        setZoom(1);
        setPan({ x: 0, y: 0 });
      } else {
        setLoupe((prev) => (prev.visible ? { ...prev, visible: false } : prev));
        if (delta > 0) {
          const factor = (nextZoom - zoom) / nextZoom;
          const nextX = pan.x + ((50 - pctX) / 100) * rect.width * factor * 1.4;
          const nextY = pan.y + ((50 - pctY) / 100) * rect.height * factor * 1.4;
          setPan(clampPan(nextX, nextY, nextZoom));
        } else {
          setPan((prev) => clampPan(prev.x * 0.9, prev.y * 0.9, nextZoom));
        }
      }
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [mode, zoom, pan.x, pan.y, isFullscreen, clampPan]);

  const activate360Or3D = useCallback(() => {
    setUnavailableHint(false);
    setPerspectiveOverrideUrl(null);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setLoupe((prev) => (prev.visible ? { ...prev, visible: false } : prev));

    if (canUse3D) {
      setMode((curr) => (curr === '3d' ? 'gallery' : '3d'));
      return;
    }
    if (canUse360) {
      setMode((curr) => {
        const next = curr === '360' ? 'gallery' : '360';
        setAutoSpin(next === '360');
        return next;
      });
      return;
    }
    // Honest graceful fallback when product does not yet have 360° frames or a 3D model
    setUnavailableHint(true);
  }, [canUse3D, canUse360]);

  const switchToGallery = useCallback(() => {
    setMode('gallery');
    setAutoSpin(false);
    setPerspectiveOverrideUrl(null);
    setUnavailableHint(false);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setActivePerspective(defaultPerspective);
  }, [defaultPerspective]);

  const selectPerspective = useCallback(
    (key: PerspectiveKey) => {
      setActivePerspective(key);
      setAutoSpin(false);
      setUnavailableHint(false);
      setZoom(1);
      setPan({ x: 0, y: 0 });
      if (canUse3D) {
        setMode('3d');
        setPerspectiveOverrideUrl(null);
        return;
      }
      const targetUrl = assets.perspectiveImages[key];
      if (!targetUrl) return;
      if (canUse360) {
        const matchedFrameIdx = assets.frames360.indexOf(targetUrl);
        setMode('360');
        if (matchedFrameIdx >= 0) {
          setPerspectiveOverrideUrl(null);
          setFrameIndex(matchedFrameIdx);
        } else {
          // Dedicated overhead Top or base Bottom photograph
          setPerspectiveOverrideUrl(targetUrl);
        }
      } else {
        setMode('gallery');
        setPerspectiveOverrideUrl(null);
        onSelectImage(targetUrl);
      }
    },
    [canUse3D, canUse360, assets.perspectiveImages, assets.frames360, onSelectImage],
  );

  const resetView = useCallback(() => {
    setSmoothTransition(true);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setActivePerspective(defaultPerspective);
    setPerspectiveOverrideUrl(null);
    setFrameIndex(defaultFrameIndex);
    setAutoSpin(false);
    setUnavailableHint(false);
    if (mode === '3d') {
      setModelResetSignal((n) => n + 1);
    } else if (gallery[0]) {
      onSelectImage(gallery[0]);
    }
  }, [mode, gallery, onSelectImage, defaultFrameIndex, defaultPerspective]);

  const toggleFullscreen = useCallback(async () => {
    setLoupe((prev) => (prev.visible ? { ...prev, visible: false } : prev));
    if (isFullscreen) {
      if (document.fullscreenElement) {
        try {
          await document.exitFullscreen();
        } catch {
          // ignore
        }
      }
      setIsFullscreen(false);
      setNativeFullscreen(false);
      return;
    }

    setIsFullscreen(true);
    if (rootRef.current?.requestFullscreen) {
      try {
        await rootRef.current.requestFullscreen();
        setNativeFullscreen(true);
      } catch {
        setNativeFullscreen(false);
      }
    }
  }, [isFullscreen]);

  // Keyboard accessibility controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inViewer = isFullscreen || (rootRef.current && target && rootRef.current.contains(target));
      if (!inViewer) return;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if (e.key === 'Escape') {
        if (zoom > 1.01) applyZoom(1);
        else if (isFullscreen) void toggleFullscreen();
      } else if (e.key === 'ArrowRight') {
        if (mode === '360' && canUse360) {
          e.preventDefault();
          setHasRotated360(true);
          setFrameIndex((i) => (i + 1) % total360Frames);
        } else if (gallery.length > 1) {
          e.preventDefault();
          const currentIdx = Math.max(0, gallery.indexOf(activeImage || product.image));
          onSelectImage(gallery[(currentIdx + 1) % gallery.length]);
        }
      } else if (e.key === 'ArrowLeft') {
        if (mode === '360' && canUse360) {
          e.preventDefault();
          setHasRotated360(true);
          setFrameIndex((i) => (i - 1 + total360Frames) % total360Frames);
        } else if (gallery.length > 1) {
          e.preventDefault();
          const currentIdx = Math.max(0, gallery.indexOf(activeImage || product.image));
          onSelectImage(gallery[(currentIdx - 1 + gallery.length) % gallery.length]);
        }
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        applyZoom(zoom + 0.5);
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        applyZoom(zoom - 0.5);
      } else if (e.key === '0' || e.key.toLowerCase() === 'r') {
        resetView();
      } else if (e.key.toLowerCase() === 'f') {
        void toggleFullscreen();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isFullscreen,
    zoom,
    mode,
    canUse360,
    total360Frames,
    gallery,
    activeImage,
    product.image,
    onSelectImage,
    applyZoom,
    resetView,
    toggleFullscreen,
  ]);

  // Pointer handlers: hover magnifier, left-click horizontal 360° drag, zoomed pan, mobile swipe & pinch-to-zoom
  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (mode === '3d') return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const targetEl = e.target as HTMLElement;
    if (targetEl.closest('button, a, input, [data-viewer-control="true"]')) return;

    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // Engage two-finger pinch-to-zoom when 2 touch pointers are down
    if (activePointersRef.current.size === 2) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      pinchStateRef.current = { active: true, startDist: Math.max(10, dist), startZoom: zoom };
      dragStateRef.current.active = false;
      setIsDragging(false);
      setSmoothTransition(false);
      setLoupe((prev) => (prev.visible ? { ...prev, visible: false } : prev));
      return;
    }

    // Touch double-tap zoom toggle
    if (e.pointerType !== 'mouse') {
      const now = performance.now();
      const isDoubleTap = now - dragStateRef.current.lastTapTime < 280;
      dragStateRef.current.lastTapTime = now;
      if (isDoubleTap) {
        const rect = e.currentTarget.getBoundingClientRect();
        const pctX = ((e.clientX - rect.left) / rect.width) * 100;
        const pctY = ((e.clientY - rect.top) / rect.height) * 100;
        if (zoom > 1.05) applyZoom(1);
        else applyZoom(DOUBLE_CLICK_ZOOM, pctX, pctY);
        return;
      }
    }

    const canDragNow = zoom > 1.01 || canUse360;
    if (!canDragNow) return;

    dragStateRef.current = {
      ...dragStateRef.current,
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startPanX: pan.x,
      startPanY: pan.y,
      startFrame: frameIndex,
    };
    setAutoSpin(false);
    setSmoothTransition(false);
    setLoupe((prev) => (prev.visible ? { ...prev, visible: false } : prev));
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if unsupported
    }
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (mode === '3d') return;
    const stage = e.currentTarget;
    const stageRect = stage.getBoundingClientRect();

    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    // Two-finger pinch-to-zoom on touch screens
    if (pinchStateRef.current.active && activePointersRef.current.size === 2) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const scale = dist / pinchStateRef.current.startDist;
      const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number((pinchStateRef.current.startZoom * scale).toFixed(2))));
      setZoom(nextZoom);
      if (nextZoom <= 1.01) {
        setZoom(1);
        setPan({ x: 0, y: 0 });
      } else {
        setPan((prev) => clampPan(prev.x, prev.y, nextZoom));
      }
      return;
    }

    // Desktop Hover Magnifying Glass (anchored pixel-accurately to rendered <img> bounding box)
    if (!dragStateRef.current.active) {
      if (e.pointerType === 'mouse' && loupeEnabled && zoom <= 1.01 && imgRef.current) {
        const targetEl = e.target as HTMLElement;
        if (targetEl.closest('button, a, input, [data-viewer-control="true"]')) {
          setLoupe((prev) => (prev.visible ? { ...prev, visible: false } : prev));
          return;
        }
        const imgRect = imgRef.current.getBoundingClientRect();
        const insideImg =
          e.clientX >= imgRect.left &&
          e.clientX <= imgRect.right &&
          e.clientY >= imgRect.top &&
          e.clientY <= imgRect.bottom;
        if (!insideImg || imgRect.width <= 0 || imgRect.height <= 0) {
          setLoupe((prev) => (prev.visible ? { ...prev, visible: false } : prev));
          return;
        }
        setLoupe({
          visible: true,
          stageX: e.clientX - stageRect.left,
          stageY: e.clientY - stageRect.top,
          imgX: e.clientX - imgRect.left,
          imgY: e.clientY - imgRect.top,
          imgWidth: imgRect.width,
          imgHeight: imgRect.height,
        });
      }
      return;
    }

    const dx = e.clientX - dragStateRef.current.startX;
    const dy = e.clientY - dragStateRef.current.startY;
    if (Math.hypot(dx, dy) > 3) {
      setIsDragging(true);
    }

    // Pan smoothly while zoomed in
    if (zoom > 1.01) {
      setPan(clampPan(dragStateRef.current.startPanX + dx, dragStateRef.current.startPanY + dy, zoom));
      return;
    }

    // Smooth continuous horizontal 360° frame rotation (when genuine 360° frames exist)
    if (canUse360 && Math.abs(dx) > 4) {
      if (mode !== '360') setMode('360');
      if (perspectiveOverrideUrl) setPerspectiveOverrideUrl(null);
      setHasRotated360(true);
      const fullTurnPx = Math.max(240, stageRect.width * 0.85);
      const frameDelta = Math.round((dx / fullTurnPx) * total360Frames);
      const nextFrame = (((dragStateRef.current.startFrame + frameDelta) % total360Frames) + total360Frames) % total360Frames;
      if (nextFrame !== frameIndex) {
        setFrameIndex(nextFrame);
      }
    }
  };

  const handlePointerUpOrCancel = (e: ReactPointerEvent<HTMLDivElement>) => {
    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size < 2) {
      pinchStateRef.current.active = false;
    }
    if (dragStateRef.current.active && dragStateRef.current.pointerId === e.pointerId) {
      dragStateRef.current.active = false;
      dragStateRef.current.pointerId = null;
      setIsDragging(false);
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
  };

  const handlePointerEnter = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse') {
      setIsStageHovered(true);
    }
  };

  const handlePointerLeave = () => {
    setIsStageHovered(false);
    setLoupe((prev) => (prev.visible ? { ...prev, visible: false } : prev));
  };

  const handleDoubleClick = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (mode === '3d') return;
    const targetEl = e.target as HTMLElement;
    if (targetEl.closest('button, a, input, [data-viewer-control="true"]')) return;
    setAutoSpin(false);
    const rect = e.currentTarget.getBoundingClientRect();
    const pctX = ((e.clientX - rect.left) / rect.width) * 100;
    const pctY = ((e.clientY - rect.top) / rect.height) * 100;
    if (zoom > 1.05) applyZoom(1);
    else applyZoom(DOUBLE_CLICK_ZOOM, pctX, pctY);
  };

  const displayedSrc =
    perspectiveOverrideUrl ??
    (mode === '360' && canUse360
      ? assets.frames360[frameIndex] || resolveMediaUrl(product.image)
      : resolveMediaUrl(activeImage || product.image));

  const stageCursor =
    mode === '3d'
      ? 'grab'
      : zoom > 1.01
        ? isDragging
          ? 'grabbing'
          : 'grab'
        : mode === '360' && canUse360
          ? isDragging
            ? 'grabbing'
            : 'ew-resize'
          : loupeEnabled
            ? 'zoom-in'
            : 'default';

  const activeAngleDeg = canUse360 && total360Frames > 0 ? Math.round((frameIndex / total360Frames) * 360) : 0;

  return (
    <div
      ref={rootRef}
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 flex flex-col bg-[#021410] text-[#f3eddf]'
          : 'relative flex flex-col'
      }
    >
      {/* Fullscreen Top Header */}
      {isFullscreen && (
        <div className="flex items-center justify-between gap-4 border-b border-[#21453a] bg-[#031c17] px-5 py-3.5 sm:px-8">
          <div className="min-w-0">
            <p className="mono text-[9px] uppercase tracking-[.22em] text-[#d0ae68]">
              MANZOOR Inspection Viewer · {product.sku}
            </p>
            <h2 className="serif truncate text-xl text-[#f3eddf] sm:text-2xl">{product.name}</h2>
          </div>
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label="Exit fullscreen"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#d3b46e]/60 bg-[#05241d] px-3.5 py-2 text-[10px] uppercase tracking-[.16em] text-[#e3c88f] transition hover:border-[#d3b46e] hover:bg-[#0d3c31]"
          >
            <X size={15} /> Close
          </button>
        </div>
      )}

      {/* Main Product Inspection Stage */}
      <div
        ref={stageRef}
        tabIndex={0}
        role="region"
        aria-label={`${product.name} interactive product viewer`}
        onPointerEnter={handlePointerEnter}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUpOrCancel}
        onPointerCancel={handlePointerUpOrCancel}
        onPointerLeave={handlePointerLeave}
        onDoubleClick={handleDoubleClick}
        style={{
          cursor: stageCursor,
          touchAction: mode === '3d' || (mode === '360' && canUse360) || zoom > 1.01 ? 'none' : 'pan-y',
        }}
        className={`relative flex select-none items-center justify-center overflow-hidden border border-[#24483d] bg-[#07241d] outline-none focus-visible:ring-1 focus-visible:ring-[#d3b46e] ${
          isFullscreen ? 'flex-1 w-full border-x-0 border-t-0' : 'aspect-[3/4] w-full'
        }`}
      >
        {/* MODE B: Genuine Lazy-Loaded Three.js GLB/GLTF 3D Product Viewer */}
        {mode === '3d' && canUse3D && assets.model3dUrl ? (
          <Suspense
            fallback={
              <div className="flex h-full w-full items-center justify-center text-xs uppercase tracking-[.18em] text-[#e3c88f]">
                Initializing 3D Viewer…
              </div>
            }
          >
            <LazyProductModel3DViewer
              modelUrl={assets.model3dUrl}
              productName={product.name}
              perspective={activePerspective}
              zoomStepSignal={modelZoomSignal}
              resetSignal={modelResetSignal}
              onError={() => {
                setModelFailed(true);
                setMode('gallery');
              }}
            />
          </Suspense>
        ) : (
          /* MODE A (360° Frame Photography) or High-Res Standard Gallery */
          <>
            <div
              className={`flex h-full w-full items-center justify-center ${
                smoothTransition ? 'transition-transform duration-200 ease-out' : 'transition-none'
              }`}
              style={{
                transform: zoom > 1.01 ? `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})` : 'none',
              }}
            >
              <img
                ref={imgRef}
                src={displayedSrc}
                alt={product.image_alt || product.name}
                draggable={false}
                className={`pointer-events-none select-none object-contain ${
                  isFullscreen ? 'max-h-[78vh] max-w-[90vw]' : 'max-h-full max-w-full'
                }`}
              />
            </div>

            {/* Pixel-Accurate Hover Magnifying Lens (Desktop Mouse Hover) */}
            {loupe.visible && zoom <= 1.01 && !isDragging && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute z-30 hidden overflow-hidden rounded-full border-2 border-[#d3b46e]/90 bg-[#051d17] shadow-[0_14px_38px_rgba(0,0,0,0.65)] sm:block"
                style={{
                  width: LOUPE_SIZE,
                  height: LOUPE_SIZE,
                  left: Math.max(
                    10,
                    Math.min((stageRef.current?.clientWidth ?? 400) - LOUPE_SIZE - 10, loupe.stageX - LOUPE_SIZE / 2),
                  ),
                  top: Math.max(
                    10,
                    Math.min((stageRef.current?.clientHeight ?? 500) - LOUPE_SIZE - 10, loupe.stageY - LOUPE_SIZE / 2),
                  ),
                  backgroundImage: `url(${displayedSrc})`,
                  backgroundRepeat: 'no-repeat',
                  backgroundSize: `${loupe.imgWidth * LOUPE_MAGNIFICATION}px ${loupe.imgHeight * LOUPE_MAGNIFICATION}px`,
                  backgroundPosition: `${-(loupe.imgX * LOUPE_MAGNIFICATION - LOUPE_SIZE / 2)}px ${-(loupe.imgY * LOUPE_MAGNIFICATION - LOUPE_SIZE / 2)}px`,
                }}
              >
                <span className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-[#031c17]/85 px-2 py-0.5 font-mono text-[8px] uppercase tracking-[.14em] text-[#e3c88f]">
                  {LOUPE_MAGNIFICATION.toFixed(1)}×
                </span>
              </div>
            )}
          </>
        )}

        {/* Top-Left Minimal Telemetry Badge */}
        <div data-viewer-control="true" className="pointer-events-none absolute left-3 top-3 z-20 flex flex-col gap-1.5">
          {mode === '360' && canUse360 && (
            <span className="inline-flex w-fit items-center gap-1.5 border border-[#d3b46e]/45 bg-[#031c17]/85 px-2.5 py-1 font-mono text-[10px] tracking-[.12em] text-[#e3c88f] backdrop-blur-sm">
              <Rotate3d size={12} /> {activeAngleDeg}° · {frameIndex + 1}/{total360Frames}
            </span>
          )}
          {mode === '3d' && canUse3D && (
            <span className="inline-flex w-fit items-center gap-1.5 border border-[#d3b46e]/45 bg-[#031c17]/85 px-2.5 py-1 text-[10px] uppercase tracking-[.14em] text-[#e3c88f] backdrop-blur-sm">
              <Box size={12} /> 3D Model · Drag to Orbit
            </span>
          )}
          {zoom > 1.01 && mode !== '3d' && (
            <span className="inline-flex w-fit items-center gap-1.5 border border-[#d3b46e]/50 bg-[#031c17]/88 px-2.5 py-1 font-mono text-[10px] text-[#e3c88f] backdrop-blur-sm">
              <ZoomIn size={12} /> {zoom.toFixed(1)}× · Drag to Pan
            </span>
          )}
        </div>

        {/* Top-Right Minimal Quick Actions (Magnifier & Fullscreen) */}
        <div data-viewer-control="true" className="absolute right-3 top-3 z-20 flex items-center gap-1.5">
          {mode !== '3d' && (
            <button
              type="button"
              onClick={() => {
                setLoupeEnabled((v) => !v);
                setLoupe((prev) => (prev.visible ? { ...prev, visible: false } : prev));
              }}
              title={loupeEnabled ? 'Disable Hover Magnifier' : 'Enable Hover Magnifier'}
              aria-label="Toggle hover magnifying lens"
              className={`hidden h-9 w-9 place-items-center border backdrop-blur-sm transition sm:grid ${
                loupeEnabled
                  ? 'border-[#d3b46e]/70 bg-[#082f26]/85 text-[#e3c88f]'
                  : 'border-[#2a4f43] bg-[#031c17]/75 text-[#9ea79d] hover:border-[#d3b46e]/60 hover:text-[#e3c88f]'
              }`}
            >
              <Search size={14} />
            </button>
          )}
          <button
            type="button"
            onClick={toggleFullscreen}
            title={isFullscreen ? 'Exit Fullscreen (Esc)' : 'Fullscreen View (F)'}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Open fullscreen'}
            className="grid h-9 w-9 place-items-center border border-[#d3b46e]/40 bg-[#031c17]/80 text-[#e3c88f] backdrop-blur-sm transition hover:border-[#d3b46e] hover:bg-[#082f26]"
          >
            {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </button>
        </div>

        {/* Standard Gallery Prev/Next Arrows when multiple gallery photos exist */}
        {mode === 'gallery' && gallery.length > 1 && zoom <= 1.01 && (
          <>
            <button
              type="button"
              data-viewer-control="true"
              onClick={(e) => {
                e.stopPropagation();
                const currIdx = Math.max(0, gallery.indexOf(activeImage || product.image));
                onSelectImage(gallery[(currIdx - 1 + gallery.length) % gallery.length]);
              }}
              aria-label="Previous gallery image"
              className="absolute left-3 top-1/2 z-20 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full border border-[#d3b46e]/40 bg-[#031c17]/75 text-[#e3c88f] opacity-80 backdrop-blur-sm transition hover:border-[#d3b46e] hover:opacity-100"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              data-viewer-control="true"
              onClick={(e) => {
                e.stopPropagation();
                const currIdx = Math.max(0, gallery.indexOf(activeImage || product.image));
                onSelectImage(gallery[(currIdx + 1) % gallery.length]);
              }}
              aria-label="Next gallery image"
              className="absolute right-3 top-1/2 z-20 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full border border-[#d3b46e]/40 bg-[#031c17]/75 text-[#e3c88f] opacity-80 backdrop-blur-sm transition hover:border-[#d3b46e] hover:opacity-100"
            >
              <ChevronRight size={16} />
            </button>
          </>
        )}

        {/* Subtle "Drag to Rotate 360°" Overlay (shown when 360° / 3D is active before first drag) */}
        {(mode === '360' || mode === '3d') && !hasRotated360 && zoom <= 1.01 && (
          <div className="pointer-events-none absolute bottom-3 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap">
            <span className="inline-flex items-center gap-2 border border-[#d3b46e]/45 bg-[#031c17]/82 px-3.5 py-1.5 text-[10px] uppercase tracking-[.16em] text-[#e3c88f] backdrop-blur-sm">
              <MoveHorizontal size={13} className="text-[#d0ae68]" /> Drag to Rotate 360°
            </span>
          </div>
        )}

        {/* Honest, Unobtrusive Notice when 360° assets are not yet supplied for a product */}
        {unavailableHint && !hasInteractive360Or3D && (
          <div
            data-viewer-control="true"
            className="absolute bottom-3 left-3 right-3 z-30 mx-auto flex max-w-md items-start justify-between gap-3 border border-[#d3b46e]/55 bg-[#031c17]/95 px-3.5 py-2.5 text-[11px] leading-relaxed text-[#dfd9c8] shadow-xl backdrop-blur-md"
          >
            <span>
              Multi-angle 360° photography for this piece is being prepared. Hover to magnify details, scroll or
              double-click to zoom up to 3.5×, or open fullscreen inspection.
            </span>
            <button
              type="button"
              onClick={() => setUnavailableHint(false)}
              aria-label="Dismiss notice"
              className="mt-0.5 shrink-0 text-[#9ea79d] hover:text-white"
            >
              <X size={14} />
            </button>
          </div>
        )}

        {/* Progressive Lazy-Loading Progress Hairline for 360° Sequence */}
        {loadProgress && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 h-0.5 bg-[#0b352b]">
            <div
              className="h-full bg-[#d3b46e] transition-all duration-200"
              style={{ width: `${Math.round((loadProgress.loaded / Math.max(1, loadProgress.total)) * 100)}%` }}
            />
          </div>
        )}
      </div>

      {/* Minimalist Luxury Control Toolbar (Unobtrusive — Positioned Cleanly Below Image) */}
      <div
        className={`border border-t-0 border-[#24483d] bg-[#041d17] ${
          isFullscreen ? 'px-5 py-3 sm:px-8' : 'px-3 py-2.5'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Mode Controls: Standard Gallery & 360° Rotation */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={switchToGallery}
              aria-label="Standard Gallery"
              title="Standard Gallery"
              className={`inline-flex items-center gap-1.5 border px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[.13em] transition ${
                mode === 'gallery'
                  ? 'border-[#d3b46e] bg-[#d3b46e] text-[#031c17]'
                  : 'border-[#274c40] bg-[#07261f] text-[#d0cbbb] hover:border-[#d3b46e]/70 hover:text-[#e3c88f]'
              }`}
            >
              <Images size={13} />
              <span>Gallery</span>
            </button>

            <button
              type="button"
              onClick={activate360Or3D}
              aria-label={canUse3D ? '3D and 360 degree rotation view' : '360 degree rotation view'}
              title={
                hasInteractive360Or3D
                  ? 'Activate 360° Rotation Viewer'
                  : '360° Rotation (Activates once 360° frames or 3D model are added)'
              }
              className={`inline-flex items-center gap-1.5 border px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[.13em] transition ${
                mode === '360' || mode === '3d'
                  ? 'border-[#d3b46e] bg-[#d3b46e] text-[#031c17]'
                  : hasInteractive360Or3D
                    ? 'border-[#274c40] bg-[#07261f] text-[#e3c88f] hover:border-[#d3b46e]'
                    : 'border-[#223f36] bg-[#06201a] text-[#8fa096] hover:border-[#d3b46e]/50 hover:text-[#e3c88f]'
              }`}
            >
              <Rotate3d size={13} />
              <span>{canUse3D ? '360° · 3D' : '360°'}</span>
            </button>

            {mode === '360' && canUse360 && (
              <button
                type="button"
                onClick={() => {
                  setPerspectiveOverrideUrl(null);
                  if (zoom > 1.01) applyZoom(1);
                  setAutoSpin((s) => !s);
                }}
                aria-label={autoSpin ? 'Pause 360 degree auto-rotation' : 'Play 360 degree auto-rotation'}
                title={autoSpin ? 'Pause Auto-Spin' : 'Auto-Spin 360°'}
                className="grid h-8 w-8 place-items-center border border-[#274c40] bg-[#07261f] text-[#e3c88f] transition hover:border-[#d3b46e]"
              >
                {autoSpin ? <Pause size={12} /> : <Play size={12} />}
              </button>
            )}
          </div>

          {/* Precision Inspection Controls: Zoom In, Zoom Out, Reset, Fullscreen */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => applyZoom(zoom - 0.5)}
              disabled={mode !== '3d' && zoom <= MIN_ZOOM}
              aria-label="Zoom Out"
              title="Zoom Out (-)"
              className="grid h-8 w-8 place-items-center border border-[#274c40] bg-[#07261f] text-[#e3c88f] transition hover:border-[#d3b46e] disabled:opacity-35"
            >
              <ZoomOut size={14} />
            </button>
            {mode !== '3d' && (
              <span className="min-w-[34px] text-center font-mono text-[10px] text-[#e3c88f]">
                {zoom.toFixed(1)}×
              </span>
            )}
            <button
              type="button"
              onClick={() => applyZoom(zoom + 0.5)}
              disabled={mode !== '3d' && zoom >= MAX_ZOOM}
              aria-label="Zoom In"
              title="Zoom In (+)"
              className="grid h-8 w-8 place-items-center border border-[#274c40] bg-[#07261f] text-[#e3c88f] transition hover:border-[#d3b46e] disabled:opacity-35"
            >
              <ZoomIn size={14} />
            </button>
            <button
              type="button"
              onClick={resetView}
              aria-label="Reset View"
              title="Reset View (R)"
              className="grid h-8 w-8 place-items-center border border-[#274c40] bg-[#07261f] text-[#d0cbbb] transition hover:border-[#d3b46e] hover:text-[#e3c88f]"
            >
              <RotateCcw size={13} />
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
              title={isFullscreen ? 'Exit Fullscreen (Esc)' : 'Fullscreen (F)'}
              className="grid h-8 w-8 place-items-center border border-[#274c40] bg-[#07261f] text-[#d0cbbb] transition hover:border-[#d3b46e] hover:text-[#e3c88f]"
            >
              {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
            </button>
          </div>
        </div>

        {/* Real Multi-Angle / Isometric Perspective Selector (ONLY renders when genuine 3D model or supplied angle photos exist) */}
        {hasRealPerspectives && (
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-[#1d3c32] pt-2.5">
            {PERSPECTIVE_SPECS.filter((spec) => assets.availablePerspectives.includes(spec.key)).map((spec) => {
              const isSelected =
                mode === '3d'
                  ? activePerspective === spec.key
                  : assets.perspectiveImages[spec.key] === displayedSrc;
              return (
                <button
                  key={spec.key}
                  type="button"
                  onClick={() => selectPerspective(spec.key)}
                  className={`border px-2.5 py-1 text-[10px] uppercase tracking-[.12em] transition ${
                    isSelected
                      ? 'border-[#d3b46e] bg-[#d3b46e] font-semibold text-[#031c17]'
                      : 'border-[#274c40] bg-[#07261f] text-[#d0cbbb] hover:border-[#d3b46e]/70 hover:text-[#e3c88f]'
                  }`}
                >
                  {spec.shortLabel}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Existing Standard Gallery Thumbnails (Preserved Intact) */}
      {!isFullscreen && gallery.length > 1 && (
        <div className="mt-3.5 flex gap-2.5 overflow-x-auto pb-1">
          {gallery.map((imgUrl, idx) => {
            const resolvedThumb = resolveMediaUrl(imgUrl);
            const isSelected = displayedSrc === resolvedThumb;
            return (
              <button
                key={`${imgUrl}-${idx}`}
                type="button"
                onClick={() => {
                  setAutoSpin(false);
                  setPerspectiveOverrideUrl(null);
                  const matchedIdx = canUse360 ? assets.frames360.indexOf(resolvedThumb) : -1;
                  if (matchedIdx >= 0) {
                    setMode('360');
                    setFrameIndex(matchedIdx);
                  } else {
                    setMode('gallery');
                    onSelectImage(imgUrl);
                  }
                  setZoom(1);
                  setPan({ x: 0, y: 0 });
                }}
                className={`h-24 w-20 shrink-0 overflow-hidden border transition ${
                  isSelected ? 'border-[#d3b46e]' : 'border-[#24483d] opacity-70 hover:opacity-100'
                }`}
              >
                <img
                  src={resolvedThumb}
                  alt={`${product.name} view ${idx + 1}`}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
