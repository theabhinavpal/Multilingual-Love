import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import {
  PortraitModel,
  PortraitCell,
  FrameStyle,
  FrameColor,
  getFramePalette,
  buildFlyInTiles,
  renderPortraitToCanvas,
  renderPortraitFlyInFrame,
  findCellAtPoint,
} from '../utils/portraitEngine';
import { speakLovePhrase, stopSpeaking, isSpeechSupported } from '../utils/speech';
import {
  Maximize2,
  Minimize2,
  Play,
  X,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Volume2,
  Square,
  Crosshair,
  ChevronsLeftRight,
  Columns2,
  Keyboard,
} from 'lucide-react';

export type CompareViewMode = 'off' | 'split' | 'overlay';
export type AnimationSpeed = '0.5x' | '1x' | '1.5x' | '2x';

export const ANIMATION_SPEED_OPTIONS: ReadonlyArray<{
  id: AnimationSpeed;
  label: string;
  durationMs: number;
  title: string;
}> = [
  { id: '0.5x', label: '0.5×', durationMs: 7600, title: 'Slow motion (7.6s)' },
  { id: '1x', label: '1×', durationMs: 3800, title: 'Normal speed (3.8s)' },
  { id: '1.5x', label: '1.5×', durationMs: 2500, title: 'Brisk speed (2.5s)' },
  { id: '2x', label: '2×', durationMs: 1900, title: 'Fast speed (1.9s)' },
];

function getAnimationDurationMs(speed: AnimationSpeed): number {
  return ANIMATION_SPEED_OPTIONS.find((opt) => opt.id === speed)?.durationMs ?? 3800;
}

interface InteractivePortraitCanvasProps {
  model: PortraitModel;
  revealAnimation?: boolean;
  showOriginalOverlay?: boolean;
  compareMode?: CompareViewMode;
  originalOpacity?: number;
  className?: string;
  compactHint?: boolean;
  allowFullscreen?: boolean;
  enableZoom?: boolean;
  showStageHeader?: boolean;
  externalReplayToken?: number;
  externalFullscreenToken?: number;
  fitParentHeight?: boolean;
  spotlightLangId?: string | null;
  onSpotlightChange?: (langId: string | null) => void;
  animationSpeed?: AnimationSpeed;
  onAnimationSpeedChange?: (speed: AnimationSpeed) => void;
  // Live frame preview overrides (update instantaneously without regenerating text cells)
  frameStyle?: FrameStyle;
  frameColor?: FrameColor;
  dedicationTitle?: string;
  dedicationSubtitle?: string;
}

interface TooltipState {
  cell: PortraitCell;
  clientX: number;
  clientY: number;
  pinned?: boolean;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 5;

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function InteractivePortraitCanvas({
  model,
  revealAnimation = false,
  showOriginalOverlay = false,
  compareMode,
  originalOpacity = 0.25,
  className = '',
  compactHint = false,
  allowFullscreen = true,
  enableZoom,
  showStageHeader = false,
  externalReplayToken = 0,
  externalFullscreenToken = 0,
  fitParentHeight = false,
  spotlightLangId: controlledSpotlight,
  onSpotlightChange,
  animationSpeed: controlledAnimSpeed,
  onAnimationSpeedChange,
  frameStyle: frameStyleProp,
  frameColor: frameColorProp,
  dedicationTitle: dedicationTitleProp,
  dedicationSubtitle: dedicationSubtitleProp,
}: InteractivePortraitCanvasProps) {
  const zoomEnabled = enableZoom ?? allowFullscreen;
  const resolvedCompareMode: CompareViewMode =
    compareMode ?? (showOriginalOverlay ? 'overlay' : 'off');

  const frameStyle: FrameStyle = frameStyleProp ?? model.settings.frameStyle ?? 'none';
  const frameColor: FrameColor = frameColorProp ?? model.settings.frameColor ?? 'obsidian';
  const dedicationTitle = dedicationTitleProp ?? model.settings.dedicationTitle ?? '';
  const dedicationSubtitle = dedicationSubtitleProp ?? model.settings.dedicationSubtitle ?? '';
  const hasCaption = Boolean(dedicationTitle.trim() || dedicationSubtitle.trim());
  const framePalette = useMemo(() => getFramePalette(frameColor), [frameColor]);

  // Compute exact outer-frame ratios so the ENTIRE framed poster stays dead-center & never clips
  const frameSideRatio =
    frameStyle === 'mat' ? 0.085 : frameStyle === 'polaroid' ? 0.055 : frameStyle === 'hairline' ? 0.025 : 0;
  const frameCaptionRatio =
    frameStyle === 'polaroid'
      ? 0.15
      : hasCaption || frameStyle === 'mat'
      ? 0.105
      : frameSideRatio;

  const containerMeasureRef = useRef<HTMLDivElement>(null);
  const viewportFrameRef = useRef<HTMLDivElement>(null);
  const baseCanvasRef = useRef<HTMLCanvasElement>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);
  const flyCanvasRef = useRef<HTMLCanvasElement>(null);
  const sourceCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sourceScaleRef = useRef<number>(1);

  const [parentSize, setParentSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [isFadingFly, setIsFadingFly] = useState(false);
  const [animSeed, setAnimSeed] = useState(0);
  const [internalAnimSpeed, setInternalAnimSpeed] = useState<AnimationSpeed>('1x');
  const animationSpeed = controlledAnimSpeed ?? internalAnimSpeed;
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [viewportSize, setViewportSize] = useState<{ w: number; h: number }>(() => ({
    w: typeof document !== 'undefined' ? document.documentElement.clientWidth : 1280,
    h: typeof document !== 'undefined' ? document.documentElement.clientHeight : 800,
  }));

  // Zoom & Pan state
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);

  // Before/After split slider state (percentage 0..100)
  const [splitPos, setSplitPos] = useState(50);
  const [fsSplitEnabled, setFsSplitEnabled] = useState(false);
  const isSplitDraggingRef = useRef(false);

  // Language Spotlight (supports both controlled & uncontrolled) + Speech state
  const [internalSpotlight, setInternalSpotlight] = useState<string | null>(null);
  const spotlightLangId = controlledSpotlight !== undefined ? controlledSpotlight : internalSpotlight;
  const setSpotlightLangId = useCallback(
    (next: string | null | ((prev: string | null) => string | null)) => {
      const value = typeof next === 'function' ? next(spotlightLangId) : next;
      if (onSpotlightChange) onSpotlightChange(value);
      else setInternalSpotlight(value);
    },
    [onSpotlightChange, spotlightLangId]
  );

  const [speakingLangId, setSpeakingLangId] = useState<string | null>(null);
  const [speechUnavailable, setSpeechUnavailable] = useState(false);

