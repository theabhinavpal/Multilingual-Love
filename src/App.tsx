import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Download,
  Copy,
  Share2,
  RotateCcw,
  FileCode2,
  Eye,
  Check,
  ChevronDown,
  AlertCircle,
} from 'lucide-react';
import { LOVE_LANGUAGES, SUPPORTED_LANGUAGE_COUNT } from './data/languages';
import {
  DEFAULT_SETTINGS,
  FrameOverride,
  PortraitModel,
  PortraitSettings,
  exportPortraitToSVG,
  generatePortraitModel,
  loadImageFromSrc,
  portraitToBlob,
} from './utils/portraitEngine';
import {
  SavedPortraitSnapshot,
  loadSavedSnapshots,
  makeSettingsKey,
  persistSavedSnapshots,
} from './data/presets';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { UploadZone, UploadedPhoto } from './components/UploadZone';
import { CustomizationPanel } from './components/CustomizationPanel';
import { GenerationOverlay } from './components/GenerationOverlay';
import {
  InteractivePortraitCanvas,
  CompareViewMode,
  AnimationSpeed,
} from './components/InteractivePortraitCanvas';
import { LanguageExplorer } from './components/LanguageExplorer';

const MARQUEE_SAMPLE = [
  'I Love You',
  'मैं तुमसे प्यार करता हूँ',
  'Te amo',
  "Je t'aime",
  '愛してる',
  '사랑해',
  '我爱你',
  'أحبك',
  'Ti amo',
  'Eu te amo',
  'Я тебя люблю',
  'আমি তোমাকে ভালোবাসি',
  'Seni seviyorum',
  "Σ' αγαπώ",
  'Nakupenda',
  'ฉันรักคุณ',
  'Ich liebe dich',
  'میں تم سے محبت کرتا ہوں',
];

const FAQ_ITEMS = [
  {
    q: 'Are my personal photographs uploaded to any server?',
    a: 'No. Every step — image analysis, brightness mapping, phrase packing, rendering, and PNG/SVG export — runs completely locally inside your browser. Your photographs never leave your device.',
  },
  {
    q: 'How many languages are included?',
    a: `The studio currently includes ${SUPPORTED_LANGUAGE_COUNT} translations of "I Love You" across Latin, Devanagari, Arabic, Cyrillic, Han, Japanese, Hangul, Bengali, Gurmukhi, Tamil, Telugu, Thai, Hebrew, Ethiopic, and other writing systems. Where phrases depend on gender or formality, a commonly used form is shown and noted.`,
  },
  {
    q: 'Which photos produce the clearest text portraits?',
    a: 'Close-up portraits, couple silhouettes, and pet photos with clear contrast between subject and background work best. You can also adjust Contrast and Brightness Lift directly inside the customization panel before regenerating.',
  },
  {
    q: 'How does the hover feature work on phones and tablets?',
    a: 'On desktop, hover smoothly over any phrase in the artwork to inspect its language, script, translation, and pronunciation. On touch devices, simply tap any phrase to open the same card, and tap the close button or empty area to dismiss it.',
  },
  {
    q: 'Do downloaded PNG or SVG files include tooltips?',
    a: 'Never. Exported PNG, High-Res PNG (2×), Print PNG (4×), and SVG files contain only your pure multilingual artwork — with any live gallery mat frame and dedication caption baked cleanly into PNG exports.',
  },
];


