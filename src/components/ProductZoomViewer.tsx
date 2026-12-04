import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  RotateCcw,
  Search,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { resolveMediaUrl, type Product } from '@/lib/store-api';

type ProductZoomViewerProps = {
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
  stageX: number;
  stageY: number;
  imgX: number;
  imgY: number;
  imgWidth: number;
  imgHeight: number;
};

export function ProductZoomViewer({
  product,
  gallery,
  activeImage,
  onSelectImage,
}: ProductZoomViewerProps) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [smoothTransition, setSmoothTransition] = useState(true);
  const [isDragging, setIsDragging] = useState(false);

  // Desktop hover magnifying glass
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

  // Fullscreen state (native Fullscreen API + fixed-overlay fallback)
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [nativeFullscreen, setNativeFullscreen] = useState(false);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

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
    lastTapTime: number;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    startPanX: 0,
    startPanY: 0,
    lastTapTime: 0,
  });

  // Reset zoom and pan cleanly when switching products
  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setLoupe((prev) => (prev.visible ? { ...prev, visible: false } : prev));
  }, [product.slug]);

  // Sync browser Fullscreen API exits
  useEffect(() => {
    const onFullscreenChange = () => {
      const active = Boolean(document.fullscreenElement);
      setNativeFullscreen(active);
      if (!active) setIsFullscreen(false);
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  // Lock background page scroll during fixed-overlay fullscreen fallback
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
      const clamped = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number(targetZoom.toFixed(2))));
      setSmoothTransition(true);
      if (clamped <= 1.01) {
        setZoom(1);
        setPan({ x: 0, y: 0 });
        return;
      }
      setZoom(clamped);
      setLoupe((prev) => (prev.visible ? { ...prev, visible: false } : prev));
      const rect = stageRef.current?.getBoundingClientRect();
      if (rect) {
        const offsetX = ((50 - focalPctX) / 100) * rect.width * (clamped - 1);
        const offsetY = ((50 - focalPctY) / 100) * rect.height * (clamped - 1);
        setPan(clampPan(offsetX, offsetY, clamped));
      }
    },
    [clampPan],
  );

  // Smooth wheel zoom in/out while letting normal downward page scroll pass through at 1x
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      if (!isFullscreen && zoom <= 1.01 && e.deltaY > 0) {
        return;
      }
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const pctX = ((e.clientX - rect.left) / rect.width) * 100;
      const pctY = ((e.clientY - rect.top) / rect.height) * 100;
      const delta = -e.deltaY * 0.0022;
      const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number((zoom + delta).toFixed(2))));

      setSmoothTransition(false);
      if (nextZoom <= 1.01) {
        setZoom(1);
        setPan({ x: 0, y: 0 });
      } else {
        setZoom(nextZoom);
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
  }, [zoom, pan.x, pan.y, isFullscreen, clampPan]);

  const resetZoom = useCallback(() => {
    setSmoothTransition(true);
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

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

  // Keyboard shortcuts for zoom, reset, and fullscreen
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inViewer = isFullscreen || (rootRef.current && target && rootRef.current.contains(target));
      if (!inViewer) return;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if (e.key === 'Escape') {
        if (zoom > 1.01) applyZoom(1);
        else if (isFullscreen) void toggleFullscreen();
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        applyZoom(zoom + 0.5);
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        applyZoom(zoom - 0.5);
      } else if (e.key === '0' || e.key.toLowerCase() === 'r') {
        resetZoom();
      } else if (e.key.toLowerCase() === 'f') {
        void toggleFullscreen();
      } else if (e.key === 'ArrowRight' && gallery.length > 1) {
        e.preventDefault();
        const currIdx = Math.max(0, gallery.indexOf(activeImage || product.image));
        onSelectImage(gallery[(currIdx + 1) % gallery.length]);
      } else if (e.key === 'ArrowLeft' && gallery.length > 1) {
        e.preventDefault();
        const currIdx = Math.max(0, gallery.indexOf(activeImage || product.image));
        onSelectImage(gallery[(currIdx - 1 + gallery.length) % gallery.length]);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreen, zoom, applyZoom, resetZoom, toggleFullscreen, gallery, activeImage, product.image, onSelectImage]);

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const targetEl = e.target as HTMLElement;
    if (targetEl.closest('button, a, input, [data-viewer-control="true"]')) return;

    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // Two-finger pinch-to-zoom on touch devices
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

    // Pan only when zoomed in
    if (zoom <= 1.01) return;

    dragStateRef.current = {
      ...dragStateRef.current,
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startPanX: pan.x,
      startPanY: pan.y,
    };
    setSmoothTransition(false);
    setLoupe((prev) => (prev.visible ? { ...prev, visible: false } : prev));
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const stage = e.currentTarget;
    const stageRect = stage.getBoundingClientRect();

    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    // Two-finger pinch-to-zoom
    if (pinchStateRef.current.active && activePointersRef.current.size === 2) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const scale = dist / pinchStateRef.current.startDist;
      const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number((pinchStateRef.current.startZoom * scale).toFixed(2))));
      if (nextZoom <= 1.01) {
        setZoom(1);
        setPan({ x: 0, y: 0 });
      } else {
        setZoom(nextZoom);
        setPan((prev) => clampPan(prev.x, prev.y, nextZoom));
      }
      return;
    }

    // Hover magnifying lens (desktop mouse hover when at 1x zoom)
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

    // Pan smoothly while zoomed in
    const dx = e.clientX - dragStateRef.current.startX;
    const dy = e.clientY - dragStateRef.current.startY;
    if (Math.hypot(dx, dy) > 3) {
      setIsDragging(true);
    }
    if (zoom > 1.01) {
      setPan(clampPan(dragStateRef.current.startPanX + dx, dragStateRef.current.startPanY + dy, zoom));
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

  const handlePointerLeave = () => {
    setLoupe((prev) => (prev.visible ? { ...prev, visible: false } : prev));
  };

  const handleDoubleClick = (e: ReactMouseEvent<HTMLDivElement>) => {
    const targetEl = e.target as HTMLElement;
    if (targetEl.closest('button, a, input, [data-viewer-control="true"]')) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pctX = ((e.clientX - rect.left) / rect.width) * 100;
    const pctY = ((e.clientY - rect.top) / rect.height) * 100;
    if (zoom > 1.05) applyZoom(1);
    else applyZoom(DOUBLE_CLICK_ZOOM, pctX, pctY);
  };

  const displayedSrc = resolveMediaUrl(activeImage || product.image);
  const stageCursor =
    zoom > 1.01 ? (isDragging ? 'grabbing' : 'grab') : loupeEnabled ? 'zoom-in' : 'default';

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
              MANZOOR Detail View · {product.sku}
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

      {/* Product Image Zoom Stage */}
      <div
        ref={stageRef}
        tabIndex={0}
        role="region"
        aria-label={`${product.name} product image zoom viewer`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUpOrCancel}
        onPointerCancel={handlePointerUpOrCancel}
        onPointerLeave={handlePointerLeave}
        onDoubleClick={handleDoubleClick}
        style={{
          cursor: stageCursor,
          touchAction: zoom > 1.01 ? 'none' : 'pan-y',
        }}
        className={`relative flex select-none items-center justify-center overflow-hidden border border-[#24483d] bg-[#07241d] outline-none focus-visible:ring-1 focus-visible:ring-[#d3b46e] ${
          isFullscreen ? 'flex-1 w-full border-x-0 border-t-0' : 'aspect-[3/4] w-full'
        }`}
      >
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

        {/* Hover Magnifying Lens (Desktop Mouse Hover) */}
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

        {/* Active Zoom Indicator */}
        {zoom > 1.01 && (
          <div data-viewer-control="true" className="pointer-events-none absolute left-3 top-3 z-20">
            <span className="inline-flex items-center gap-1.5 border border-[#d3b46e]/50 bg-[#031c17]/88 px-2.5 py-1 font-mono text-[10px] text-[#e3c88f] backdrop-blur-sm">
              <ZoomIn size={12} /> {zoom.toFixed(1)}× · Drag to Pan
            </span>
          </div>
        )}

        {/* Top-Right Quick Actions (Hover Magnifier & Fullscreen) */}
        <div data-viewer-control="true" className="absolute right-3 top-3 z-20 flex items-center gap-1.5">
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

        {/* Gallery Prev/Next Arrows when multiple photos exist */}
        {gallery.length > 1 && zoom <= 1.01 && (
          <>
            <button
              type="button"
              data-viewer-control="true"
              onClick={(e) => {
                e.stopPropagation();
                const currIdx = Math.max(0, gallery.indexOf(activeImage || product.image));
                onSelectImage(gallery[(currIdx - 1 + gallery.length) % gallery.length]);
              }}
              aria-label="Previous image"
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
              aria-label="Next image"
              className="absolute right-3 top-1/2 z-20 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full border border-[#d3b46e]/40 bg-[#031c17]/75 text-[#e3c88f] opacity-80 backdrop-blur-sm transition hover:border-[#d3b46e] hover:opacity-100"
            >
              <ChevronRight size={16} />
            </button>
          </>
        )}
      </div>

      {/* Minimalist Zoom Control Bar */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 border border-t-0 border-[#24483d] bg-[#041d17] ${
          isFullscreen ? 'px-5 py-3 sm:px-8' : 'px-3 py-2.5'
        }`}
      >
        <span className="text-[10px] uppercase tracking-[.14em] text-[#9ea79d]">
          Hover, Scroll, or Double-Click to Zoom
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => applyZoom(zoom - 0.5)}
            disabled={zoom <= MIN_ZOOM}
            aria-label="Zoom Out"
            title="Zoom Out (-)"
            className="grid h-8 w-8 place-items-center border border-[#274c40] bg-[#07261f] text-[#e3c88f] transition hover:border-[#d3b46e] disabled:opacity-35"
          >
            <ZoomOut size={14} />
          </button>
          <span className="min-w-[36px] text-center font-mono text-[10px] text-[#e3c88f]">
            {zoom.toFixed(1)}×
          </span>
          <button
            type="button"
            onClick={() => applyZoom(zoom + 0.5)}
            disabled={zoom >= MAX_ZOOM}
            aria-label="Zoom In"
            title="Zoom In (+)"
            className="grid h-8 w-8 place-items-center border border-[#274c40] bg-[#07261f] text-[#e3c88f] transition hover:border-[#d3b46e] disabled:opacity-35"
          >
            <ZoomIn size={14} />
          </button>
          <button
            type="button"
            onClick={resetZoom}
            disabled={zoom <= MIN_ZOOM}
            aria-label="Reset Zoom"
            title="Reset Zoom (R)"
            className="grid h-8 w-8 place-items-center border border-[#274c40] bg-[#07261f] text-[#d0cbbb] transition hover:border-[#d3b46e] hover:text-[#e3c88f] disabled:opacity-35"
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

      {/* Standard Gallery Thumbnails */}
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
                  onSelectImage(imgUrl);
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
