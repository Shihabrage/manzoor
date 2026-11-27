import { GripVertical, ImagePlus, Star, Trash2, Upload } from 'lucide-react';
import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { resolveMediaUrl, uploadAdminMedia } from '@/lib/store-api';

async function compressImageToWebp(file: File): Promise<File> {
  if (file.type === 'image/svg+xml' || file.size < 180 * 1024) {
    return file;
  }
  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxW = 1080;
      const maxH = 1440;
      let { width, height } = img;
      const ratio = Math.min(maxW / width, maxH / height, 1);
      width = Math.max(1, Math.round(width * ratio));
      height = Math.max(1, Math.round(height * ratio));

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(file);
            return;
          }
          const baseName = file.name.replace(/\.[^.]+$/, '');
          resolve(new File([blob], `${baseName}.webp`, { type: 'image/webp' }));
        },
        'image/webp',
        0.84,
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}

type SingleImageProps = {
  mode: 'single';
  token: string;
  label: string;
  image: string;
  onChange: (nextImage: string) => void;
  onError?: (msg: string) => void;
};

type GalleryImageProps = {
  mode: 'gallery';
  token: string;
  label: string;
  image: string;
  gallery: string[];
  onChange: (nextImage: string, nextGallery: string[]) => void;
  onError?: (msg: string) => void;
};

type AdminImageManagerProps = SingleImageProps | GalleryImageProps;

