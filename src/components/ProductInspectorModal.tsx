import {
  Box,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Rotate3d,
  RotateCcw,
  Ruler,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useEffect, useRef, useState, type PointerEvent, type WheelEvent } from 'react';
import { resolveMediaUrl, type Product } from '@/lib/store-api';

export type InspectMode = '360' | 'isometric' | 'macro';

type Props = {
  product: Product;
  gallery: string[];
  initialImage: string;
  initialMode?: InspectMode;
  onClose: () => void;
};

export function ProductInspectorModal({
  product,
  gallery,
  initialImage,
  initialMode = '360',
  onClose,
}: Props) {
  const images = gallery.length > 0 ? gallery : [product.image];
  const initialIndex = Math.max(0, images.indexOf(initialImage));
  const hasMultiAngle = images.length > 1;

  const [mode, setMode] = useState<InspectMode>(initialMode);
  const [frameIndex, setFrameIndex] = useState(initialIndex);

  // 360° / 3D orbit state
  const [yaw, setYaw] = useState(initialMode === 'isometric' ? -28 : 0); // -360..360 deg
  const [pitch, setPitch] = useState(initialMode === 'isometric' ? 20 : 4); // -25..30 deg
  const [autoSpin, setAutoSpin] = useState(initialMode === '360');

  // Macro zoom & pan state
  const [zoom, setZoom] = useState(initialMode === 'macro' ? 2.1 : 1);
  const [pan, setPan] = useState({ x: 0, y: 0 });

  // Pointer drag tracking
  const draggingRef = useRef(false);
  const dragStartRef = useRef({ x: 0, y: 0, yaw: 0, pitch: 0, panX: 0, panY: 0, frame: 0 });

  // Close on Escape & arrow keys for gallery / angle
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') {
        setAutoSpin(false);
        if (hasMultiAngle) setFrameIndex((i) => (i + 1) % images.length);
        else setYaw((y) => y + 15);
      }
      if (e.key === 'ArrowLeft') {
        setAutoSpin(false);
        if (hasMultiAngle) setFrameIndex((i) => (i - 1 + images.length) % images.length);
        else setYaw((y) => y - 15);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [hasMultiAngle, images.length, onClose]);

  // Smooth auto-orbit animation in 360° mode
  useEffect(() => {
    if (!autoSpin || mode !== '360') return;
    let rafId = 0;
    let lastTime = performance.now();
    let frameAccum = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      if (hasMultiAngle) {
        frameAccum += dt;
        if (frameAccum >= 0.45) {
          frameAccum = 0;
          setFrameIndex((i) => (i + 1) % images.length);
        }
        setYaw((y) => (y + dt * 28) % 360);
      } else {
        setYaw((y) => (y + dt * 36) % 360);
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [autoSpin, mode, hasMultiAngle, images.length]);

  function switchMode(next: InspectMode) {
    setMode(next);
    if (next === '360') {
      setZoom(1);
      setPan({ x: 0, y: 0 });
      setPitch(4);
      setAutoSpin(true);
    } else if (next === 'isometric') {
      setAutoSpin(false);
      setZoom(1);
      setPan({ x: 0, y: 0 });
      setYaw(-28);
      setPitch(22);
    } else {
      setAutoSpin(false);
      setYaw(0);
      setPitch(0);
      setZoom(2.1);
      setPan({ x: 0, y: 0 });
    }
  }

  function resetView() {
    if (mode === 'isometric') {
      setYaw(-28);
      setPitch(22);
    } else if (mode === '360') {
      setYaw(0);
      setPitch(4);
      setAutoSpin(false);
    } else {
      setZoom(2);
      setPan({ x: 0, y: 0 });
    }
  }

  function handlePointerDown(e: PointerEvent<HTMLDivElement>) {
    draggingRef.current = true;
    setAutoSpin(false);
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      yaw,
      pitch,
      panX: pan.x,
      panY: pan.y,
      frame: frameIndex,
    };
  }

  function handlePointerMove(e: PointerEvent<HTMLDivElement>) {
    if (!draggingRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;

    if (mode === 'macro') {
      const limit = Math.max(80, (zoom - 1) * 240);
      setPan({
        x: Math.max(-limit, Math.min(limit, dragStartRef.current.panX + dx)),
        y: Math.max(-limit, Math.min(limit, dragStartRef.current.panY + dy)),
      });
      return;
    }

    if (mode === '360' && hasMultiAngle) {
      const step = Math.round(dx / 38);
      const nextFrame = ((dragStartRef.current.frame + step) % images.length + images.length) % images.length;
      setFrameIndex(nextFrame);
    }

    setYaw(dragStartRef.current.yaw + dx * 0.45);
    setPitch(Math.max(-24, Math.min(32, dragStartRef.current.pitch - dy * 0.25)));
  }

  function handlePointerUp(e: PointerEvent<HTMLDivElement>) {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }
  }

  function handleWheel(e: WheelEvent<HTMLDivElement>) {
    if (mode !== 'macro') return;
    e.preventDefault();
    setZoom((z) => {
      const next = Math.max(1, Math.min(3.5, Number((z - e.deltaY * 0.0018).toFixed(2))));
      if (next <= 1) setPan({ x: 0, y: 0 });
      return next;
    });
  }

  // Smooth bounded 3D visual tilt derived from continuous 360° yaw (avoids backwards mirrored card while keeping fluid 360° orbit + lighting sweep!)
  const normalizedAngle = ((Math.round(yaw) % 360) + 360) % 360;
  const rad = (yaw * Math.PI) / 180;
  const visualRotateY = mode === 'isometric' ? Math.max(-38, Math.min(38, yaw)) : Math.sin(rad) * 26;
  const visualRotateX = mode === 'isometric' ? Math.max(8, Math.min(34, pitch)) : Math.max(-18, Math.min(20, pitch + Math.cos(rad) * 4));
  const visualRotateZ =
    mode === 'isometric'
      ? Math.max(-5, Math.min(5, -visualRotateY * 0.14))
      : Math.sin(rad) * -1.4;
  const sheenX = 50 + Math.sin(rad) * 38;
  const sheenY = 35 - (visualRotateX / 30) * 22;

  const activeSrc = resolveMediaUrl(images[frameIndex] || product.image);

  const scaleBadge =
    product.category_slug === 'handbags'
      ? 'Fits Smartphone · Wallet · Essentials'
      : product.category_slug === 'scarves'
        ? 'Full-Length Modest Drape'
        : 'Lightweight Everyday Proportion';

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#021410]/95 text-[#f3eddf] backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={`${product.name} — 360° & Isometric Inspection Studio`}
    >
      {/* Top Studio Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#21453a] bg-[#031c17]/95 px-4 py-3 sm:px-7">
        <div className="min-w-0">
          <p className="mono text-[9px] uppercase tracking-[.22em] text-[#d0ae68]">
            MANZOOR Inspection Studio · {product.sku}
          </p>
          <h2 className="serif truncate text-xl leading-tight text-[#f3eddf] sm:text-2xl">{product.name}</h2>
        </div>

        {/* Mode Switcher */}
        <div className="flex items-center gap-1.5 border border-[#2a4f43] bg-[#041f19] p-1">
          <button
            type="button"
            onClick={() => switchMode('360')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[.14em] transition ${
              mode === '360'
                ? 'bg-[#d3b46e] text-[#031c17]'
                : 'text-[#d0cbbb] hover:text-[#e3c88f]'
            }`}
          >
            <Rotate3d size={13} /> 360° View
          </button>
          <button
            type="button"
            onClick={() => switchMode('isometric')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[.14em] transition ${
              mode === 'isometric'
                ? 'bg-[#d3b46e] text-[#031c17]'
                : 'text-[#d0cbbb] hover:text-[#e3c88f]'
            }`}
          >
            <Box size={13} /> Isometric
          </button>
          <button
            type="button"
            onClick={() => switchMode('macro')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[.14em] transition ${
              mode === 'macro'
                ? 'bg-[#d3b46e] text-[#031c17]'
                : 'text-[#d0cbbb] hover:text-[#e3c88f]'
            }`}
          >
            <ZoomIn size={13} /> Macro Zoom
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close inspection studio"
          className="grid h-10 w-10 place-items-center rounded-full border border-[#d3b46e]/50 bg-[#05241d] text-[#e3c88f] transition hover:border-[#d3b46e] hover:bg-[#0d3c31]"
        >
          <X size={18} />
        </button>
      </div>

      {/* Main Interactive Stage */}
      <div
        className="relative flex flex-1 select-none items-center justify-center overflow-hidden p-5 sm:p-8"
        style={{ touchAction: 'none', cursor: mode === 'macro' ? 'grab' : 'ew-resize' }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
      >
        {/* Subtle Architectural Isometric Grid Floor (visible in Isometric & 360° modes) */}
        {mode !== 'macro' && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-8 mx-auto h-56 w-[min(92vw,680px)] opacity-45 transition-opacity duration-500"
            style={{
              transform: 'perspective(900px) rotateX(68deg)',
              backgroundImage:
                'linear-gradient(to right, rgba(211,180,110,0.28) 1px, transparent 1px), linear-gradient(to bottom, rgba(211,180,110,0.28) 1px, transparent 1px)',
              backgroundSize: '36px 36px',
              maskImage: 'radial-gradient(ellipse at center, black 35%, transparent 75%)',
              WebkitMaskImage: 'radial-gradient(ellipse at center, black 35%, transparent 75%)',
            }}
          />
        )}

        {/* Isometric Dimension Overlay Pills */}
        {mode === 'isometric' && (
          <div className="pointer-events-none absolute left-4 top-4 z-20 flex flex-col gap-2 sm:left-8 sm:top-6">
            {product.dimensions && (
              <div className="inline-flex items-center gap-2 border border-[#d3b46e]/50 bg-[#031c17]/90 px-3 py-1.5 text-[10px] tracking-[.06em] text-[#f3eddf] shadow-lg backdrop-blur-sm">
                <Ruler size={13} className="shrink-0 text-[#d0ae68]" />
                <span>{product.dimensions}</span>
              </div>
            )}
            <div className="inline-flex w-fit items-center gap-2 border border-[#2a4f43] bg-[#041f19]/90 px-3 py-1 text-[10px] uppercase tracking-[.14em] text-[#d0ae68]">
              <span>Isometric Projection · {scaleBadge}</span>
            </div>
          </div>
        )}

        {/* Angle Degree Readout (360° mode) */}
        {mode === '360' && (
          <div className="pointer-events-none absolute left-4 top-4 z-20 flex items-center gap-2 border border-[#d3b46e]/40 bg-[#031c17]/85 px-3 py-1.5 font-mono text-[10px] tracking-[.12em] text-[#e3c88f] sm:left-8 sm:top-6">
            <Rotate3d size={13} />
            <span>{normalizedAngle}°</span>
            {hasMultiAngle && <span className="text-[#9ea79d]">· Frame {frameIndex + 1}/{images.length}</span>}
          </div>
        )}

        {/* Interactive Product Stage */}
        {mode === 'macro' ? (
          <div className="relative flex h-full w-full items-center justify-center overflow-hidden">
            <img
              src={activeSrc}
              alt={product.image_alt || product.name}
              draggable={false}
              className="max-h-[72vh] max-w-[88vw] border border-[#d3b46e]/40 object-contain shadow-2xl transition-transform duration-100 ease-out"
              style={{
                transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
              }}
            />
          </div>
        ) : (
          <div
            className="relative flex items-center justify-center"
            style={{ perspective: '1250px' }}
          >
            {/* 3D Sculpted Plinth Shadow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-7 h-10 w-[76%] rounded-full bg-black/75 blur-xl transition-transform duration-150"
              style={{
                transform: `translateX(${-visualRotateY * 0.9}px) scale(${mode === 'isometric' ? 0.94 : 1})`,
              }}
            />

            {/* 3D Card Frame */}
            <div
              className="relative overflow-hidden border border-[#d3b46e]/55 bg-[#093228] shadow-[0_28px_70px_rgba(0,0,0,0.7)] transition-transform duration-100 ease-out"
              style={{
                transformStyle: 'preserve-3d',
                transform: `rotateX(${visualRotateX}deg) rotateY(${visualRotateY}deg) rotateZ(${visualRotateZ}deg) scale(${
                  mode === 'isometric' ? 0.92 : 1
                })`,
              }}
            >
              <img
                src={activeSrc}
                alt={product.image_alt || product.name}
                draggable={false}
                className="block max-h-[64vh] max-w-[82vw] object-contain sm:max-h-[68vh]"
              />

              {/* Dynamic Studio Lighting Specular Sweep */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 mix-blend-soft-light transition-opacity duration-300"
                style={{
                  background: `radial-gradient(circle at ${sheenX}% ${sheenY}%, rgba(255,244,214,0.42) 0%, rgba(211,180,110,0.12) 32%, transparent 68%)`,
                }}
              />

              {/* Isometric Measurement Corner Brackets */}
              {mode === 'isometric' && (
                <>
                  <span className="pointer-events-none absolute left-3 top-3 h-5 w-5 border-l-2 border-t-2 border-[#d3b46e]/80" />
                  <span className="pointer-events-none absolute right-3 top-3 h-5 w-5 border-r-2 border-t-2 border-[#d3b46e]/80" />
                  <span className="pointer-events-none absolute bottom-3 left-3 h-5 w-5 border-b-2 border-l-2 border-[#d3b46e]/80" />
                  <span className="pointer-events-none absolute bottom-3 right-3 h-5 w-5 border-b-2 border-r-2 border-[#d3b46e]/80" />
                </>
              )}
            </div>
          </div>
        )}

        {/* Multi-angle Left / Right Quick Buttons */}
        {hasMultiAngle && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setAutoSpin(false);
                setFrameIndex((i) => (i - 1 + images.length) % images.length);
              }}
              aria-label="Previous angle"
              className="absolute left-3 top-1/2 z-20 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-[#d3b46e]/50 bg-[#031c17]/85 text-[#e3c88f] hover:border-[#d3b46e] sm:left-6"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setAutoSpin(false);
                setFrameIndex((i) => (i + 1) % images.length);
              }}
              aria-label="Next angle"
              className="absolute right-3 top-1/2 z-20 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-[#d3b46e]/50 bg-[#031c17]/85 text-[#e3c88f] hover:border-[#d3b46e] sm:right-6"
            >
              <ChevronRight size={18} />
            </button>
          </>
        )}
      </div>

      {/* Bottom Interactive Controls Dock */}
      <div className="border-t border-[#21453a] bg-[#031c17]/95 px-4 py-3.5 sm:px-7">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-4">
          {/* Left Instruction / Preset Controls */}
          {mode === '360' && (
            <div className="flex flex-1 flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setAutoSpin((s) => !s)}
                className="inline-flex items-center gap-1.5 border border-[#d3b46e]/70 bg-[#082f26] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[.14em] text-[#e3c88f] hover:border-[#d3b46e]"
              >
                {autoSpin ? <Pause size={12} /> : <Play size={12} />}
                {autoSpin ? 'Pause Spin' : 'Auto 360°'}
              </button>
              <label className="flex flex-1 min-w-[160px] items-center gap-3 text-[10px] uppercase tracking-[.14em] text-[#c5c3b6]">
                <span className="hidden sm:inline">Drag or Scrub</span>
                <input
                  type="range"
                  min={0}
                  max={360}
                  value={normalizedAngle}
                  onChange={(e) => {
                    const deg = Number(e.target.value);
                    setAutoSpin(false);
                    setYaw(deg);
                    if (hasMultiAngle) {
                      setFrameIndex(Math.floor((deg / 360) * images.length) % images.length);
                    }
                  }}
                  aria-label="360 degree rotation slider"
                  className="w-full accent-[#d3b46e]"
                />
              </label>
            </div>
          )}

          {mode === 'isometric' && (
            <div className="flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[.14em]">
              <span className="text-[#9ea79d]">Presets:</span>
              <button
                type="button"
                onClick={() => {
                  setYaw(-28);
                  setPitch(22);
                }}
                className="border border-[#315348] bg-[#082f26] px-2.5 py-1 text-[#e3c88f] hover:border-[#d3b46e]"
              >
                Left Isometric
              </button>
              <button
                type="button"
                onClick={() => {
                  setYaw(28);
                  setPitch(22);
                }}
                className="border border-[#315348] bg-[#082f26] px-2.5 py-1 text-[#e3c88f] hover:border-[#d3b46e]"
              >
                Right Isometric
              </button>
              <button
                type="button"
                onClick={() => {
                  setYaw(0);
                  setPitch(32);
                }}
                className="border border-[#315348] bg-[#082f26] px-2.5 py-1 text-[#e3c88f] hover:border-[#d3b46e]"
              >
                Top Elevation
              </button>
            </div>
          )}

          {mode === 'macro' && (
            <div className="flex flex-1 flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(1, Number((z - 0.5).toFixed(2))))}
                aria-label="Zoom out"
                className="grid h-8 w-8 place-items-center border border-[#315348] bg-[#082f26] text-[#e3c88f] hover:border-[#d3b46e]"
              >
                <ZoomOut size={14} />
              </button>
              <input
                type="range"
                min={1}
                max={3.5}
                step={0.1}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                aria-label="Macro zoom level"
                className="w-36 accent-[#d3b46e] sm:w-48"
              />
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(3.5, Number((z + 0.5).toFixed(2))))}
                aria-label="Zoom in"
                className="grid h-8 w-8 place-items-center border border-[#315348] bg-[#082f26] text-[#e3c88f] hover:border-[#d3b46e]"
              >
                <ZoomIn size={14} />
              </button>
              <span className="font-mono text-[11px] text-[#e3c88f]">{zoom.toFixed(1)}×</span>
              <span className="hidden text-[10px] text-[#9ea79d] sm:inline">Drag to inspect stitching &amp; finish</span>
            </div>
          )}

          <div className="flex items-center gap-2">
            {hasMultiAngle && (
              <div className="flex items-center gap-1.5">
                {images.map((imgUrl, idx) => (
                  <button
                    key={`${imgUrl}-${idx}`}
                    type="button"
                    onClick={() => {
                      setAutoSpin(false);
                      setFrameIndex(idx);
                    }}
                    className={`h-9 w-8 overflow-hidden border transition ${
                      frameIndex === idx ? 'border-[#d3b46e]' : 'border-[#24483d] opacity-60 hover:opacity-100'
                    }`}
                  >
                    <img src={resolveMediaUrl(imgUrl)} alt={`Angle ${idx + 1}`} className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={resetView}
              className="inline-flex items-center gap-1.5 border border-[#315348] px-3 py-1.5 text-[10px] uppercase tracking-[.14em] text-[#c5c3b6] hover:border-[#d3b46e] hover:text-white"
            >
              <RotateCcw size={12} /> Reset
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
