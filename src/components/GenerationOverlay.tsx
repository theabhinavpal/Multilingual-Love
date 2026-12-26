import { useMemo } from 'react';
import { LOVE_LANGUAGES } from '../data/languages';

interface GenerationOverlayProps {
  progress: number;
  statusMessage: string;
  previewSrc?: string | null;
}

export function GenerationOverlay({
  progress,
  statusMessage,
  previewSrc,
}: GenerationOverlayProps) {
  const floatingPhrases = useMemo(() => {
    const sample = [
      LOVE_LANGUAGES.find((l) => l.id === 'ja'),
      LOVE_LANGUAGES.find((l) => l.id === 'hi'),
      LOVE_LANGUAGES.find((l) => l.id === 'fr'),
      LOVE_LANGUAGES.find((l) => l.id === 'ar'),
      LOVE_LANGUAGES.find((l) => l.id === 'ko'),
      LOVE_LANGUAGES.find((l) => l.id === 'es'),
      LOVE_LANGUAGES.find((l) => l.id === 'zh-cn'),
      LOVE_LANGUAGES.find((l) => l.id === 'bn'),
      LOVE_LANGUAGES.find((l) => l.id === 'ru'),
      LOVE_LANGUAGES.find((l) => l.id === 'el'),
      LOVE_LANGUAGES.find((l) => l.id === 'th'),
      LOVE_LANGUAGES.find((l) => l.id === 'sw'),
    ].filter(Boolean);

    return sample.map((lang, i) => ({
      id: lang!.id,
      phrase: lang!.phrase,
      dir: lang!.dir,
      top: `${12 + ((i * 19) % 76)}%`,
      left: `${6 + ((i * 29) % 82)}%`,
      delay: `${(i * 0.22).toFixed(2)}s`,
      tx: `${(i % 2 === 0 ? -1 : 1) * (10 + (i % 4) * 6)}px`,
      ty: `${12 + (i % 3) * 8}px`,
    }));
  }, []);

  return (
    <div className="relative flex min-h-[460px] w-full flex-col items-center justify-center overflow-hidden rounded-xl border border-white/[0.1] bg-[#0B0B0C] px-6 py-16">
      {/* Soft blurred silhouette preview of user's image behind assembling phrases */}
      {previewSrc && (
        <img
          src={previewSrc}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full scale-105 object-cover opacity-15 blur-xl"
        />
      )}

      {/* Floating multilingual phrases assembling */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {floatingPhrases.map((item) => (
          <span
            key={item.id}
            dir={item.dir}
            className="font-multilingual animate-float-phrase absolute text-sm sm:text-base font-medium text-[#FDA4AF]/60 select-none"
            style={
              {
                top: item.top,
                left: item.left,
                animationDelay: item.delay,
                '--tx': item.tx,
                '--ty': item.ty,
              } as React.CSSProperties
            }
          >
            {item.phrase}
          </span>
        ))}
      </div>

      {/* Foreground progress indicator */}
      <div className="relative z-10 flex w-full max-w-sm flex-col items-center text-center">
        <p className="font-mono-tabular text-xs tracking-wide text-[#FDA4AF]">
          {Math.round(progress)}%
        </p>
        <h3 className="font-display mt-2 text-2xl font-medium text-[#F5F4F1]">
          {statusMessage}
        </h3>
        <div className="mt-6 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.1]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#E11D48] via-[#FB7185] to-[#FDA4AF] transition-transform duration-300 ease-out origin-left"
            style={{ transform: `scaleX(${Math.max(0.04, progress / 100)})` }}
          />
        </div>
        <p className="mt-4 text-xs text-[#A19E99]">
          Processed privately in your browser — your photo never leaves your device.
        </p>
      </div>
    </div>
  );
}
