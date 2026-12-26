import React, { useRef, useState } from 'react';
import { Upload, RefreshCw, Trash2, AlertCircle } from 'lucide-react';
import { SAMPLE_PORTRAITS, SamplePortrait } from '../data/languages';

const ACCEPTED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024; // 20 MB

export interface UploadedPhoto {
  src: string;
  name: string;
  width: number;
  height: number;
  sizeLabel: string;
  isSample?: boolean;
}

interface UploadZoneProps {
  photo: UploadedPhoto | null;
  onPhotoSelected: (photo: UploadedPhoto) => void;
  onRemovePhoto: () => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function UploadZone({ photo, onPhotoSelected, onRemovePhoto }: UploadZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const loadTokenRef = useRef(0);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isReading, setIsReading] = useState(false);

  const validateAndLoadFile = (file: File) => {
    setError(null);
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    const isValidExt = ['jpg', 'jpeg', 'png', 'webp'].includes(ext);
    if (!ACCEPTED_TYPES.includes(file.type) && !isValidExt) {
      setError('Unsupported format. Please choose a JPG, JPEG, PNG, or WEBP image.');
      return;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setError('This file is larger than 20 MB. Please select a smaller photograph.');
      return;
    }

    const token = ++loadTokenRef.current;
    setIsReading(true);
    const reader = new FileReader();
    reader.onerror = () => {
      if (token !== loadTokenRef.current) return;
      setIsReading(false);
      setError('Could not read the selected file. Please try another photograph.');
    };
    reader.onload = () => {
      if (token !== loadTokenRef.current) return;
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        setIsReading(false);
        setError('Could not read the selected file. Please try another photograph.');
        return;
      }
      const img = new Image();
      img.onload = () => {
        if (token !== loadTokenRef.current) return;
        setIsReading(false);
        onPhotoSelected({
          src: dataUrl,
          name: file.name,
          width: img.naturalWidth,
          height: img.naturalHeight,
          sizeLabel: formatBytes(file.size),
        });
      };
      img.onerror = () => {
        if (token !== loadTokenRef.current) return;
        setIsReading(false);
        setError('That file could not be decoded as an image. Please try another photo.');
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleSampleClick = (sample: SamplePortrait) => {
    setError(null);
    const token = ++loadTokenRef.current;
    setIsReading(true);
    const img = new Image();
    if (/^https?:\/\//i.test(sample.url)) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      if (token !== loadTokenRef.current) return;
      setIsReading(false);
      onPhotoSelected({
        src: sample.url,
        name: `${sample.title} sample`,
        width: img.naturalWidth,
        height: img.naturalHeight,
        sizeLabel: 'Sample',
        isSample: true,
      });
    };
    img.onerror = () => {
      if (token !== loadTokenRef.current) return;
      setIsReading(false);
      setError('Could not load sample image. Please upload a photo from your device.');
    };
    img.src = sample.url;
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) validateAndLoadFile(file);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) validateAndLoadFile(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-4">
      <input
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        onChange={handleInputChange}
        className="sr-only"
        aria-label="Upload photograph"
      />

      {!photo ? (
        <div
          role="button"
          tabIndex={0}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`group flex min-h-[280px] sm:min-h-[340px] cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-6 py-12 text-center transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] ${
            isDragging
              ? 'border-[#E11D48] bg-[#E11D48]/[0.08]'
              : 'border-white/[0.18] bg-[#0E0E10] hover:border-white/35 hover:bg-[#121215]'
          }`}
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/[0.12] bg-white/[0.04] text-[#FDA4AF] transition-transform duration-150 group-hover:-translate-y-0.5">
            <Upload className="h-5 w-5" aria-hidden="true" />
          </div>

          <p className="font-display mt-5 max-w-md text-xl font-medium leading-snug text-[#F5F4F1] sm:text-2xl">
            Drop your favorite photo here, and let the languages of the world tell its story.
          </p>

          <p className="mt-3 text-xs text-[#8E8B86] sm:text-sm">
            {isReading
              ? 'Reading photograph...'
              : 'Drag and drop or click to browse · JPG, JPEG, PNG, WEBP · Up to 20 MB'}
          </p>

          <span className="mt-6 inline-flex min-h-[40px] items-center rounded-lg border border-white/[0.16] bg-white/[0.05] px-5 py-2 text-xs font-semibold text-[#F5F4F1] transition-colors group-hover:border-[#E11D48]/60 group-hover:bg-[#E11D48]/15">
            Browse Photos
          </span>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-white/[0.1] bg-[#0E0E10]">
          <div className="relative flex max-h-[380px] items-center justify-center overflow-hidden bg-[#060606]">
            <img
              src={photo.src}
              alt={`Selected photograph: ${photo.name}`}
              referrerPolicy="no-referrer"
              className="max-h-[380px] w-auto max-w-full object-contain"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] px-4 py-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-[#F5F4F1]">{photo.name}</p>
              <p className="font-mono-tabular text-xs text-[#8E8B86]">
                {photo.width} × {photo.height}px · {photo.sizeLabel}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/[0.14] px-3 py-1.5 text-xs font-medium text-[#E5E3DF] transition-colors hover:bg-white/[0.06] hover:text-white"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Replace</span>
              </button>
              <button
                type="button"
                onClick={onRemovePhoto}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/[0.14] px-3 py-1.5 text-xs font-medium text-[#FDA4AF] transition-colors hover:border-[#E11D48]/50 hover:bg-[#E11D48]/10"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Remove</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-lg border border-[#E11D48]/40 bg-[#E11D48]/10 px-4 py-3 text-xs text-[#FECDD3]"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-[#FB7185]" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Curated one-click sample portraits */}
      <div className="pt-1">
        <p className="text-xs text-[#8E8B86]">Or try a sample portrait</p>
        <div className="mt-2.5 grid grid-cols-3 gap-3">
          {SAMPLE_PORTRAITS.map((sample) => {
            const active = photo?.src === sample.url;
            return (
              <button
                key={sample.id}
                type="button"
                onClick={() => handleSampleClick(sample)}
                className={`group flex items-center gap-2.5 overflow-hidden rounded-lg border p-1.5 text-left transition-colors ${
                  active
                    ? 'border-[#E11D48] bg-[#E11D48]/10'
                    : 'border-white/[0.08] bg-[#0E0E10] hover:border-white/25'
                }`}
              >
                <img
                  src={sample.url}
                  alt={sample.title}
                  referrerPolicy="no-referrer"
                  className="h-10 w-10 shrink-0 rounded-md object-cover"
                />
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-[#F5F4F1]">{sample.title}</p>
                  <p className="hidden truncate text-[11px] text-[#8E8B86] sm:block">
                    {sample.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