async function blobToSmallDataUrl(blob: Blob, maxDim: number, quality: number): Promise<string> {
  const url = URL.createObjectURL(blob);
  try {
    const img = await loadImageFromSrc(url);
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height));
    const w = Math.max(1, Math.round((img.naturalWidth || img.width) * scale));
    const h = Math.max(1, Math.round((img.naturalHeight || img.height) * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');
    ctx.drawImage(img, 0, 0, w, h);
    return canvas.toDataURL('image/jpeg', quality);
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function imageSrcToPersistableSrc(src: string): Promise<string> {
  if (!src.startsWith('blob:') && src.length < 350_000) return src;
  const img = await loadImageFromSrc(src);
  const scale = Math.min(1, 900 / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height));
  const w = Math.max(1, Math.round((img.naturalWidth || img.width) * scale));
  const h = Math.max(1, Math.round((img.naturalHeight || img.height) * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return src;
  ctx.drawImage(img, 0, 0, w, h);
  return canvas.toDataURL('image/jpeg', 0.82);
}

const MAX_HISTORY = 40;
const MAX_PRINT_DIM = 4096;
const MAX_PRINT_PIXELS = 16_000_000;

interface SettingsHistory {
  past: PortraitSettings[];
  present: PortraitSettings;
  future: PortraitSettings[];
}

export default function App() {
  const studioRef = useRef<HTMLElement>(null);
  const generationIdRef = useRef(0);
  const [photo, setPhoto] = useState<UploadedPhoto | null>(null);
  const [history, setHistory] = useState<SettingsHistory>({
    past: [],
    present: DEFAULT_SETTINGS,
    future: [],
  });
  const settings = history.present;
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);
  const [portraitModel, setPortraitModel] = useState<PortraitModel | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState('Analyzing your photograph...');
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [revealKey, setRevealKey] = useState(0);
  const [replayToken, setReplayToken] = useState(0);
  const [animationSpeed, setAnimationSpeed] = useState<AnimationSpeed>(() => {
    try {
      const saved = window.localStorage.getItem('multilingual_love_anim_speed_v1');
      if (saved === '0.5x' || saved === '1x' || saved === '1.5x' || saved === '2x') return saved;
    } catch {
      // Ignore storage access errors
    }
    return '1x';
  });
  const [fullscreenToken, setFullscreenToken] = useState(0);
  const [compareMode, setCompareMode] = useState<CompareViewMode>('off');
  const [compareOpacity, setCompareOpacity] = useState(0.28);
  const [spotlightLangId, setSpotlightLangId] = useState<string | null>(null);
  const [savedSnapshots, setSavedSnapshots] = useState<SavedPortraitSnapshot[]>(() =>
    loadSavedSnapshots()
  );
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [exporting, setExporting] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const toastTimerRef = useRef<number | null>(null);

  const isDirty = Boolean(
    portraitModel && generatedKey && makeSettingsKey(settings) !== generatedKey
  );

  const activeFrameOverride: FrameOverride = {
    frameStyle: settings.frameStyle,
    frameColor: settings.frameColor,
    dedicationTitle: settings.dedicationTitle,
    dedicationSubtitle: settings.dedicationSubtitle,
  };

  const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const handleAnimationSpeedChange = useCallback((nextSpeed: AnimationSpeed) => {
    setAnimationSpeed(nextSpeed);
    try {
      window.localStorage.setItem('multilingual_love_anim_speed_v1', nextSpeed);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const handleSettingsChange = useCallback((next: PortraitSettings) => {
    setHistory((prev) => {
      if (JSON.stringify(prev.present) === JSON.stringify(next)) return prev;
      return {
        past: [...prev.past.slice(-(MAX_HISTORY - 1)), prev.present],
        present: next,
        future: [],
      };
    });
  }, []);

  const handleUndo = useCallback(() => {
    setHistory((prev) => {
      if (prev.past.length === 0) return prev;
      const previous = prev.past[prev.past.length - 1];
      return {
        past: prev.past.slice(0, -1),
        present: previous,
        future: [prev.present, ...prev.future.slice(0, MAX_HISTORY - 1)],
      };
    });
  }, []);

  const handleRedo = useCallback(() => {
    setHistory((prev) => {
      if (prev.future.length === 0) return prev;
      const next = prev.future[0];
      return {
        past: [...prev.past.slice(-(MAX_HISTORY - 1)), prev.present],
        present: next,
        future: prev.future.slice(1),
      };
    });
  }, []);

  const handleResetDefaults = useCallback(() => {
    handleSettingsChange({ ...DEFAULT_SETTINGS });
    showToast('Reset studio settings to defaults.');
  }, [handleSettingsChange, showToast]);

  // Global keyboard shortcuts (ignored while typing inside form controls)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      const isTyping =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        Boolean(target?.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !isTyping) {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }

      if (isTyping || e.metaKey || e.ctrlKey || e.altKey || !portraitModel) return;
      const k = e.key.toLowerCase();
      if (k === 'r') {
        e.preventDefault();
        setReplayToken((t) => t + 1);
      } else if (k === 'f') {
        e.preventDefault();
        setFullscreenToken((t) => t + 1);
      } else if (k === 'c') {
        e.preventDefault();
        setCompareMode((m) => (m === 'off' ? 'split' : 'off'));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [portraitModel, handleUndo, handleRedo]);

  const scrollToStudio = () => {
    studioRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handlePhotoSelected = (nextPhoto: UploadedPhoto) => {
    generationIdRef.current++;
    setIsGenerating(false);
    setPhoto(nextPhoto);
    setGenerationError(null);
    setPortraitModel(null);
    setGeneratedKey(null);
    setSpotlightLangId(null);
    setCompareMode('off');
  };

  const handleStartOver = () => {
    generationIdRef.current++;
    setIsGenerating(false);
    setPhoto(null);
    setPortraitModel(null);
    setGeneratedKey(null);
    setSpotlightLangId(null);
    setGenerationError(null);
    setCompareMode('off');
    setProgress(0);
    scrollToStudio();
  };

  const runGenerate = async (targetPhoto: UploadedPhoto, targetSettings: PortraitSettings): Promise<boolean> => {
    const runId = ++generationIdRef.current;
    setGenerationError(null);
    setIsGenerating(true);
    setProgress(5);
    setStatusMessage('Analyzing your photograph...');
    setSpotlightLangId(null);

    try {
      // Ensure fonts are settled before measuring glyph widths on Canvas
      if (document.fonts && document.fonts.ready) {
        await Promise.race([
          document.fonts.ready,
          new Promise((r) => setTimeout(r, 1200)),
        ]);
      }
      if (runId !== generationIdRef.current) return false;

      const img = await loadImageFromSrc(targetPhoto.src);
      if (runId !== generationIdRef.current) return false;

      const model = await generatePortraitModel(img, targetSettings, (pct, msg) => {
        if (runId !== generationIdRef.current) return;
        setProgress(pct);
        setStatusMessage(msg);
      });
      if (runId !== generationIdRef.current) return false;

      setPortraitModel(model);
      setGeneratedKey(makeSettingsKey(targetSettings));
      setRevealKey((k) => k + 1);
      setCompareMode('off');
      return true;
    } catch (err) {
      if (runId !== generationIdRef.current) return false;
      const message =
        err instanceof Error ? err.message : 'Something went wrong while generating your portrait.';
      setGenerationError(message);
      return false;
    } finally {
      if (runId === generationIdRef.current) {
        setIsGenerating(false);
      }
    }
  };

  const handleGenerate = async () => {
    if (!photo) return;
    await runGenerate(photo, settings);
  };

  const handleSaveSnapshot = async (name: string) => {
    if (!portraitModel || !photo) return;
    try {
      const thumbBlob = await portraitToBlob(portraitModel, 0.35, activeFrameOverride);
      const thumbnail = await blobToSmallDataUrl(thumbBlob, 220, 0.78);
      const persistSrc = await imageSrcToPersistableSrc(photo.src);
      const snapshot: SavedPortraitSnapshot = {
        id: `ed-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: name.trim() || `Edition ${savedSnapshots.length + 1}`,
        createdAt: Date.now(),
        photoSrc: persistSrc,
        photoName: photo.name,
        photoWidth: photo.width,
        photoHeight: photo.height,
        thumbnail,
        settings: { ...settings, customLanguageIds: [...settings.customLanguageIds] },
        languageCount: portraitModel.languagesUsed.length,
        cellCount: portraitModel.cells.length,
      };
      const next = [snapshot, ...savedSnapshots].slice(0, 12);
      const ok = persistSavedSnapshots(next);
      if (!ok) {
        showToast('Browser storage is full. Remove an older edition and try again.', 'error');
        return;
      }
      setSavedSnapshots(next);
      showToast(`Saved "${snapshot.name}" to this browser.`);
    } catch {
      showToast('Could not save snapshot. Browser storage may be full.', 'error');
    }
  };

  const handleLoadSnapshot = async (snap: SavedPortraitSnapshot) => {
    const restoredPhoto: UploadedPhoto = {
      src: snap.photoSrc,
      name: snap.photoName,
      sizeLabel: `${snap.photoWidth} × ${snap.photoHeight}`,
      width: snap.photoWidth,
      height: snap.photoHeight,
    };
    const restoredSettings: PortraitSettings = {
      ...DEFAULT_SETTINGS,
      ...snap.settings,
      customLanguageIds: [...(snap.settings.customLanguageIds ?? DEFAULT_SETTINGS.customLanguageIds)],
    };
    setPhoto(restoredPhoto);
    handleSettingsChange(restoredSettings);
    const ok = await runGenerate(restoredPhoto, restoredSettings);
    if (ok) {
      showToast(`Loaded "${snap.name}".`);
    }
  };

  const handleDeleteSnapshot = (id: string) => {
    const next = savedSnapshots.filter((s) => s.id !== id);
    setSavedSnapshots(next);
    persistSavedSnapshots(next);
    showToast('Removed saved edition.');
  };

  const triggerDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleDownloadPNG = async (scale: number, label: string) => {
    if (!portraitModel) return;
    setExporting(label);
    try {
      const dimScale = MAX_PRINT_DIM / Math.max(portraitModel.width, portraitModel.height);
      const areaScale = Math.sqrt(MAX_PRINT_PIXELS / Math.max(1, portraitModel.width * portraitModel.height));
      const safeScale = Math.min(scale, dimScale, areaScale);
      const blob = await portraitToBlob(portraitModel, safeScale, activeFrameOverride);
      const suffix = scale > 1 ? `-${scale}x` : '';
      triggerDownload(blob, `multilingual-love-portrait${suffix}.png`);
      showToast(`Downloaded ${label}.`);
    } catch {
      showToast('Could not export PNG. Please try again.', 'error');
    } finally {
      setExporting(null);
    }
  };

  const handleDownloadSVG = () => {
    if (!portraitModel) return;
    setExporting('SVG');
    try {
      const svgContent = exportPortraitToSVG(portraitModel);
      const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
      triggerDownload(blob, 'multilingual-love-portrait.svg');
      showToast('Downloaded SVG vector artwork.');
    } catch {
      showToast('Could not export SVG. Please try again.', 'error');
    } finally {
      setExporting(null);
    }
  };

  const handleCopyToClipboard = async () => {
    if (!portraitModel) return;
    if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
      showToast('Clipboard image copy is not supported in this browser. Use Download PNG instead.', 'error');
      return;
    }
    setExporting('copy');
    try {
      const blob = await portraitToBlob(portraitModel, 1.5, activeFrameOverride);
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      showToast('Copied portrait image to your clipboard.');
    } catch {
      showToast('Could not copy to clipboard. Please use Download PNG.', 'error');
    } finally {
      setExporting(null);
    }
  };

  const handleShare = async () => {
    if (!portraitModel) return;
    if (!navigator.share) {
      await handleCopyToClipboard();
      return;
    }
    setExporting('share');
    try {
      const blob = await portraitToBlob(portraitModel, 1.5, activeFrameOverride);
      const file = new File([blob], 'multilingual-love-portrait.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: 'Multilingual Love Portrait',
          text: `Made with "I Love You" in ${portraitModel.languagesUsed.length} languages.`,
          files: [file],
        });
      } else {
        await navigator.share({
          title: 'Multilingual Love',
          text: `A portrait written in ${portraitModel.languagesUsed.length} languages of love.`,
          url: window.location.href,
        });
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      showToast('Could not open the share menu. Try Download PNG instead.', 'error');
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#080808] text-[#F5F4F1]">
      <Navbar onCreateClick={scrollToStudio} />

      <main>
        <HeroSection onCreateClick={scrollToStudio} />

        {/* Subtle multilingual marquee divider */}
        <div
          aria-hidden="true"
          className="overflow-hidden border-b border-white/[0.08] bg-[#0B0B0C] py-3.5"
        >
          <div className="animate-marquee flex w-max items-center gap-8 whitespace-nowrap text-xs font-medium text-[#8E8B86]">
            {[...MARQUEE_SAMPLE, ...MARQUEE_SAMPLE].map((phrase, idx) => (
              <span key={idx} className="font-multilingual flex items-center gap-8">
                <span>{phrase}</span>
                <span className="text-[#E11D48]/60">·</span>
              </span>
            ))}
          </div>
        </div>

        {/* Main Creation Studio — edge-to-edge matting stage left, tabbed inspector right */}
        <section
          id="studio"
          ref={studioRef}
          className="scroll-mt-16 border-b border-[#F6F3EE]/[0.08] bg-[#09090B] lg:h-[calc(100dvh-4rem)] lg:overflow-hidden"
        >
          <div className="flex h-full w-full flex-col lg:flex-row">
            {/* Left Stage: dead-center unobstructed portrait matting canvas + single export bar */}
            <div className="flex flex-col lg:h-full lg:min-h-0 lg:min-w-0 lg:flex-1">
              {isGenerating ? (
                <div className="flex min-h-[420px] flex-1 items-center justify-center p-4 sm:p-6">
                  <GenerationOverlay
                    progress={progress}
                    statusMessage={statusMessage}
                    previewSrc={photo?.src}
                  />
                </div>
              ) : portraitModel ? (
                <div className="flex min-h-0 flex-1 flex-col">
                  <div className="flex h-[min(80vh,740px)] min-h-[420px] flex-col sm:h-[min(82vh,840px)] lg:h-auto lg:min-h-0 lg:flex-1">
                    <InteractivePortraitCanvas
                      key={revealKey}
                      model={portraitModel}
                      revealAnimation
                      externalReplayToken={replayToken}
                      externalFullscreenToken={fullscreenToken}
                      compareMode={compareMode}
                      originalOpacity={compareOpacity}
                      spotlightLangId={spotlightLangId}
                      onSpotlightChange={setSpotlightLangId}
                      animationSpeed={animationSpeed}
                      onAnimationSpeedChange={handleAnimationSpeedChange}
                      frameStyle={settings.frameStyle}
                      frameColor={settings.frameColor}
                      dedicationTitle={settings.dedicationTitle}
                      dedicationSubtitle={settings.dedicationSubtitle}
                      showStageHeader
                      fitParentHeight
                      compactHint
                      enableZoom
                    />
                  </div>

                  {/* Single sleek bottom export strip flush with stage hairline */}
                  <div className="shrink-0 space-y-2 border-t border-[#F6F3EE]/[0.08] bg-[#0B0B0D] px-3 py-2 sm:px-4">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={exporting !== null}
                        onClick={() => handleDownloadPNG(1, 'PNG')}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md bg-[#E11D48] px-3 py-1 text-xs font-semibold text-white transition-colors hover:bg-[#BE123C] disabled:opacity-50 lg:min-h-[32px]"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{exporting === 'PNG' ? 'Exporting...' : 'Download PNG'}</span>
                      </button>

                      <button
                        type="button"
                        disabled={exporting !== null}
                        onClick={() => handleDownloadPNG(2, '2× HD PNG')}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-[#F6F3EE]/[0.14] bg-white/[0.04] px-2.5 py-1 text-xs font-medium text-[#F6F3EE] transition-colors hover:bg-white/[0.08] disabled:opacity-50 lg:min-h-[32px]"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{exporting === '2× HD PNG' ? 'Rendering...' : '2× HD'}</span>
                      </button>

                      <button
                        type="button"
                        disabled={exporting !== null}
                        onClick={() => handleDownloadPNG(4, '4× Print PNG')}
                        title="High-resolution print export (up to 4096px)"
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-[#F6F3EE]/[0.14] bg-white/[0.04] px-2.5 py-1 text-xs font-medium text-[#F6F3EE] transition-colors hover:bg-white/[0.08] disabled:opacity-50 lg:min-h-[32px]"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{exporting === '4× Print PNG' ? 'Rendering...' : '4× Print'}</span>
                      </button>

                      <button
                        type="button"
                        disabled={exporting !== null}
                        onClick={handleDownloadSVG}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-[#F6F3EE]/[0.12] px-2.5 py-1 text-xs font-medium text-[#D6D1C8] transition-colors hover:text-white disabled:opacity-50 lg:min-h-[32px]"
                      >
                        <FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>SVG</span>
                      </button>

                      <button
                        type="button"
                        disabled={exporting !== null}
                        onClick={handleCopyToClipboard}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-[#F6F3EE]/[0.12] px-2.5 py-1 text-xs font-medium text-[#D6D1C8] transition-colors hover:text-white disabled:opacity-50 lg:min-h-[32px]"
                      >
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Copy</span>
                      </button>

                      <button
                        type="button"
                        disabled={exporting !== null}
                        onClick={handleShare}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-[#F6F3EE]/[0.12] px-2.5 py-1 text-xs font-medium text-[#D6D1C8] transition-colors hover:text-white disabled:opacity-50 lg:min-h-[32px]"
                      >
                        <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Share</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setCompareMode((m) => (m === 'off' ? 'split' : 'off'))}
                        aria-pressed={compareMode !== 'off'}
                        title="Toggle Before/After compare (C)"
                        className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors lg:min-h-[32px] ${
                          compareMode !== 'off'
                            ? 'border-[#E11D48]/50 bg-[#E11D48]/15 text-[#FECDD3]'
                            : 'border-[#F6F3EE]/[0.12] text-[#D6D1C8] hover:text-white'
                        }`}
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Compare</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleStartOver}
                        className="ml-auto inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-[#F6F3EE]/[0.1] px-2.5 py-1 text-xs font-medium text-[#9E9890] transition-colors hover:text-white lg:min-h-[32px]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Start Over</span>
                      </button>
                    </div>

                    {compareMode !== 'off' && (
                      <div className="flex flex-wrap items-center gap-3 border-t border-[#F6F3EE]/[0.08] pt-2 text-xs text-[#9E9890]">
                        <div className="inline-flex items-center rounded-md bg-white/[0.04] p-0.5">
                          <button
                            type="button"
                            onClick={() => setCompareMode('split')}
                            className={`rounded px-2.5 py-1 text-[11px] font-medium transition-colors ${
                              compareMode === 'split'
                                ? 'bg-[#F6F3EE] text-[#070708]'
                                : 'text-[#9E9890] hover:text-white'
                            }`}
                          >
                            Split Slider
                          </button>
                          <button
                            type="button"
                            onClick={() => setCompareMode('overlay')}
                            className={`rounded px-2.5 py-1 text-[11px] font-medium transition-colors ${
                              compareMode === 'overlay'
                                ? 'bg-[#F6F3EE] text-[#070708]'
                                : 'text-[#9E9890] hover:text-white'
                            }`}
                          >
                            Overlay Fade
                          </button>
                        </div>

                        {compareMode === 'split' ? (
                          <span className="text-[11px] text-[#8E8880]">
                            Drag the divider across the artwork to compare with the original photograph
                          </span>
                        ) : (
                          <div className="flex min-w-[180px] flex-1 items-center gap-2.5">
                            <label htmlFor="compare-opacity" className="text-[11px]">
                              Opacity
                            </label>
                            <input
                              id="compare-opacity"
                              type="range"
                              min="0.05"
                              max="0.7"
                              step="0.05"
                              value={compareOpacity}
                              onChange={(e) => setCompareOpacity(parseFloat(e.target.value))}
                              className="studio-slider max-w-48 flex-1"
                            />
                            <span className="font-mono-tabular w-9 text-right text-[#E8E4DC]">
                              {Math.round(compareOpacity * 100)}%
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex min-h-[420px] flex-1 items-center justify-center overflow-y-auto px-4 py-8 sm:px-8 lg:min-h-0">
                  <div className="mx-auto w-full max-w-2xl">
                    <div className="mb-5 text-center">
                      <h2 className="font-display text-2xl font-medium tracking-tight text-[#F6F3EE] sm:text-3xl">
                        Create your <span className="italic font-normal text-[#FDA4AF]">portrait</span>
                      </h2>
                      <p className="mt-1.5 text-xs text-[#9E9890] sm:text-sm">
                        Choose a photograph or sample portrait, tailor the inspector on the right, and generate in seconds.
                      </p>
                    </div>
                    <UploadZone
                      photo={photo}
                      onPhotoSelected={handlePhotoSelected}
                      onRemovePhoto={handleStartOver}
                    />
                  </div>
                </div>
              )}

              {generationError && (
                <div
                  role="alert"
                  className="mx-3 mb-3 flex shrink-0 items-center gap-2.5 rounded-lg border border-[#E11D48]/40 bg-[#E11D48]/10 px-4 py-3 text-sm text-[#FECDD3]"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 text-[#FB7185]" aria-hidden="true" />
                  <span>{generationError}</span>
                </div>
              )}
            </div>

            {/* Right Tabbed Studio Inspector */}
            <div className="border-t border-[#F6F3EE]/[0.08] bg-[#0B0B0D] lg:h-full lg:min-h-0 lg:w-[328px] lg:shrink-0 lg:border-l lg:border-t-0 xl:w-[360px]">
              <CustomizationPanel
                settings={settings}
                onChange={handleSettingsChange}
                onGenerate={handleGenerate}
                disabled={!photo}
                isGenerating={isGenerating}
                hasGenerated={Boolean(portraitModel)}
                isDirty={isDirty}
                canUndo={history.past.length > 0}
                canRedo={history.future.length > 0}
                onUndo={handleUndo}
                onRedo={handleRedo}
                onResetDefaults={handleResetDefaults}
                portraitModel={portraitModel}
                spotlightLangId={spotlightLangId}
                onSpotlightChange={setSpotlightLangId}
                savedSnapshots={savedSnapshots}
                onSaveSnapshot={handleSaveSnapshot}
                onLoadSnapshot={handleLoadSnapshot}
                onDeleteSnapshot={handleDeleteSnapshot}
              />
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="border-b border-white/[0.08] py-16 sm:py-24">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
            <h2 className="font-display max-w-xl text-3xl font-medium tracking-tight text-[#F5F4F1] sm:text-4xl">
              From photograph to living language
            </h2>

            <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-3">
              <div className="border-t border-white/[0.12] pt-6">
                <p className="font-mono-tabular text-xs text-[#FDA4AF]">01</p>
                <h3 className="font-display mt-3 text-xl font-medium text-[#F5F4F1]">
                  Local brightness analysis
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#A19E99]">
                  Your photo is sampled inside your browser across hundreds of rows while
                  preserving exact proportions, color tone, and shadow structure.
                </p>
              </div>
              <div className="border-t border-white/[0.12] pt-6">
                <p className="font-mono-tabular text-xs text-[#FDA4AF]">02</p>
                <h3 className="font-display mt-3 text-xl font-medium text-[#F5F4F1]">
                  Multilingual typographic packing
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#A19E99]">
                  Phrases from {SUPPORTED_LANGUAGE_COUNT} languages — including right-to-left
                  scripts like Arabic, Urdu, and Hebrew — are measured and woven with 3-stop
                  tonal gradients for crisp facial detail.
                </p>
              </div>
              <div className="border-t border-white/[0.12] pt-6">
                <p className="font-mono-tabular text-xs text-[#FDA4AF]">03</p>
                <h3 className="font-display mt-3 text-xl font-medium text-[#F5F4F1]">
                  Interactive discovery & export
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#A19E99]">
                  Every phrase knows its exact coordinates. Hover or tap anywhere to read its
                  language, native script, and pronunciation, then export cleanly as PNG or SVG.
                </p>
              </div>
            </div>
          </div>
        </section>

        <LanguageExplorer />

        {/* FAQ */}
        <section id="faq" className="py-16 sm:py-24">
          <div className="mx-auto max-w-[880px] px-4 sm:px-6 lg:px-8">
            <h2 className="font-display text-3xl font-medium tracking-tight text-[#F5F4F1] sm:text-4xl">
              Frequently asked questions
            </h2>

            <div className="mt-10 divide-y divide-white/[0.08] border-y border-white/[0.08]">
              {FAQ_ITEMS.map((item, index) => {
                const isOpen = openFaq === index;
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? null : index)}
                      className="flex min-h-[58px] w-full items-center justify-between gap-4 py-4 text-left text-base font-medium text-[#F5F4F1] transition-colors hover:text-[#FDA4AF]"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-[#8E8B86] transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-[#FDA4AF]' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && (
                      <p className="pb-5 text-sm leading-relaxed text-[#A19E99]">{item.a}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/[0.08] bg-[#060606] py-10">
        <div className="mx-auto flex max-w-[1280px] flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <p className="font-display text-base font-medium text-[#F5F4F1]">Multilingual Love</p>
            <p className="mt-1 text-xs text-[#7E7B76]">
              “No matter what language the world speaks, love has a thousand ways of saying the same thing.”
            </p>
          </div>
          <p className="text-xs text-[#7E7B76]">
            {LOVE_LANGUAGES.length} supported languages · 100% browser-based processing
          </p>
        </div>
      </footer>

      {/* Non-intrusive toast notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium shadow-2xl backdrop-blur-md animate-tooltip-enter ${
            toast.type === 'error'
              ? 'border-[#E11D48]/50 bg-[#1B0B10]/95 text-[#FECDD3]'
              : 'border-white/15 bg-[#141416]/95 text-[#F5F4F1]'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="h-4 w-4 text-[#FB7185]" aria-hidden="true" />
          ) : (
            <Check className="h-4 w-4 text-[#FDA4AF]" aria-hidden="true" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