export function AdminImageManager(props: AdminImageManagerProps) {
  const { token, label, image, onError } = props;
  const [draggingFile, setDraggingFile] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const replaceInputRef = useRef<HTMLInputElement | null>(null);

  const photos =
    props.mode === 'gallery'
      ? Array.from(new Set([image, ...props.gallery].filter(Boolean)))
      : image
        ? [image]
        : [];

  function emitPhotos(nextList: string[]) {
    const cleaned = nextList.filter(Boolean);
    const primary = cleaned[0] ?? '';
    if (props.mode === 'gallery') {
      props.onChange(primary, cleaned);
    } else {
      props.onChange(primary);
    }
  }

  async function uploadFiles(files: FileList | File[], replacePrimary = false) {
    const fileArr = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (!fileArr.length) {
      onError?.('Please drop or select valid image files (JPG, PNG, WebP, AVIF, SVG).');
      return;
    }

    setUploading(true);
    try {
      const uploadedUrls: string[] = [];
      for (const rawFile of fileArr) {
        const optimized = await compressImageToWebp(rawFile);
        const res = await uploadAdminMedia(token, optimized);
        uploadedUrls.push(res.url);
      }

      if (props.mode === 'single' || replacePrimary) {
        const rest = photos.slice(1);
        emitPhotos([uploadedUrls[0], ...uploadedUrls.slice(1), ...rest]);
      } else {
        emitPhotos([...photos, ...uploadedUrls]);
      }
    } catch (err) {
      onError?.(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploading(false);
    }
  }

  function handleDropZoneDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    if (dragIndex === null) setDraggingFile(true);
  }

  function handleDropZoneDragLeave(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDraggingFile(false);
  }

  function handleDropZoneDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDraggingFile(false);
    if (dragIndex !== null) return;
    if (event.dataTransfer.files?.length) {
      void uploadFiles(event.dataTransfer.files, props.mode === 'single');
    }
  }

  function handleFileSelect(event: ChangeEvent<HTMLInputElement>, replacePrimary = false) {
    if (event.target.files?.length) {
      void uploadFiles(event.target.files, replacePrimary);
    }
    event.target.value = '';
  }

  function handleReorderDrop(targetIndex: number) {
    if (dragIndex === null || dragIndex === targetIndex) {
      setDragIndex(null);
      return;
    }
    const next = [...photos];
    const [moved] = next.splice(dragIndex, 1);
    next.splice(targetIndex, 0, moved);
    setDragIndex(null);
    emitPhotos(next);
  }

  function setAsMain(index: number) {
    if (index === 0) return;
    const next = [...photos];
    const [selected] = next.splice(index, 1);
    emitPhotos([selected, ...next]);
  }

  function removePhoto(index: number) {
    const next = photos.filter((_, idx) => idx !== index);
    emitPhotos(next);
  }

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-[#e8e3d8]">{label}</span>
        <button
          type="button"
          onClick={() => setShowUrlInput((prev) => !prev)}
          className="text-[10px] uppercase tracking-[.12em] text-[#9ea79d] underline hover:text-[#d0ae68]"
        >
          {showUrlInput ? 'Hide URL' : 'Edit URL manually'}
        </button>
      </div>

      {/* Main Photo Preview + Drag & Drop Zone */}
      <div
        onDragOver={handleDropZoneDragOver}
        onDragLeave={handleDropZoneDragLeave}
        onDrop={handleDropZoneDrop}
        className={`relative border-2 border-dashed p-3 transition ${
          draggingFile
            ? 'border-[#d3b46e] bg-[#0f4437]'
            : 'border-[#315348] bg-[#031c17] hover:border-[#6a8a7d]'
        }`}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          {/* Current Product's Own Photo Preview */}
          <div className="relative h-32 w-24 shrink-0 overflow-hidden border border-[#315348] bg-[#0a3329]">
            {image ? (
              <img
                src={resolveMediaUrl(image)}
                alt="Current product preview"
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-[10px] text-[#7c8f85]">
                No photo
              </div>
            )}
            <span className="absolute bottom-0 inset-x-0 bg-[#031c17]/85 py-0.5 text-center text-[8px] uppercase tracking-[.14em] text-[#d0ae68]">
              Main Photo
            </span>
          </div>

          {/* Drag & Drop Controls */}
          <div className="flex-1 space-y-2">
            <p className="text-xs font-medium text-[#f3eddf]">
              {uploading
                ? 'Optimizing & uploading photo…'
                : draggingFile
                  ? 'Drop your photo here to upload'
                  : 'Drag & drop photo here to replace or add'}
            </p>
            <p className="text-[10px] leading-relaxed text-[#9ea79d]">
              JPG, PNG, WebP, or SVG · Auto-compressed to fast WebP.
              {props.mode === 'gallery' && ' Drag gallery thumbnails below to reorder.'}
            </p>
            <div className="flex flex-wrap gap-2 pt-0.5">
              <button
                type="button"
                disabled={uploading}
                onClick={() => replaceInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 border border-[#d3b46e] bg-[#d3b46e]/15 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[.13em] text-[#f1e7d2] transition hover:bg-[#d3b46e] hover:text-[#031c17] disabled:opacity-50"
              >
                <Upload size={12} /> Replace Photo
              </button>
              {props.mode === 'gallery' && (
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 border border-[#315348] bg-[#072a22] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[.13em] text-[#d0cbbb] transition hover:border-[#d3b46e] hover:text-[#e3c88f] disabled:opacity-50"
                >
                  <ImagePlus size={12} /> Add More Photos
                </button>
              )}
            </div>
          </div>
        </div>

        <input
          ref={replaceInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => handleFileSelect(e, true)}
        />
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple={props.mode === 'gallery'}
          className="hidden"
          onChange={(e) => handleFileSelect(e, false)}
        />
      </div>

      {/* ONLY This Product's Own Photos (Draggable Gallery) */}
      {props.mode === 'gallery' && photos.length > 0 && (
        <div>
          <p className="mb-1.5 text-[10px] uppercase tracking-[.13em] text-[#9ea79d]">
            This product’s photos ({photos.length}) — drag to reorder
          </p>
          <div className="flex flex-wrap gap-2.5">
            {photos.map((url, idx) => (
              <div
                key={`${url}-${idx}`}
                draggable
                onDragStart={() => setDragIndex(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleReorderDrop(idx)}
                onDragEnd={() => setDragIndex(null)}
                className={`group relative h-24 w-20 cursor-grab overflow-hidden border transition active:cursor-grabbing ${
                  idx === 0 ? 'border-[#d3b46e]' : 'border-[#315348] hover:border-[#8fa79c]'
                } ${dragIndex === idx ? 'opacity-40' : ''}`}
              >
                <img src={resolveMediaUrl(url)} alt="" className="h-full w-full object-cover" />
                <span className="absolute left-1 top-1 rounded bg-[#031c17]/80 p-0.5 text-[#c5c3b6]">
                  <GripVertical size={11} />
                </span>
                {idx === 0 ? (
                  <span className="absolute bottom-0 inset-x-0 bg-[#d3b46e] py-0.5 text-center text-[8px] font-bold uppercase text-[#031c17]">
                    Main
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setAsMain(idx)}
                    title="Set as main photo"
                    className="absolute bottom-1 left-1 rounded bg-[#031c17]/85 p-1 text-[#d0ae68] hover:bg-[#d3b46e] hover:text-[#031c17]"
                  >
                    <Star size={11} />
                  </button>
                )}
                {photos.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removePhoto(idx)}
                    title="Remove photo"
                    className="absolute right-1 top-1 rounded bg-[#3b1c1c]/90 p-1 text-[#f5d0cb] hover:bg-[#a84a42]"
                  >
                    <Trash2 size={11} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Optional Manual URL Input */}
      {showUrlInput && (
        <input
          type="text"
          value={image}
          onChange={(e) => {
            const val = e.target.value;
            if (props.mode === 'gallery') {
              const rest = photos.slice(1);
              props.onChange(val, val ? [val, ...rest] : rest);
            } else {
              props.onChange(val);
            }
          }}
          placeholder="/images/... or /media/... or https://..."
          className="w-full border border-[#315348] bg-[#031c17] px-2.5 py-2 text-xs text-[#f3eddf] outline-none focus:border-[#d3b46e]"
        />
      )}
    </div>
  );
}