  const hoveredCellIdRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const fadeTimerRef = useRef<number | null>(null);
  const pointerRafRef = useRef<number | null>(null);
  const pendingPointerRef = useRef<{ clientX: number; clientY: number } | null>(null);
  const prevFullscreenRef = useRef(false);

  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startPanX: number;
    startPanY: number;
    moved: boolean;
  } | null>(null);
  const suppressClickRef = useRef(false);
  const touchPointsRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartRef = useRef<{ dist: number; zoom: number } | null>(null);

  const isSplitActive = isFullscreen ? fsSplitEnabled : resolvedCompareMode === 'split';
  const isOverlayActive = !isFullscreen && resolvedCompareMode === 'overlay';

  const languageCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (let i = 0; i < model.cells.length; i++) {
      const id = model.cells[i].language.id;
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    return counts;
  }, [model.cells]);

  const spotlightMeta = useMemo(() => {
    if (!spotlightLangId) return null;
    const lang = model.languagesUsed.find((l) => l.id === spotlightLangId);
    if (!lang) return null;
    return { lang, count: languageCounts.get(spotlightLangId) ?? 0 };
  }, [spotlightLangId, model.languagesUsed, languageCounts]);

  const clampPan = useCallback((nextX: number, nextY: number, nextZoom: number) => {
    if (nextZoom <= 1.001) return { x: 0, y: 0 };
    const frame = viewportFrameRef.current;
    if (!frame) return { x: 0, y: 0 };
    const maxX = ((nextZoom - 1) * frame.clientWidth) / 2;
    const maxY = ((nextZoom - 1) * frame.clientHeight) / 2;
    return {
      x: clamp(nextX, -maxX, maxX),
      y: clamp(nextY, -maxY, maxY),
    };
  }, []);

  const resetZoom = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const applyZoom = useCallback(
    (nextZoomRaw: number, focusClientX?: number, focusClientY?: number) => {
      const nextZoom = clamp(Math.round(nextZoomRaw * 100) / 100, MIN_ZOOM, MAX_ZOOM);
      setZoom((prevZoom) => {
        if (nextZoom <= 1.001) {
          setPan({ x: 0, y: 0 });
          return 1;
        }
        setPan((prevPan) => {
          const frame = viewportFrameRef.current;
          if (!frame || focusClientX === undefined || focusClientY === undefined) {
            return clampPan(
              prevPan.x * (nextZoom / prevZoom),
              prevPan.y * (nextZoom / prevZoom),
              nextZoom
            );
          }
          const rect = frame.getBoundingClientRect();
          const relX = focusClientX - (rect.left + rect.width / 2);
          const relY = focusClientY - (rect.top + rect.height / 2);
          const ratio = nextZoom / prevZoom;
          const nextX = relX - (relX - prevPan.x) * ratio;
          const nextY = relY - (relY - prevPan.y) * ratio;
          return clampPan(nextX, nextY, nextZoom);
        });
        return nextZoom;
      });
    },
    [clampPan]
  );

  const copySourceToBase = useCallback(
    (src: HTMLCanvasElement, dest: HTMLCanvasElement) => {
      if (dest.width !== src.width || dest.height !== src.height) {
        dest.width = src.width;
        dest.height = src.height;
      }
      const ctx = dest.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (model.settings.background === 'black') {
        ctx.fillStyle = '#070708';
        ctx.fillRect(0, 0, dest.width, dest.height);
      } else if (model.settings.background === 'white') {
        ctx.fillStyle = '#FAF8F4';
        ctx.fillRect(0, 0, dest.width, dest.height);
      } else {
        ctx.clearRect(0, 0, dest.width, dest.height);
      }
      ctx.drawImage(src, 0, 0);
    },
    [model.settings.background]
  );

  // Pre-render sharp per-pixel masked portrait ONCE onto a transparent offscreen atlas
  useEffect(() => {
    const offscreen = document.createElement('canvas');
    const sScale = Math.min(window.devicePixelRatio || 1, 2);
    renderPortraitToCanvas(model, offscreen, sScale, { transparentBg: true });
    sourceCanvasRef.current = offscreen;
    sourceScaleRef.current = sScale;

    const canvas = baseCanvasRef.current;
    if (canvas && !revealAnimation && animSeed === 0) {
      copySourceToBase(offscreen, canvas);
    }
  }, [model, copySourceToBase]); // eslint-disable-line react-hooks/exhaustive-deps

  const flyInTiles = useMemo(
    () => buildFlyInTiles(model, 918273 + animSeed * 7919, 560),
    [model, animSeed]
  );

  useEffect(() => {
    if (externalReplayToken > 0) setAnimSeed((s) => s + 1);
  }, [externalReplayToken]);

  useEffect(() => {
    if (externalFullscreenToken > 0 && allowFullscreen) {
      setTooltip(null);
      hoveredCellIdRef.current = null;
      stopSpeaking();
      setSpeakingLangId(null);
      resetZoom();
      setIsFullscreen((prev) => {
        const next = !prev;
        if (next) {
          setAnimSeed((s) => s + 1);
        }
        return next;
      });
    }
  }, [externalFullscreenToken, allowFullscreen, resetZoom]);

  const stopAnimation = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (fadeTimerRef.current !== null) {
      window.clearTimeout(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }
    setIsFadingFly(false);
    setIsAnimating(false);
  }, []);

  const playFlyIn = useCallback(() => {
    const canvas = baseCanvasRef.current;
    const src = sourceCanvasRef.current;
    if (!canvas || !src) return;
    stopAnimation();
    resetZoom();

    hoveredCellIdRef.current = null;
    setTooltip(null);
    stopSpeaking();
    setSpeakingLangId(null);
    const overlay = overlayCanvasRef.current;
    if (overlay) {
      overlay.getContext('2d')?.clearRect(0, 0, overlay.width, overlay.height);
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      copySourceToBase(src, canvas);
      setIsAnimating(false);
      return;
    }

    if (isFullscreen) {
      copySourceToBase(src, canvas);
    }

    setIsFadingFly(false);
    setIsAnimating(true);

    let startTime: number | null = null;
    const totalDuration = getAnimationDurationMs(animationSpeed);
    const sScale = sourceScaleRef.current;
    const flightScale = isFullscreen ? sScale : 1;

    let lockedViewport:
      | { width: number; height: number; offsetX: number; offsetY: number; drawScale: number }
      | undefined;

    if (isFullscreen) {
      const vw = document.documentElement.clientWidth || window.innerWidth;
      const vh = document.documentElement.clientHeight || window.innerHeight;
      const maxW = Math.max(160, vw - 56);
      const maxH = Math.max(160, vh - 136);
      const drawScale = Math.min(maxW / model.width, maxH / model.height);
      const drawW = Math.round(model.width * drawScale);
      const drawH = Math.round(model.height * drawScale);
      lockedViewport = {
        width: vw,
        height: vh,
        offsetX: Math.round((vw - drawW) / 2),
        offsetY: Math.round((vh - drawH) / 2),
        drawScale: drawW / model.width,
      };
    }

    const tick = (now: number) => {
      if (startTime === null) startTime = now;
      const progress = Math.min(1, (now - startTime) / totalDuration);

      if (isFullscreen && lockedViewport) {
        const flyCanvas = flyCanvasRef.current;
        if (flyCanvas) {
          renderPortraitFlyInFrame(
            model,
            src,
            flyCanvas,
            sScale,
            flightScale,
            flyInTiles,
            progress,
            lockedViewport
          );
        }
      } else {
        renderPortraitFlyInFrame(model, src, canvas, sScale, flightScale, flyInTiles, progress);
      }

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else if (isFullscreen) {
        rafRef.current = null;
        setIsFadingFly(true);
        fadeTimerRef.current = window.setTimeout(() => {
          fadeTimerRef.current = null;
          setIsAnimating(false);
          setIsFadingFly(false);
        }, 260);
      } else {
        copySourceToBase(src, canvas);
        rafRef.current = null;
        setIsAnimating(false);
      }
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [model, flyInTiles, isFullscreen, animationSpeed, copySourceToBase, stopAnimation, resetZoom]);

  useEffect(() => {
    const canvas = baseCanvasRef.current;
    const src = sourceCanvasRef.current;
    if (!canvas || !src) return;

    const wasFullscreen = prevFullscreenRef.current;
    prevFullscreenRef.current = isFullscreen;

    // Exiting fullscreen: cancel any running flight and restore crisp portrait immediately without replaying
    if (wasFullscreen && !isFullscreen) {
      stopAnimation();
      copySourceToBase(src, canvas);
      return;
    }

    if (!revealAnimation && animSeed === 0) {
      copySourceToBase(src, canvas);
      return;
    }

    playFlyIn();
    return () => stopAnimation();
  }, [model, revealAnimation, animSeed, isFullscreen, playFlyIn, copySourceToBase, stopAnimation]);

  useEffect(() => {
    const onBlur = () => {
      dragRef.current = null;
      isSplitDraggingRef.current = false;
      touchPointsRef.current.clear();
      pinchStartRef.current = null;
      setIsPanning(false);
    };
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('blur', onBlur);
      stopSpeaking();
      if (pointerRafRef.current !== null) cancelAnimationFrame(pointerRafRef.current);
    };
  }, []);

  // Global ESC + zoom (+ / − / 0) keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      const isTyping =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        Boolean(target?.isContentEditable);

      if (e.key === 'Escape') {
        if (showShortcuts) {
          setShowShortcuts(false);
        } else if (tooltip?.pinned) {
          hoveredCellIdRef.current = null;
          stopSpeaking();
          setSpeakingLangId(null);
          setTooltip(null);
        } else if (spotlightLangId) {
          setSpotlightLangId(null);
        } else if (isFullscreen) {
          setIsFullscreen(false);
          resetZoom();
        }
        return;
      }

      if (!zoomEnabled || isTyping || isAnimating || e.metaKey || e.ctrlKey || e.altKey) return;
      if (!showStageHeader && !isFullscreen) return;

      if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        applyZoom(zoom + 0.5);
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        applyZoom(zoom - 0.5);
      } else if (e.key === '0') {
        e.preventDefault();
        resetZoom();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isFullscreen,
    spotlightLangId,
    tooltip,
    showShortcuts,
    zoomEnabled,
    isAnimating,
    showStageHeader,
    zoom,
    applyZoom,
    setSpotlightLangId,
    resetZoom,
  ]);

  // Body scroll lock & viewport resize listener while fullscreen
  useEffect(() => {
    if (!isFullscreen) {
      setFsSplitEnabled(false);
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const updateSize = () => {
      setViewportSize({
        w: document.documentElement.clientWidth || window.innerWidth,
        h: document.documentElement.clientHeight || window.innerHeight,
      });
    };
    updateSize();

    window.addEventListener('resize', updateSize);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('resize', updateSize);
    };
  }, [isFullscreen]);

  // Measure fixed parent stage so the centered framed poster fills cleanly without clipping
  useEffect(() => {
    if (!fitParentHeight || isFullscreen) return;
    const el = containerMeasureRef.current;
    if (!el) return;

    const update = () => {
      const style = window.getComputedStyle(el);
      const padX = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
      const padY = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
      setParentSize({
        w: Math.max(0, el.clientWidth - padX),
        h: Math.max(0, el.clientHeight - padY),
      });
    };
    update();

    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [fitParentHeight, isFullscreen, model]);

  // Non-passive wheel zoom listener
  useEffect(() => {
    if (!zoomEnabled) return;
    const frame = viewportFrameRef.current;
    if (!frame) return;

    const onWheel = (e: WheelEvent) => {
      if (isAnimating) return;
      const shouldZoom = isFullscreen || zoom > 1.001 || e.ctrlKey || e.metaKey || e.altKey;
      if (!shouldZoom) return;
      e.preventDefault();
      const factor = Math.exp(-e.deltaY * 0.0022);
      applyZoom(zoom * factor, e.clientX, e.clientY);
    };

    frame.addEventListener('wheel', onWheel, { passive: false });
    return () => frame.removeEventListener('wheel', onWheel);
  }, [zoomEnabled, isFullscreen, isAnimating, zoom, applyZoom]);

  const drawOverlay = useCallback(
    (activeCell: PortraitCell | null, activeSpotlightId: string | null) => {
      const overlay = overlayCanvasRef.current;
      if (!overlay) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.round(model.width * dpr);
      const targetH = Math.round(model.height * dpr);
      if (overlay.width !== targetW || overlay.height !== targetH) {
        overlay.width = targetW;
        overlay.height = targetH;
      }
      const ctx = overlay.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, targetW, targetH);

      if (!activeCell && !activeSpotlightId) return;

      const isLightBg = model.settings.background === 'white';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (activeSpotlightId) {
        ctx.fillStyle = isLightBg ? 'rgba(250, 248, 244, 0.78)' : 'rgba(7, 7, 8, 0.74)';
        ctx.fillRect(0, 0, model.width, model.height);

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (let i = 0; i < model.cells.length; i++) {
          const c = model.cells[i];
          if (c.language.id !== activeSpotlightId) continue;

          ctx.fillStyle = isLightBg ? 'rgba(225, 29, 72, 0.16)' : 'rgba(225, 29, 72, 0.34)';
          ctx.beginPath();
          ctx.roundRect(c.x - 2, c.y - 1, c.w + 4, c.h + 2, 2.5);
          ctx.fill();

          ctx.strokeStyle = isLightBg ? 'rgba(190, 18, 60, 0.65)' : 'rgba(253, 164, 175, 0.75)';
          ctx.lineWidth = 0.85;
          ctx.stroke();

          ctx.direction = c.language.dir;
          ctx.font = `700 ${c.fontSize}px ${model.fontFamily}`;
          ctx.fillStyle = isLightBg ? '#881337' : '#FFFFFF';
          ctx.fillText(c.language.phrase, c.x + c.w / 2, c.y + c.h / 2, c.w);
        }
      }

      if (activeCell) {
        ctx.fillStyle = isLightBg ? 'rgba(225, 29, 72, 0.22)' : 'rgba(225, 29, 72, 0.44)';
        ctx.beginPath();
        ctx.roundRect(activeCell.x - 3, activeCell.y - 1.5, activeCell.w + 6, activeCell.h + 3, 3);
        ctx.fill();

        ctx.strokeStyle = isLightBg ? 'rgba(190, 18, 60, 0.9)' : 'rgba(255, 228, 230, 0.95)';
        ctx.lineWidth = 1.15;
        ctx.stroke();

        ctx.direction = activeCell.language.dir;
        ctx.font = `700 ${activeCell.fontSize}px ${model.fontFamily}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = isLightBg ? '#881337' : '#FFFFFF';
        ctx.fillText(
          activeCell.language.phrase,
          activeCell.x + activeCell.w / 2,
          activeCell.y + activeCell.h / 2,
          activeCell.w
        );
      }
    },
    [model]
  );

  useEffect(() => {
    hoveredCellIdRef.current = null;
    setTooltip(null);
    setSpeakingLangId(null);
    setSpeechUnavailable(false);
    stopSpeaking();
    resetZoom();
    drawOverlay(null, spotlightLangId);
  }, [model, drawOverlay, resetZoom]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    drawOverlay(tooltip?.cell ?? null, spotlightLangId);
  }, [spotlightLangId, drawOverlay]); // eslint-disable-line react-hooks/exhaustive-deps

  const getModelCoords = (clientX: number, clientY: number) => {
    const canvas = overlayCanvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    return {
      x: ((clientX - rect.left) / rect.width) * model.width,
      y: ((clientY - rect.top) / rect.height) * model.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isAnimating) return;

    if (e.pointerType === 'touch' && zoomEnabled) {
      touchPointsRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (touchPointsRef.current.size === 2) {
        const pts = Array.from(touchPointsRef.current.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        pinchStartRef.current = { dist, zoom };
        dragRef.current = null;
        return;
      }
    }

    if (zoomEnabled && zoom > 1.001) {
      dragRef.current = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        startPanX: pan.x,
        startPanY: pan.y,
        moved: false,
      };
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isAnimating) return;

    if (e.pointerType === 'touch' && touchPointsRef.current.has(e.pointerId)) {
      touchPointsRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (touchPointsRef.current.size === 2 && pinchStartRef.current) {
        const pts = Array.from(touchPointsRef.current.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        const midX = (pts[0].x + pts[1].x) / 2;
        const midY = (pts[0].y + pts[1].y) / 2;
        if (pinchStartRef.current.dist > 8) {
          applyZoom((pinchStartRef.current.zoom * dist) / pinchStartRef.current.dist, midX, midY);
        }
        return;
      }
    }

    const drag = dragRef.current;
    if (drag && drag.pointerId === e.pointerId) {
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      if (!drag.moved && Math.hypot(dx, dy) > 5) {
        drag.moved = true;
        setIsPanning(true);
      }
      if (drag.moved) {
        setPan(clampPan(drag.startPanX + dx, drag.startPanY + dy, zoom));
        return;
      }
    }

    if (e.pointerType === 'touch') return;
    pendingPointerRef.current = { clientX: e.clientX, clientY: e.clientY };
    if (pointerRafRef.current !== null) return;

    pointerRafRef.current = requestAnimationFrame(() => {
      pointerRafRef.current = null;
      const pt = pendingPointerRef.current;
      if (!pt) return;
      const coords = getModelCoords(pt.clientX, pt.clientY);
      if (!coords) return;

      const cell = findCellAtPoint(model, coords.x, coords.y);
      if (!cell) {
        if (hoveredCellIdRef.current !== null && !tooltip?.pinned) {
          hoveredCellIdRef.current = null;
          drawOverlay(null, spotlightLangId);
          setTooltip(null);
        }
        return;
      }

      if (tooltip?.pinned) return;

      if (hoveredCellIdRef.current !== cell.id) {
        hoveredCellIdRef.current = cell.id;
        drawOverlay(cell, spotlightLangId);
      }
      setTooltip({ cell, clientX: pt.clientX, clientY: pt.clientY, pinned: false });
    });
  };

  const handlePointerUpOrCancel = (e: React.PointerEvent<HTMLCanvasElement>) => {
    touchPointsRef.current.delete(e.pointerId);
    if (touchPointsRef.current.size < 2) pinchStartRef.current = null;

    const drag = dragRef.current;
    if (drag && drag.pointerId === e.pointerId) {
      if (drag.moved) suppressClickRef.current = true;
      dragRef.current = null;
      setIsPanning(false);
    }
  };

  const handlePointerLeave = () => {
    if (tooltip?.pinned || isPanning) return;
    hoveredCellIdRef.current = null;
    drawOverlay(null, spotlightLangId);
    setTooltip(null);
  };

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }

    if (isAnimating) {
      stopAnimation();
      const canvas = baseCanvasRef.current;
      const src = sourceCanvasRef.current;
      if (canvas && src) copySourceToBase(src, canvas);
      return;
    }

    const coords = getModelCoords(e.clientX, e.clientY);
    if (!coords) return;
    const cell = findCellAtPoint(model, coords.x, coords.y);
    if (!cell) {
      hoveredCellIdRef.current = null;
      stopSpeaking();
      setSpeakingLangId(null);
      setSpeechUnavailable(false);
      drawOverlay(null, spotlightLangId);
      setTooltip(null);
      return;
    }
    if (tooltip?.cell.id !== cell.id) {
      stopSpeaking();
      setSpeakingLangId(null);
    }
    hoveredCellIdRef.current = cell.id;
    drawOverlay(cell, spotlightLangId);
    setSpeechUnavailable(false);
    setTooltip({ cell, clientX: e.clientX, clientY: e.clientY, pinned: true });
  };

  const updateSplitFromClientX = useCallback((clientX: number) => {
    const frame = viewportFrameRef.current;
    if (!frame) return;
    const rect = frame.getBoundingClientRect();
    if (rect.width <= 0) return;
    setSplitPos(clamp(((clientX - rect.left) / rect.width) * 100, 2, 98));
  }, []);

  const handleSplitPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    isSplitDraggingRef.current = true;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
    updateSplitFromClientX(e.clientX);
  };

  const handleSplitPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isSplitDraggingRef.current) return;
    e.stopPropagation();
    updateSplitFromClientX(e.clientX);
  };

  const handleSplitPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isSplitDraggingRef.current) return;
    e.stopPropagation();
    isSplitDraggingRef.current = false;
  };

  const handleToggleSpeak = (cell: PortraitCell) => {
    if (speakingLangId === cell.language.id) {
      stopSpeaking();
      setSpeakingLangId(null);
      return;
    }
    setSpeechUnavailable(false);
    const ok = speakLovePhrase(cell.language, {
      onStart: () => setSpeakingLangId(cell.language.id),
      onEnd: () => setSpeakingLangId(null),
      onError: () => {
        setSpeakingLangId(null);
        setSpeechUnavailable(true);
      },
    });
    if (ok) setSpeakingLangId(cell.language.id);
    else setSpeechUnavailable(true);
  };

  const handleToggleSpotlight = (langId: string) => {
    setSpotlightLangId((prev) => (prev === langId ? null : langId));
  };

  const handleEnterFullscreen = () => {
    setTooltip(null);
    hoveredCellIdRef.current = null;
    drawOverlay(null, spotlightLangId);
    resetZoom();
    setIsFullscreen(true);
    setAnimSeed((s) => s + 1);
  };

  const handleReplay = () => setAnimSeed((s) => s + 1);

  const handleSelectSpeed = (nextSpeed: AnimationSpeed) => {
    if (onAnimationSpeedChange) onAnimationSpeedChange(nextSpeed);
    else setInternalAnimSpeed(nextSpeed);
    if (nextSpeed === animationSpeed) {
      setAnimSeed((s) => s + 1);
    }
  };

  const handleCycleSpeed = () => {
    const idx = ANIMATION_SPEED_OPTIONS.findIndex((o) => o.id === animationSpeed);
    const next = ANIMATION_SPEED_OPTIONS[(idx + 1) % ANIMATION_SPEED_OPTIONS.length].id;
    handleSelectSpeed(next);
  };

  const getTooltipStyle = (tip: TooltipState): React.CSSProperties => {
    const margin = 12;
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
    const width = Math.min(286, Math.max(220, vw - margin * 2));
    const estHeight = tip.pinned ? (tip.cell.language.note ? 236 : 206) : tip.cell.language.note ? 176 : 146;

    let left = tip.clientX + 18;
    let top = tip.clientY - 12;
    if (left + width + margin > vw) left = tip.clientX - width - 18;
    if (left < margin) left = margin;
    if (top + estHeight + margin > vh) top = vh - estHeight - margin;
    if (top < margin) top = margin;

    return { left, top, width };
  };

  const isLightBg = model.settings.background === 'white';
  const bgSurfaceClass =
    model.settings.background === 'transparent'
      ? 'bg-[radial-gradient(#27272a_1px,transparent_1px)] [background-size:14px_14px] bg-[#121214]'
      : isLightBg
      ? 'bg-[#FAF8F4]'
      : 'bg-[#070708]';

  // Calculate exact dimensions accounting for outer mat frame so the ENTIRE framed piece fits dead-center
  const frameWidthFactor = 1 + frameSideRatio * 2;
  const frameHeightFactor = 1 + frameSideRatio + Math.max(frameSideRatio, frameCaptionRatio);

  const maxFsW = Math.max(160, viewportSize.w - 56);
  const maxFsH = Math.max(160, viewportSize.h - 136);
  const fsScale = Math.min(maxFsW / model.width, maxFsH / model.height);
  const fsWidth = Math.round(model.width * fsScale);
  const fsHeight = Math.round(model.height * fsScale);

  const useFitBox = fitParentHeight && !isFullscreen && parentSize.w > 0 && parentSize.h > 0;
  const fitScale = useFitBox
    ? Math.min(
        parentSize.w / (model.width * frameWidthFactor),
        parentSize.h / (model.height * frameHeightFactor)
      )
    : 1;
  const artW = Math.max(120, Math.round(model.width * fitScale));
  const artH = Math.max(120, Math.round(model.height * fitScale));
  const padSidePx = useFitBox ? Math.round(artW * frameSideRatio) : 0;
  const padBottomPx = useFitBox ? Math.round(artH * Math.max(frameSideRatio, frameCaptionRatio)) : 0;
  const showFrameChrome = !isFullscreen && (frameStyle !== 'none' || hasCaption);

  const zoomTransformStyle: React.CSSProperties = {
    transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
    transformOrigin: '50% 50%',
    willChange: zoom > 1 || isPanning ? 'transform' : 'auto',
  };

  const controlBtnClass = isLightBg
    ? 'border-black/15 bg-white/95 text-neutral-900 hover:bg-white'
    : 'border-[#F6F3EE]/16 bg-[#111114] text-[#F6F3EE] hover:bg-[#1B1B20]';

  const portraitSurface = (
    <div
      className={
        isFullscreen
          ? `fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden ${
              isLightBg ? 'bg-[#FAF8F4]' : 'bg-[#050506]'
            }`
          : fitParentHeight
          ? `relative flex h-full w-full flex-col overflow-hidden ${className}`
          : `relative w-full overflow-hidden rounded-md ${bgSurfaceClass} ${className}`
      }
    >
      {/* Dedicated Unobstructed Stage Header (Studio mode) */}
      {showStageHeader && !isFullscreen && (
        <div className="flex h-10 shrink-0 items-center justify-between gap-3 border-b border-[#F6F3EE]/[0.08] bg-[#0B0B0D] px-3 sm:px-4">
          <div className="flex min-w-0 items-center gap-1.5 text-xs text-[#9E9890] sm:gap-2">
            <span className="font-mono-tabular whitespace-nowrap text-[#E8E4DC]">
              {model.languagesUsed.length}
              <span className="hidden sm:inline"> languages</span>
              <span className="sm:hidden"> langs</span>
            </span>
            <span aria-hidden="true" className="hidden text-[#4F4B47] sm:inline">·</span>
            <span className="font-mono-tabular hidden whitespace-nowrap sm:inline">
              {model.cells.length.toLocaleString()} phrases
            </span>
            <span aria-hidden="true" className="hidden text-[#4F4B47] 2xl:inline">·</span>
            <span className="hidden truncate text-[11px] 2xl:inline">
              {isAnimating
                ? 'Floating in from the front — click to finish'
                : zoom > 1.001
                ? 'Drag to pan · Tap any phrase'
                : 'Hover or tap any phrase to hear & spotlight'}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {zoomEnabled && (
              <>
                <button
                  type="button"
                  onClick={() => applyZoom(zoom - 0.5)}
                  disabled={zoom <= MIN_ZOOM || isAnimating}
                  title="Zoom out (-)"
                  aria-label="Zoom out"
                  className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#F6F3EE]/[0.12] bg-white/[0.03] text-[#D6D1C8] transition-colors hover:bg-white/[0.08] hover:text-white disabled:opacity-35"
                >
                  <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={resetZoom}
                  disabled={isAnimating}
                  title="Reset zoom to 100% (0)"
                  aria-label={`Zoom ${Math.round(zoom * 100)} percent`}
                  className="font-mono-tabular inline-flex h-7 min-w-[46px] items-center justify-center rounded border border-[#F6F3EE]/[0.12] bg-white/[0.03] px-1.5 text-[11px] font-medium text-[#E8E4DC] transition-colors hover:bg-white/[0.08] hover:text-white disabled:opacity-40"
                >
                  {Math.round(zoom * 100)}%
                </button>
                <button
                  type="button"
                  onClick={() => applyZoom(zoom + 0.5)}
                  disabled={zoom >= MAX_ZOOM || isAnimating}
                  title="Zoom in (+)"
                  aria-label="Zoom in"
                  className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#F6F3EE]/[0.12] bg-white/[0.03] text-[#D6D1C8] transition-colors hover:bg-white/[0.08] hover:text-white disabled:opacity-35"
                >
                  <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                {zoom > 1.001 && (
                  <button
                    type="button"
                    onClick={resetZoom}
                    title="Reset view (0)"
                    aria-label="Reset zoom and pan"
                    className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#F6F3EE]/[0.12] bg-white/[0.03] text-[#FDA4AF] transition-colors hover:bg-white/[0.08]"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  </button>
                )}
                <span aria-hidden="true" className="mx-1 h-4 w-px bg-[#F6F3EE]/[0.1]" />
              </>
            )}

            <div
              role="group"
              aria-label="Animation speed"
              className="hidden h-7 items-center overflow-hidden rounded border border-[#F6F3EE]/[0.12] bg-white/[0.03] lg:inline-flex"
            >
              {ANIMATION_SPEED_OPTIONS.map((opt) => {
                const active = animationSpeed === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectSpeed(opt.id)}
                    aria-pressed={active}
                    title={opt.title}
                    className={`font-mono-tabular h-full px-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#E11D48] text-white'
                        : 'text-[#9E9890] hover:bg-white/[0.07] hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleCycleSpeed}
              title={`Animation speed: ${animationSpeed} (tap to change)`}
              aria-label={`Animation speed ${animationSpeed}, tap to cycle`}
              className="font-mono-tabular inline-flex h-7 min-w-[38px] items-center justify-center rounded border border-[#F6F3EE]/[0.12] bg-white/[0.03] px-1.5 text-[11px] font-medium text-[#E8E4DC] transition-colors hover:bg-white/[0.08] hover:text-white lg:hidden"
            >
              {animationSpeed.replace('x', '×')}
            </button>

            <button
              type="button"
              onClick={handleReplay}
              title="Replay 3D animation (R)"
              aria-label="Replay 3D animation"
              className="inline-flex h-7 items-center gap-1 rounded border border-[#F6F3EE]/[0.12] bg-white/[0.03] px-2 text-[11px] font-medium text-[#E8E4DC] transition-colors hover:bg-white/[0.08] hover:text-white whitespace-nowrap"
            >
              <Play className="h-3 w-3" aria-hidden="true" />
              <span className="hidden md:inline">Replay</span>
            </button>

            <button
              type="button"
              onClick={() => setShowShortcuts((v) => !v)}
              title="Keyboard shortcuts"
              aria-label="Toggle keyboard shortcuts"
              className={`hidden h-7 w-7 items-center justify-center rounded border transition-colors sm:inline-flex ${
                showShortcuts
                  ? 'border-[#E11D48] bg-[#E11D48]/18 text-[#FECDD3]'
                  : 'border-[#F6F3EE]/[0.12] bg-white/[0.03] text-[#9E9890] hover:bg-white/[0.08] hover:text-white'
              }`}
            >
              <Keyboard className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            {allowFullscreen && (
              <button
                type="button"
                onClick={handleEnterFullscreen}
                title="View full screen (F)"
                aria-label="View portrait full screen"
                className="inline-flex h-7 items-center gap-1 rounded border border-[#F6F3EE]/[0.12] bg-white/[0.03] px-2 text-[11px] font-medium text-[#E8E4DC] transition-colors hover:bg-white/[0.08] hover:text-white whitespace-nowrap"
              >
                <Maximize2 className="h-3 w-3" aria-hidden="true" />
                <span className="hidden md:inline">Full Screen</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Fullscreen top bar */}
      {isFullscreen && (
        <div
          className={`fixed inset-x-0 top-0 z-[60] flex h-14 items-center justify-between border-b px-4 sm:px-8 ${
            isLightBg
              ? 'border-black/[0.08] bg-[#FAF8F4]/95 text-neutral-700'
              : 'border-[#F6F3EE]/[0.08] bg-[#050506]/95 text-[#A19B93]'
          }`}
        >
          <span className="font-mono-tabular whitespace-nowrap text-xs">
            {model.languagesUsed.length}
            <span className="hidden sm:inline"> languages · {model.cells.length.toLocaleString()} phrases</span>
            <span className="sm:hidden"> langs</span>
          </span>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {model.sourceImage?.src && (
              <button
                type="button"
                onClick={() => setFsSplitEnabled((v) => !v)}
                aria-pressed={fsSplitEnabled}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors sm:px-3 ${
                  fsSplitEnabled
                    ? 'border-[#E11D48] bg-[#E11D48]/18 text-[#FECDD3]'
                    : isLightBg
                    ? 'border-black/15 bg-white text-neutral-900 hover:bg-neutral-50'
                    : 'border-[#F6F3EE]/18 bg-[#121215] text-[#F6F3EE] hover:bg-[#1C1C21]'
                }`}
              >
                <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Split</span>
              </button>
            )}
            <div
              role="group"
              aria-label="Animation speed"
              className={`hidden h-9 items-center overflow-hidden rounded-md border sm:inline-flex ${
                isLightBg
                  ? 'border-black/15 bg-white'
                  : 'border-[#F6F3EE]/18 bg-[#121215]'
              }`}
            >
              {ANIMATION_SPEED_OPTIONS.map((opt) => {
                const active = animationSpeed === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectSpeed(opt.id)}
                    aria-pressed={active}
                    title={opt.title}
                    className={`font-mono-tabular h-full px-2 text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#E11D48] text-white'
                        : isLightBg
                        ? 'text-neutral-700 hover:bg-neutral-100'
                        : 'text-[#A19B93] hover:bg-white/[0.08] hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={handleCycleSpeed}
              aria-label={`Animation speed ${animationSpeed}, tap to cycle`}
              className={`font-mono-tabular inline-flex min-h-[36px] min-w-[40px] items-center justify-center rounded-md border px-2 text-xs font-medium transition-colors sm:hidden ${
                isLightBg
                  ? 'border-black/15 bg-white text-neutral-900 hover:bg-neutral-50'
                  : 'border-[#F6F3EE]/18 bg-[#121215] text-[#F6F3EE] hover:bg-[#1C1C21]'
              }`}
            >
              {animationSpeed.replace('x', '×')}
            </button>
            <button
              type="button"
              onClick={handleReplay}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors sm:px-3 ${
                isLightBg
                  ? 'border-black/15 bg-white text-neutral-900 hover:bg-neutral-50'
                  : 'border-[#F6F3EE]/18 bg-[#121215] text-[#F6F3EE] hover:bg-[#1C1C21]'
              }`}
            >
              <Play className="h-3 w-3" aria-hidden="true" />
              <span className="hidden sm:inline">Replay</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsFullscreen(false);
                resetZoom();
              }}
              aria-label="Exit full screen"
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors ${
                isLightBg
                  ? 'border-black/15 bg-white text-neutral-900 hover:bg-neutral-50'
                  : 'border-[#F6F3EE]/18 bg-[#121215] text-[#F6F3EE] hover:bg-[#1C1C21]'
              }`}
            >
              <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Exit</span>
            </button>
          </div>
        </div>
      )}

      {/* Dead-center matting stage */}
      <div
        ref={containerMeasureRef}
        className={
          isFullscreen
            ? 'fixed inset-0 flex items-center justify-center p-6 pt-16 pb-16'
            : fitParentHeight
            ? 'relative flex flex-1 min-h-0 w-full items-center justify-center overflow-hidden bg-[#09090B] p-3 sm:p-4 lg:p-5'
            : 'relative w-full'
        }
      >
        {/* Optional subtle Keyboard Shortcuts Popover */}
        {showShortcuts && !isFullscreen && (
          <div className="absolute right-3 top-3 z-40 w-60 rounded-lg border border-[#F6F3EE]/15 bg-[#111114]/98 p-3.5 text-xs text-[#E8E4DC] shadow-2xl shadow-black/75">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-semibold text-white">Keyboard shortcuts</span>
              <button
                type="button"
                onClick={() => setShowShortcuts(false)}
                aria-label="Close shortcuts"
                className="text-[#8E8880] hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="space-y-1.5 text-[11px] text-[#A19B93]">
              <div className="flex justify-between"><span>Replay 3D animation</span><kbd className="font-mono-tabular text-[#F6F3EE]">R</kbd></div>
              <div className="flex justify-between"><span>Full screen</span><kbd className="font-mono-tabular text-[#F6F3EE]">F</kbd></div>
              <div className="flex justify-between"><span>Before / After split</span><kbd className="font-mono-tabular text-[#F6F3EE]">C</kbd></div>
              <div className="flex justify-between"><span>Zoom in / out / reset</span><kbd className="font-mono-tabular text-[#F6F3EE]">+ / − / 0</kbd></div>
              <div className="flex justify-between"><span>Undo / Redo style</span><kbd className="font-mono-tabular text-[#F6F3EE]">⌘Z / ⇧⌘Z</kbd></div>
              <div className="flex justify-between"><span>Close / clear focus</span><kbd className="font-mono-tabular text-[#F6F3EE]">ESC</kbd></div>
            </div>
          </div>
        )}

        {/* Live Gallery Frame / Mat Wrapper */}
        <div
          className={showFrameChrome ? 'flex flex-col items-center justify-center rounded-[4px] shadow-[0_24px_70px_rgba(0,0,0,0.65)] transition-colors duration-200' : 'relative shadow-[0_24px_70px_rgba(0,0,0,0.65)]'}
          style={{
            visibility: fitParentHeight && !isFullscreen && !useFitBox ? 'hidden' : 'visible',
            ...(showFrameChrome && useFitBox
              ? {
                  backgroundColor: framePalette.bg,
                  paddingTop: `${padSidePx}px`,
                  paddingLeft: `${padSidePx}px`,
                  paddingRight: `${padSidePx}px`,
                  paddingBottom: hasCaption || frameStyle === 'mat' || frameStyle === 'polaroid' ? '0px' : `${padSidePx}px`,
                  border: `1px solid ${framePalette.border}`,
                }
              : {}),
          }}
        >
          <div
            ref={viewportFrameRef}
            className="relative overflow-hidden select-none"
            style={
              isFullscreen
                ? { width: `${fsWidth}px`, height: `${fsHeight}px` }
                : useFitBox
                ? {
                    width: `${artW}px`,
                    height: `${artH}px`,
                    border: frameStyle !== 'none' ? `1px solid ${framePalette.border}` : undefined,
                  }
                : { width: '100%', aspectRatio: `${model.width} / ${model.height}` }
            }
          >
            {/* Zoomed & panned multilingual portrait layer */}
            <div className={`relative h-full w-full ${bgSurfaceClass}`} style={zoomTransformStyle}>
              {isOverlayActive && model.sourceImage?.src && (
                <img
                  src={model.sourceImage.src}
                  alt="Original uploaded reference"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-200"
                  style={{ opacity: originalOpacity }}
                />
              )}

              <canvas
                ref={baseCanvasRef}
                className="block h-full w-full select-none"
                aria-label={`Multilingual text portrait composed with I Love You in ${model.languagesUsed.length} languages`}
              />

              <canvas
                ref={overlayCanvasRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUpOrCancel}
                onPointerCancel={handlePointerUpOrCancel}
                onPointerLeave={handlePointerLeave}
                onClick={handleClick}
                className={`absolute inset-0 h-full w-full ${
                  zoom > 1.001
                    ? isPanning
                      ? 'cursor-grabbing touch-none'
                      : 'cursor-grab touch-none'
                    : 'cursor-crosshair touch-manipulation'
                }`}
              />
            </div>

            {/* Before / After Split Slider Layer */}
            {isSplitActive && !isAnimating && model.sourceImage?.src && (
              <>
                <div
                  className="pointer-events-none absolute inset-0 overflow-hidden"
                  style={{ clipPath: `inset(0 ${100 - splitPos}% 0 0)` }}
                >
                  <div className="h-full w-full" style={zoomTransformStyle}>
                    <img
                      src={model.sourceImage.src}
                      alt="Original photograph comparison"
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className="block h-full w-full select-none object-cover"
                    />
                  </div>
                </div>

                <div
                  role="slider"
                  tabIndex={0}
                  aria-label="Before and after comparison slider"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(splitPos)}
                  onPointerDown={handleSplitPointerDown}
                  onPointerMove={handleSplitPointerMove}
                  onPointerUp={handleSplitPointerUp}
                  onPointerCancel={handleSplitPointerUp}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowLeft') setSplitPos((p) => clamp(p - 4, 2, 98));
                    if (e.key === 'ArrowRight') setSplitPos((p) => clamp(p + 4, 2, 98));
                  }}
                  style={{ left: `${splitPos}%` }}
                  className="absolute inset-y-0 z-20 -ml-[22px] flex w-[44px] cursor-ew-resize touch-none items-center justify-center focus-visible:outline-none"
                >
                  <div className="h-full w-[2px] bg-[#F6F3EE] shadow-[0_0_8px_rgba(0,0,0,0.7)]" />
                  <div className="absolute flex h-9 w-9 items-center justify-center rounded-md border border-[#F6F3EE]/40 bg-[#0D0D10]/92 text-[#F6F3EE] shadow-xl shadow-black/60 transition-transform hover:scale-105">
                    <ChevronsLeftRight className="h-4 w-4" aria-hidden="true" />
                  </div>
                </div>

                <span className="pointer-events-none absolute bottom-2.5 left-2.5 z-10 rounded bg-[#070708]/80 px-2 py-0.5 text-[10px] font-medium tracking-wide text-[#F6F3EE]">
                  Original
                </span>
                <span className="pointer-events-none absolute bottom-2.5 right-2.5 z-10 rounded bg-[#070708]/80 px-2 py-0.5 text-[10px] font-medium tracking-wide text-[#F6F3EE]">
                  Portrait
                </span>
              </>
            )}

            {/* Legacy inline corner buttons ONLY when showStageHeader is false (e.g. standalone/Hero) */}
            {!showStageHeader && zoomEnabled && !isAnimating && (
              <div className="absolute left-2.5 top-2.5 z-30 flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => applyZoom(zoom - 0.5)}
                  disabled={zoom <= MIN_ZOOM}
                  aria-label="Zoom out"
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-md border transition-colors disabled:opacity-40 ${controlBtnClass}`}
                >
                  <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={resetZoom}
                  aria-label={`Zoom ${Math.round(zoom * 100)} percent`}
                  className={`font-mono-tabular inline-flex h-8 min-w-[46px] items-center justify-center rounded-md border px-2 text-[11px] font-medium transition-colors ${controlBtnClass}`}
                >
                  {Math.round(zoom * 100)}%
                </button>
                <button
                  type="button"
                  onClick={() => applyZoom(zoom + 0.5)}
                  disabled={zoom >= MAX_ZOOM}
                  aria-label="Zoom in"
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-md border transition-colors disabled:opacity-40 ${controlBtnClass}`}
                >
                  <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

            {!showStageHeader && !isFullscreen && allowFullscreen && (
              <div className="absolute right-2.5 top-2.5 z-30 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleReplay}
                  aria-label="Replay 3D animation"
                  className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-[11px] font-medium transition-colors ${controlBtnClass}`}
                >
                  <Play className="h-3 w-3" aria-hidden="true" />
                  <span className="hidden sm:inline">Replay</span>
                </button>
                <button
                  type="button"
                  onClick={handleEnterFullscreen}
                  aria-label="View portrait full screen"
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-md border transition-colors ${controlBtnClass}`}
                >
                  <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

            {/* Active Language Spotlight banner */}
            {spotlightMeta && !isAnimating && (
              <div className="absolute bottom-2.5 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-md border border-[#E11D48]/50 bg-[#0D0D10]/94 px-3 py-1.5 text-xs text-[#F6F3EE] shadow-xl shadow-black/60 whitespace-nowrap">
                <Crosshair className="h-3.5 w-3.5 shrink-0 text-[#FB7185]" aria-hidden="true" />
                <span>
                  <strong className="font-semibold text-white">{spotlightMeta.lang.name}</strong>
                  <span className="font-mono-tabular ml-1.5 text-[#A19B93]">
                    · {spotlightMeta.count} {spotlightMeta.count === 1 ? 'spot' : 'spots'}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setSpotlightLangId(null)}
                  aria-label="Clear language spotlight"
                  className="ml-1 flex h-5 w-5 items-center justify-center rounded text-[#A19B93] hover:bg-white/10 hover:text-white"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          {/* Live Gallery Keepsake Dedication Caption below portrait */}
          {showFrameChrome && (hasCaption || frameStyle === 'mat' || frameStyle === 'polaroid') && (
            <div
              className="flex w-full flex-col items-center justify-center overflow-hidden px-2 text-center"
              style={{ height: `${padBottomPx}px` }}
            >
              {dedicationTitle.trim() && (
                <p
                  className="font-display italic max-w-full truncate leading-tight"
                  style={{
                    color: framePalette.title,
                    fontSize: `${Math.max(
                      10,
                      Math.round(Math.min(padBottomPx * 0.4, artW * 0.042))
                    )}px`,
                  }}
                >
                  {dedicationTitle.trim()}
                </p>
              )}
              {dedicationSubtitle.trim() && (
                <p
                  className="max-w-full truncate tracking-wide leading-tight"
                  style={{
                    color: framePalette.subtitle,
                    fontSize: `${Math.max(
                      8,
                      Math.round(Math.min(padBottomPx * 0.22, artW * 0.018))
                    )}px`,
                    marginTop: dedicationTitle.trim() ? `${Math.max(1, Math.round(padBottomPx * 0.05))}px` : 0,
                  }}
                >
                  {dedicationSubtitle.trim()}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Inline metadata strip (non-studio standalone usage) */}
      {!compactHint && !showStageHeader && !isFullscreen && (
        <div
          className={`flex flex-wrap items-center justify-between gap-2 border-t px-4 py-2 text-xs ${
            isLightBg
              ? 'border-black/[0.08] text-neutral-600'
              : 'border-[#F6F3EE]/[0.08] text-[#9E9890]'
          }`}
        >
          <span>
            {isAnimating
              ? 'Phrases floating in from the front — click anywhere to finish'
              : 'Hover or tap any phrase to inspect, hear, or spotlight it'}
          </span>
          <span className="font-mono-tabular shrink-0">
            {model.languagesUsed.length} languages · {model.cells.length.toLocaleString()} phrases
          </span>
        </div>
      )}

      {/* Full-viewport flight canvas */}
      {isFullscreen && isAnimating && (
        <canvas
          ref={flyCanvasRef}
          onClick={handleClick}
          aria-hidden="true"
          className={`fixed inset-0 z-[55] h-full w-full cursor-pointer transition-opacity duration-[260ms] ease-out ${
            isFadingFly ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        />
      )}

      {isFullscreen && (
        <p
          className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-[60] text-center text-xs whitespace-nowrap ${
            isLightBg ? 'text-neutral-600' : 'text-[#8E8880]'
          }`}
        >
          {isAnimating
            ? 'Words floating in from the front · Click to finish'
            : zoom > 1.001
            ? 'Drag to pan · Scroll to zoom · Press ESC to exit'
            : 'Scroll to zoom · Tap any phrase to hear & spotlight · ESC to exit'}
        </p>
      )}

      {/* Museum placard tooltip with Pronunciation Audio & Language Spotlight */}
      {tooltip && (
        <div
          role="status"
          aria-live="polite"
          style={getTooltipStyle(tooltip)}
          className={`fixed z-[70] animate-tooltip-enter rounded-lg border border-[#F6F3EE]/15 bg-[#101013]/96 p-4 text-[#F6F3EE] shadow-2xl shadow-black/75 ${
            tooltip.pinned ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-[#FB7185]">
                {tooltip.cell.language.region} · {tooltip.cell.language.script}
              </p>
              <h4 className="font-display mt-0.5 text-xl font-medium leading-tight text-white">
                {tooltip.cell.language.name}
                <span className="ml-2 font-sans text-xs font-normal text-[#9E9890]">
                  {tooltip.cell.language.nativeName}
                </span>
              </h4>
            </div>
            {tooltip.pinned && (
              <button
                type="button"
                aria-label="Close translation card"
                onClick={() => {
                  hoveredCellIdRef.current = null;
                  stopSpeaking();
                  setSpeakingLangId(null);
                  setSpeechUnavailable(false);
                  drawOverlay(null, spotlightLangId);
                  setTooltip(null);
                }}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[#9E9890] hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <p
            dir={tooltip.cell.language.dir}
            className="font-multilingual mt-2.5 text-[22px] font-semibold leading-snug text-white"
          >
            {tooltip.cell.language.phrase}
          </p>

          <div className="mt-3 space-y-1.5 border-t border-[#F6F3EE]/10 pt-2.5 text-xs">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[#8E8880]">
                {tooltip.cell.language.id === 'custom-dedication' ? 'Type' : 'Meaning'}
              </span>
              <span className="font-medium text-[#F6F3EE]">
                {tooltip.cell.language.id === 'custom-dedication' ? 'Personal dedication' : 'I Love You'}
              </span>
            </div>
            {tooltip.cell.language.id !== 'custom-dedication' && (
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[#8E8880]">Pronunciation</span>
                <span className="text-right font-medium text-[#E8E4DC]">
                  {tooltip.cell.language.pronunciation}
                </span>
              </div>
            )}
            {tooltip.cell.language.dir === 'rtl' && (
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[#8E8880]">Direction</span>
                <span className="font-mono-tabular text-[#D6D1C8]">Right to Left (RTL)</span>
              </div>
            )}
            {tooltip.cell.language.note && (
              <p className="pt-1 text-[11px] leading-relaxed text-[#9E9890]">
                {tooltip.cell.language.note}
              </p>
            )}
          </div>

          {tooltip.pinned ? (
            <div className="mt-3 space-y-1.5 border-t border-[#F6F3EE]/10 pt-2.5">
              <div className="flex items-center gap-2">
                {isSpeechSupported() && (
                  <button
                    type="button"
                    onClick={() => handleToggleSpeak(tooltip.cell)}
                    className={`inline-flex min-h-[34px] flex-1 items-center justify-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors ${
                      speakingLangId === tooltip.cell.language.id
                        ? 'border-[#E11D48] bg-[#E11D48] text-white'
                        : 'border-[#F6F3EE]/15 bg-white/[0.05] text-[#F6F3EE] hover:bg-white/[0.1]'
                    }`}
                  >
                    {speakingLangId === tooltip.cell.language.id ? (
                      <>
                        <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                        <span>Stop</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Listen</span>
                      </>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleToggleSpotlight(tooltip.cell.language.id)}
                  className={`inline-flex min-h-[34px] flex-1 items-center justify-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors ${
                    spotlightLangId === tooltip.cell.language.id
                      ? 'border-[#E11D48] bg-[#E11D48]/20 text-[#FECDD3]'
                      : 'border-[#F6F3EE]/15 bg-white/[0.05] text-[#F6F3EE] hover:bg-white/[0.1]'
                  }`}
                >
                  <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="font-mono-tabular">
                    {spotlightLangId === tooltip.cell.language.id
                      ? 'Clear'
                      : `Spotlight (${languageCounts.get(tooltip.cell.language.id) ?? 1})`}
                  </span>
                </button>
              </div>
              {speechUnavailable && (
                <p className="text-[10px] text-[#9E9890]">
                  Audio pronunciation isn’t available for this voice in your browser.
                </p>
              )}
            </div>
          ) : (
            <p className="mt-2.5 border-t border-[#F6F3EE]/10 pt-2 text-[10px] text-[#8E8880]">
              Click phrase to hear audio & spotlight all matches
            </p>
          )}
        </div>
      )}
    </div>
  );

  // Keep portraitSurface permanently at the exact same tree position so entering/exiting fullscreen never remounts <canvas>
  return (
    <div className="contents">
      {isFullscreen && (
        <div
          className={`flex w-full items-center justify-center rounded-md border border-[#F6F3EE]/[0.08] ${bgSurfaceClass} text-xs text-[#8E8880]`}
          style={
            fitParentHeight
              ? { height: '100%' }
              : { aspectRatio: `${model.width} / ${model.height}` }
          }
        >
          Viewing in full screen
        </div>
      )}
      {portraitSurface}
    </div>
  );
}
