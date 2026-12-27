import { LOVE_LANGUAGES, LoveLanguage, LanguageRegion } from '../data/languages';

export type DensityLevel = 'low' | 'medium' | 'high' | 'ultra';
export type ColorMode = 'original' | 'white' | 'black' | 'rainbow' | 'romantic' | 'custom';
export type TextSizeLevel = 'small' | 'medium' | 'large';
export type BackgroundMode = 'black' | 'white' | 'transparent';
export type ArrangementMode = 'horizontal' | 'mosaic' | 'mixed';
export type FrameStyle = 'none' | 'hairline' | 'mat' | 'polaroid';
export type FrameColor = 'obsidian' | 'ivory' | 'charcoal';
export type CustomPhraseMode = 'blend' | 'featured' | 'only';

export interface PortraitSettings {
  density: DensityLevel;
  region: 'All' | LanguageRegion | 'Custom';
  customLanguageIds: string[];
  colorMode: ColorMode;
  customColor: string;
  textSize: TextSizeLevel;
  background: BackgroundMode;
  arrangement: ArrangementMode;
  contrast: number; // 0.8 to 1.8
  brightness: number; // -0.25 to 0.25
  saturation: number; // 0 (B&W) to 1.8 (vivid)
  invertTone: boolean;
  boldness: number; // -100 to +200 font weight shift
  customPhrase: string; // Optional personal dedication woven into portrait
  customPhraseMode: CustomPhraseMode; // How prominently to weave the personal phrase
  frameStyle: FrameStyle;
  frameColor: FrameColor;
  dedicationTitle: string;
  dedicationSubtitle: string;
}

export interface PortraitCell {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  row: number;
  language: LoveLanguage;
  luminance: number;
  r: number;
  g: number;
  b: number;
  fontSize: number;
  fontWeight: number;
  fillStyle: string;
  opacity: number;
}

export interface PortraitModel {
  width: number;
  height: number;
  aspectRatio: number;
  sourceImage: HTMLImageElement;
  cells: PortraitCell[];
  rowBuckets: Array<{ y0: number; y1: number; cells: PortraitCell[] }>;
  languagesUsed: LoveLanguage[];
  settings: PortraitSettings;
  fontFamily: string;
}

export const DEFAULT_SETTINGS: PortraitSettings = {
  density: 'ultra',
  region: 'All',
  customLanguageIds: [
    'en', 'hi', 'es', 'fr', 'ja', 'ko', 'zh-cn', 'ar', 'it', 'de',
    'pt', 'ru', 'bn', 'pa', 'ur', 'tr', 'el', 'th',
  ],
  colorMode: 'original',
  customColor: '#F43F5E',
  textSize: 'small',
  background: 'black',
  arrangement: 'mixed',
  contrast: 1.25,
  brightness: 0.06,
  saturation: 1.0,
  invertTone: false,
  boldness: 0,
  customPhrase: '',
  customPhraseMode: 'featured',
  frameStyle: 'none',
  frameColor: 'obsidian',
  dedicationTitle: '',
  dedicationSubtitle: '',
};

const FONT_STACK =
  '"Plus Jakarta Sans", "Noto Sans Devanagari", "Noto Sans Arabic", "Noto Sans Bengali", "Noto Sans Gujarati", "Noto Sans Gurmukhi", "Noto Sans Kannada", "Noto Sans Malayalam", "Noto Sans Tamil", "Noto Sans Telugu", "Noto Sans Sinhala", "Noto Sans Thai", "Noto Sans Khmer", "Noto Sans JP", "Noto Sans KR", "Noto Sans SC", "Noto Sans Hebrew", "Noto Sans Georgian", "Noto Sans Ethiopic", system-ui, sans-serif';

// Tight, gallery-grade typographic densities so the face/subject looks razor sharp
const DENSITY_CONFIG: Record<DensityLevel, { baseWidth: number; rowPx: number; gapX: number; fontRatio: number }> = {
  low: { baseWidth: 1000, rowPx: 15, gapX: 3.5, fontRatio: 0.88 },
  medium: { baseWidth: 1120, rowPx: 11.5, gapX: 2.6, fontRatio: 0.9 },
  high: { baseWidth: 1240, rowPx: 8.8, gapX: 2.0, fontRatio: 0.92 },
  ultra: { baseWidth: 1360, rowPx: 6.8, gapX: 1.4, fontRatio: 0.94 },
};

const TEXT_SIZE_MULTIPLIER: Record<TextSizeLevel, number> = {
  small: 0.84,
  medium: 1.0,
  large: 1.2,
};

function createSeededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getActiveLanguages(settings: PortraitSettings): LoveLanguage[] {
  if (settings.region === 'All') return LOVE_LANGUAGES;
  if (settings.region === 'Custom') {
    const selected = LOVE_LANGUAGES.filter((l) => settings.customLanguageIds.includes(l.id));
    return selected.length > 0 ? selected : LOVE_LANGUAGES.slice(0, 12);
  }
  const byRegion = LOVE_LANGUAGES.filter((l) => l.region === settings.region);
  return byRegion.length > 0 ? byRegion : LOVE_LANGUAGES;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function adjustChannel(raw: number, contrast: number, brightness: number): number {
  // Subtle gamma lift prevents dark skin/hair tones from collapsing into black voids
  const lifted = Math.pow(clamp(raw, 0, 1), 0.92);
  return clamp((lifted - 0.5) * contrast + 0.5 + brightness, 0, 1);
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 244, g: 63, b: 94 };
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function hslToRgb(h: number, s: number, l: number): { r: number; g: number; b: number } {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r1 = 0, g1 = 0, b1 = 0;
  if (h < 60) [r1, g1, b1] = [c, x, 0];
  else if (h < 120) [r1, g1, b1] = [x, c, 0];
  else if (h < 180) [r1, g1, b1] = [0, c, x];
  else if (h < 240) [r1, g1, b1] = [0, x, c];
  else if (h < 300) [r1, g1, b1] = [x, 0, c];
  else [r1, g1, b1] = [c, 0, x];
  return {
    r: Math.round((r1 + m) * 255),
    g: Math.round((g1 + m) * 255),
    b: Math.round((b1 + m) * 255),
  };
}

function computeCellFallbackColor(
  r: number,
  g: number,
  b: number,
  luminance: number,
  xNorm: number,
  yNorm: number,
  settings: PortraitSettings
): { fill: string; opacity: number } {
  const isLightBg = settings.background === 'white';
  const intensity = isLightBg ? 1 - luminance : luminance;
  const opacity = clamp(0.14 + intensity * 0.86, 0.14, 1);

  if (settings.colorMode === 'white') {
    const shade = Math.round(140 + intensity * 115);
    return { fill: `rgb(${shade},${shade},${shade})`, opacity };
  }
  if (settings.colorMode === 'black') {
    const shade = Math.round(14 + (1 - intensity) * 75);
    return { fill: `rgb(${shade},${shade},${shade})`, opacity };
  }
  if (settings.colorMode === 'romantic') {
    const hue = (340 + xNorm * 22 - yNorm * 10 + 360) % 360;
    const rgb = hslToRgb(hue, 0.78, isLightBg ? 0.65 - intensity * 0.42 : 0.34 + intensity * 0.52);
    return { fill: `rgb(${rgb.r},${rgb.g},${rgb.b})`, opacity };
  }
  if (settings.colorMode === 'rainbow') {
    const hue = (xNorm * 290 + yNorm * 90) % 360;
    const rgb = hslToRgb(hue, 0.86, isLightBg ? 0.58 - intensity * 0.28 : 0.4 + intensity * 0.42);
    return { fill: `rgb(${rgb.r},${rgb.g},${rgb.b})`, opacity };
  }
  if (settings.colorMode === 'custom') {
    const base = hexToRgb(settings.customColor);
    const factor = isLightBg ? clamp(1.12 - intensity * 0.62, 0.35, 1.0) : clamp(0.45 + intensity * 0.88, 0.4, 1.25);
    return {
      fill: `rgb(${clamp(Math.round(base.r * factor), 0, 255)},${clamp(Math.round(base.g * factor), 0, 255)},${clamp(Math.round(base.b * factor), 0, 255)})`,
      opacity,
    };
  }
  return { fill: `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`, opacity };
}

export function loadImageFromSrc(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (/^https?:\/\//i.test(src)) {
      img.crossOrigin = 'anonymous';
    }
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(new Error('Could not load image file. Please try another JPG, PNG, or WEBP photograph.'));
    img.src = src;
  });
}

/**
 * Generates a pixel-accurate photographic color mask canvas for `source-in` text compositing.
 * Every single letter pixel inherits exact facial detail (eyes, eyelashes, lips, hair) from the photo!
 */
function buildPhotographicMaskCanvas(
  model: PortraitModel,
  scale: number
): HTMLCanvasElement {
  const targetW = Math.round(model.width * scale);
  const targetH = Math.round(model.height * scale);
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = targetW;
  maskCanvas.height = targetH;
  const mctx = maskCanvas.getContext('2d', { willReadFrequently: true });
  if (!mctx) return maskCanvas;

  // Draw source photo at full crisp target size (zero stretching, exact aspect ratio)
  mctx.drawImage(model.sourceImage, 0, 0, targetW, targetH);

  const imgData = mctx.getImageData(0, 0, targetW, targetH);
  const data = imgData.data;
  const { contrast, brightness, colorMode, background, customColor, saturation = 1, invertTone = false } = model.settings;
  const isLightBg = background === 'white';
  const customRgb = colorMode === 'custom' ? hexToRgb(customColor) : null;

  for (let y = 0; y < targetH; y++) {
    const yNorm = y / targetH;
    for (let x = 0; x < targetW; x++) {
      const idx = (y * targetW + x) * 4;
      const a = data[idx + 3] / 255;
      const bgFill = isLightBg ? 255 : 0;

      let r0 = (data[idx] * a + bgFill * (1 - a)) / 255;
      let g0 = (data[idx + 1] * a + bgFill * (1 - a)) / 255;
      let b0 = (data[idx + 2] * a + bgFill * (1 - a)) / 255;

      if (invertTone) {
        r0 = 1 - r0;
        g0 = 1 - g0;
        b0 = 1 - b0;
      }

      const rawLum = 0.299 * r0 + 0.587 * g0 + 0.114 * b0;
      if (saturation !== 1) {
        r0 = clamp(rawLum + (r0 - rawLum) * saturation, 0, 1);
        g0 = clamp(rawLum + (g0 - rawLum) * saturation, 0, 1);
        b0 = clamp(rawLum + (b0 - rawLum) * saturation, 0, 1);
      }

      const lum = adjustChannel(rawLum, contrast, brightness);
      const intensity = isLightBg ? 1 - lum : lum;

      if (colorMode === 'original') {
        const cr = adjustChannel(r0, contrast, brightness);
        const cg = adjustChannel(g0, contrast, brightness);
        const cb = adjustChannel(b0, contrast, brightness);
        if (isLightBg) {
          data[idx] = Math.round(cr * 235);
          data[idx + 1] = Math.round(cg * 235);
          data[idx + 2] = Math.round(cb * 235);
          data[idx + 3] = Math.round(clamp(0.18 + Math.pow(1 - lum, 0.85) * 0.82, 0, 1) * 255);
        } else {
          const boost = 1 + 0.25 * intensity;
          data[idx] = Math.round(clamp(cr * boost + 0.04, 0, 1) * 255);
          data[idx + 1] = Math.round(clamp(cg * boost + 0.04, 0, 1) * 255);
          data[idx + 2] = Math.round(clamp(cb * boost + 0.04, 0, 1) * 255);
          data[idx + 3] = Math.round(clamp(0.08 + Math.pow(lum, 0.9) * 0.92, 0, 1) * 255);
        }
      } else if (colorMode === 'white') {
        const shade = Math.round(clamp(isLightBg ? 0.45 + (1 - intensity) * 0.45 : 0.25 + lum * 0.75, 0, 1) * 255);
        data[idx] = shade;
        data[idx + 1] = shade;
        data[idx + 2] = shade;
        data[idx + 3] = Math.round(clamp(0.08 + Math.pow(intensity, 0.88) * 0.92, 0, 1) * 255);
      } else if (colorMode === 'black') {
        const shade = Math.round(clamp(isLightBg ? 0.05 + (1 - intensity) * 0.35 : 0.65 + intensity * 0.3, 0, 1) * 255);
        data[idx] = shade;
        data[idx + 1] = shade;
        data[idx + 2] = shade;
        data[idx + 3] = Math.round(clamp(0.09 + Math.pow(intensity, 0.85) * 0.91, 0, 1) * 255);
      } else if (colorMode === 'romantic') {
        // Editorial gallery rose gradient: deep velvet wine -> crimson rose -> luminous blush pearl
        const xNorm = x / targetW;
        const hue = (340 + xNorm * 20 - yNorm * 8 + 360) % 360;
        const light = isLightBg
          ? clamp(0.72 - intensity * 0.5, 0.16, 0.72)
          : clamp(0.24 + lum * 0.68, 0.22, 0.94);
        const sat = isLightBg ? 0.72 : clamp(0.84 - Math.pow(lum, 3) * 0.38, 0.42, 0.88);
        const rgb = hslToRgb(hue, sat, light);
        data[idx] = rgb.r;
        data[idx + 1] = rgb.g;
        data[idx + 2] = rgb.b;
        data[idx + 3] = Math.round(clamp(0.08 + Math.pow(intensity, 0.85) * 0.92, 0, 1) * 255);
      } else if (colorMode === 'rainbow') {
        const xNorm = x / targetW;
        const hue = (xNorm * 290 + yNorm * 90) % 360;
        const light = isLightBg
          ? clamp(0.62 - intensity * 0.38, 0.18, 0.62)
          : clamp(0.28 + lum * 0.58, 0.24, 0.88);
        const rgb = hslToRgb(hue, 0.84, light);
        data[idx] = rgb.r;
        data[idx + 1] = rgb.g;
        data[idx + 2] = rgb.b;
        data[idx + 3] = Math.round(clamp(0.09 + Math.pow(intensity, 0.86) * 0.91, 0, 1) * 255);
      } else if (customRgb) {
        const mult = isLightBg ? clamp(1.12 - intensity * 0.78, 0.22, 1.0) : clamp(0.35 + lum * 0.95, 0.3, 1.3);
        data[idx] = Math.round(clamp((customRgb.r / 255) * mult + (lum > 0.82 && !isLightBg ? 0.18 : 0), 0, 1) * 255);
        data[idx + 1] = Math.round(clamp((customRgb.g / 255) * mult + (lum > 0.82 && !isLightBg ? 0.18 : 0), 0, 1) * 255);
        data[idx + 2] = Math.round(clamp((customRgb.b / 255) * mult + (lum > 0.82 && !isLightBg ? 0.18 : 0), 0, 1) * 255);
        data[idx + 3] = Math.round(clamp(0.08 + Math.pow(intensity, 0.86) * 0.92, 0, 1) * 255);
      }
    }
  }

  mctx.putImageData(imgData, 0, 0);
  return maskCanvas;
}

/**
 * Core browser-based image analyzer and multilingual phrase packer.
 * Always preserves exact original image proportions.
 */
export async function generatePortraitModel(
  image: HTMLImageElement,
  settings: PortraitSettings,
  onProgress?: (progress: number, status: string) => void
): Promise<PortraitModel> {
  onProgress?.(12, 'Analyzing your photograph...');
  await new Promise((r) => setTimeout(r, 25));

  const densityCfg = DENSITY_CONFIG[settings.density];
  const sizeMult = TEXT_SIZE_MULTIPLIER[settings.textSize];
  const naturalW = image.naturalWidth || image.width || 800;
  const naturalH = image.naturalHeight || image.height || 1000;
  const aspectRatio = naturalW / naturalH;

  // Always scale BOTH axes proportionally to preserve EXACT source photo aspect ratio
  let width = densityCfg.baseWidth;
  let height = Math.round(width / aspectRatio);
  const maxHeight = 1650;
  if (height > maxHeight) {
    height = maxHeight;
    width = Math.round(height * aspectRatio);
  }
  const minHeight = 260;
  if (height < minHeight && aspectRatio > 0) {
    height = minHeight;
    width = Math.min(1800, Math.round(height * aspectRatio));
  }

  // Sample average luminance/RGB per phrase (used for font weight variation & SVG fallback export)
  const sampleMax = 240;
  const sampleW = aspectRatio >= 1 ? sampleMax : Math.max(80, Math.round(sampleMax * aspectRatio));
  const sampleH = aspectRatio >= 1 ? Math.max(80, Math.round(sampleMax / aspectRatio)) : sampleMax;
  const sampleCanvas = document.createElement('canvas');
  sampleCanvas.width = sampleW;
  sampleCanvas.height = sampleH;
  const sampleCtx = sampleCanvas.getContext('2d', { willReadFrequently: true });
  if (!sampleCtx) throw new Error('Canvas 2D context is not available.');
  sampleCtx.drawImage(image, 0, 0, sampleW, sampleH);
  const imageData = sampleCtx.getImageData(0, 0, sampleW, sampleH).data;

  const sampleRegion = (x0: number, y0: number, x1: number, y1: number) => {
    const sx0 = clamp(Math.floor((x0 / width) * sampleW), 0, sampleW - 1);
    const sx1 = clamp(Math.ceil((x1 / width) * sampleW), sx0 + 1, sampleW);
    const sy0 = clamp(Math.floor((y0 / height) * sampleH), 0, sampleH - 1);
    const sy1 = clamp(Math.ceil((y1 / height) * sampleH), sy0 + 1, sampleH);
    let tr = 0, tg = 0, tb = 0, count = 0;
    for (let py = sy0; py < sy1; py++) {
      for (let px = sx0; px < sx1; px++) {
        const idx = (py * sampleW + px) * 4;
        tr += imageData[idx];
        tg += imageData[idx + 1];
        tb += imageData[idx + 2];
        count++;
      }
    }
    let r = count > 0 ? tr / count : 0;
    let g = count > 0 ? tg / count : 0;
    let b = count > 0 ? tb / count : 0;

    if (settings.invertTone) {
      r = 255 - r;
      g = 255 - g;
      b = 255 - b;
    }

    const rawLum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    const sat = settings.saturation ?? 1;
    if (sat !== 1) {
      const lum255 = rawLum * 255;
      r = clamp(lum255 + (r - lum255) * sat, 0, 255);
      g = clamp(lum255 + (g - lum255) * sat, 0, 255);
      b = clamp(lum255 + (b - lum255) * sat, 0, 255);
    }

    return { r, g, b, l: adjustChannel(rawLum, settings.contrast, settings.brightness) };
  };

  onProgress?.(38, 'Preparing the languages...');
  await new Promise((r) => setTimeout(r, 25));

  const activeLanguages = getActiveLanguages(settings);
  const rand = createSeededRandom(20261224 + activeLanguages.length * 37);
  const shuffledPool = [...activeLanguages].sort(() => rand() - 0.5);
  const trimmedCustom = settings.customPhrase?.trim();
  const isCustomRtl = trimmedCustom
    ? /[\u0591-\u07FF\uFB1D-\uFDFD\uFE70-\uFEFC]/.test(trimmedCustom)
    : false;
  const customEntry: LoveLanguage | null = trimmedCustom
    ? {
        id: 'custom-dedication',
        name: 'Custom Dedication',
        nativeName: 'Personal Note',
        iso: isCustomRtl ? 'ar' : 'en',
        phrase: trimmedCustom,
        pronunciation: trimmedCustom,
        region: isCustomRtl ? 'Middle Eastern' : 'European',
        script: 'Custom',
        dir: isCustomRtl ? 'rtl' : 'ltr',
        note: 'Your personal dedication woven into the portrait.',
      }
    : null;
  const customPhraseMode: CustomPhraseMode = settings.customPhraseMode ?? 'featured';
  let poolIndex = 0;
  let pickCounter = 0;
  const customCadence = customPhraseMode === 'only' ? 1 : customPhraseMode === 'featured' ? 3 : 6;

  const pickLanguage = (maxChars?: number): LoveLanguage => {
    const slot = pickCounter++;
    if (customEntry) {
      if (customPhraseMode === 'only') return customEntry;
      if (slot % customCadence === 1) return customEntry;
    }
    if (maxChars && maxChars <= 10) {
      for (let tries = 0; tries < 24; tries++) {
        const cand = shuffledPool[(poolIndex + tries) % shuffledPool.length];
        if (cand.phrase.length <= maxChars) {
          poolIndex = (poolIndex + tries + 1) % shuffledPool.length;
          return cand;
        }
      }
    }
    const lang = shuffledPool[poolIndex];
    poolIndex = (poolIndex + 1) % shuffledPool.length;
    if (poolIndex === 0) {
      const shift = Math.floor(rand() * Math.max(1, shuffledPool.length - 1)) + 1;
      shuffledPool.push(...shuffledPool.splice(0, shift));
    }
    return lang;
  };

  const measureCanvas = document.createElement('canvas');
  const measureCtx = measureCanvas.getContext('2d')!;
  const widthCache = new Map<string, number>();
  const measurePhraseWidth = (phrase: string, fontSize: number, weight: number): number => {
    const key = `${phrase}|${fontSize.toFixed(1)}|${weight}`;
    const cached = widthCache.get(key);
    if (cached !== undefined) return cached;
    measureCtx.font = `${weight} ${fontSize}px ${FONT_STACK}`;
    const w = Math.max(fontSize * 1.4, measureCtx.measureText(phrase).width);
    widthCache.set(key, w);
    return w;
  };

  onProgress?.(62, 'Weaving multilingual portrait...');
  await new Promise((r) => setTimeout(r, 20));

  const baseRowHeight = Math.max(6.2, densityCfg.rowPx * sizeMult);
  const gapX = densityCfg.gapX;
  const cells: PortraitCell[] = [];
  const rowBuckets: Array<{ y0: number; y1: number; cells: PortraitCell[] }> = [];
  const usedMap = new Map<string, LoveLanguage>();
  let idCounter = 0;

  let y = 0;
  let rowIndex = 0;
  const totalRowsEstimate = Math.ceil(height / baseRowHeight);

  while (y < height) {
    const rowHeight =
      settings.arrangement === 'mixed'
        ? baseRowHeight * (rowIndex % 5 === 0 ? 1.24 : rowIndex % 3 === 0 ? 0.9 : 1.0)
        : baseRowHeight;

    if (y + rowHeight * 0.4 > height) break;

    const bucket: PortraitCell[] = [];
    let x = settings.arrangement === 'mosaic' && rowIndex % 2 === 1 ? baseRowHeight * 1.4 : 0;

    while (x < width) {
      const remaining = width - x;
      if (remaining < baseRowHeight * 1.2) break;

      const approxChars = remaining / (baseRowHeight * 0.52);
      const lang = pickLanguage(remaining < baseRowHeight * 8 ? Math.floor(approxChars) : undefined);
      const peek = sampleRegion(Math.max(0, x), y, Math.min(width, x + baseRowHeight * 4), y + rowHeight);
      const prominence = settings.background === 'white' ? 1 - peek.l : peek.l;

      const fontSize = Math.max(5.2, rowHeight * densityCfg.fontRatio);
      // Heavier weight in prominent facial highlights / shadows creates sculptural depth!
      const fontWeight = prominence > 0.36 ? 700 : 500;

      let phraseW = measurePhraseWidth(lang.phrase, fontSize, fontWeight);
      const isCustomCell = lang.id === 'custom-dedication';
      const maxPhraseW = isCustomCell
        ? width * (customPhraseMode === 'only' ? 0.3 : 0.24)
        : width * 0.14;
      let finalFontSize = fontSize;
      if (phraseW > maxPhraseW) {
        finalFontSize = Math.max(5.0, fontSize * (maxPhraseW / phraseW));
        phraseW = measurePhraseWidth(lang.phrase, finalFontSize, fontWeight);
      }

      const cellX = Math.max(0, x);
      const cellW = Math.min(phraseW, width - cellX);
      if (cellW < baseRowHeight * 0.9) {
        x += phraseW + gapX;
        continue;
      }

      const reg = sampleRegion(cellX, y, cellX + cellW, y + rowHeight);
      const { fill, opacity } = computeCellFallbackColor(
        reg.r,
        reg.g,
        reg.b,
        reg.l,
        (cellX + cellW / 2) / width,
        (y + rowHeight / 2) / height,
        settings
      );

      const cell: PortraitCell = {
        id: idCounter++,
        x: cellX,
        y,
        w: cellW,
        h: rowHeight,
        row: rowIndex,
        language: lang,
        luminance: reg.l,
        r: Math.round(reg.r),
        g: Math.round(reg.g),
        b: Math.round(reg.b),
        fontSize: finalFontSize,
        fontWeight,
        fillStyle: fill,
        opacity,
      };

      cells.push(cell);
      bucket.push(cell);
      usedMap.set(lang.id, lang);
      x += phraseW + gapX;
    }

    rowBuckets.push({ y0: y, y1: y + rowHeight, cells: bucket });
    y += rowHeight;
    rowIndex++;

    if (rowIndex % 24 === 0) {
      onProgress?.(
        Math.min(94, 62 + Math.round((rowIndex / Math.max(1, totalRowsEstimate)) * 32)),
        'Refining photographic detail...'
      );
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  onProgress?.(100, 'Complete');
  return {
    width,
    height,
    aspectRatio,
    sourceImage: image,
    cells,
    rowBuckets,
    languagesUsed: Array.from(usedMap.values()),
    settings: { ...settings },
    fontFamily: FONT_STACK,
  };
}

/**
 * Renders the multilingual portrait using true per-pixel photographic `source-in` text masking!
 * Every single letter pixel carries exact facial detail straight from the source photo.
 */
export function renderPortraitToCanvas(
  model: PortraitModel,
  canvas: HTMLCanvasElement,
  scale = 1,
  options?: { transparentBg?: boolean }
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const targetW = Math.round(model.width * scale);
  const targetH = Math.round(model.height * scale);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  // Step 1: Draw dense crisp white typography mask on a transparent layer
  const textCanvas = document.createElement('canvas');
  textCanvas.width = targetW;
  textCanvas.height = targetH;
  const tctx = textCanvas.getContext('2d');
  if (!tctx) return;

  tctx.scale(scale, scale);
  tctx.textAlign = 'center';
  tctx.textBaseline = 'middle';
  tctx.fillStyle = '#FFFFFF';

  // Group font changes to drastically reduce Canvas2D state thrashing
  let lastFont = '';
  let lastDir = '';
  const weightShift = model.settings.boldness || 0;
  for (let i = 0; i < model.cells.length; i++) {
    const cell = model.cells[i];
    const dir = cell.language.dir;
    if (dir !== lastDir) {
      tctx.direction = dir;
      lastDir = dir;
    }
    const adjustedWeight = Math.round(clamp(cell.fontWeight + weightShift, 400, 900) / 100) * 100;
    const fontStr = `${adjustedWeight} ${cell.fontSize.toFixed(1)}px ${model.fontFamily}`;
    if (fontStr !== lastFont) {
      tctx.font = fontStr;
      lastFont = fontStr;
    }
    tctx.fillText(cell.language.phrase, cell.x + cell.w / 2, cell.y + cell.h / 2, cell.w);
  }

  // Step 2: Clip the razor-sharp photographic color mask strictly INSIDE the letterforms!
  const photoMask = buildPhotographicMaskCanvas(model, scale);
  tctx.setTransform(1, 0, 0, 1, 0, 0);
  tctx.globalCompositeOperation = 'source-in';
  tctx.drawImage(photoMask, 0, 0);
  tctx.globalCompositeOperation = 'source-over';

  // Step 3: Paint final backdrop (if not exporting transparent sprite atlas) + composite text mask
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (options?.transparentBg || model.settings.background === 'transparent') {
    ctx.clearRect(0, 0, targetW, targetH);
  } else if (model.settings.background === 'white') {
    ctx.fillStyle = '#FAF8F4';
    ctx.fillRect(0, 0, targetW, targetH);
  } else {
    ctx.fillStyle = '#070708';
    ctx.fillRect(0, 0, targetW, targetH);
  }

  ctx.drawImage(textCanvas, 0, 0);

  // Subtle second pass on bright highlights for extra museum-print crispness (zero haze)
  if (model.settings.background === 'black') {
    ctx.globalAlpha = 0.22;
    ctx.drawImage(textCanvas, 0, 0);
    ctx.globalAlpha = 1;
  }
}

export interface FlyInTile {
  x: number;
  y: number;
  w: number;
  h: number;
  startZ: number; // Positive depth in front of the portrait plane (closer to camera)
  delay: number;
  duration: number;
  alpha: number;
  isHero: boolean;
}

export function buildFlyInTiles(
  model: PortraitModel,
  seed = 918273,
  maxTiles = 560
): FlyInTile[] {
  const rand = createSeededRandom(seed + model.cells.length * 17);
  const cx = model.width / 2;
  const cy = model.height / 2;
  const maxRadius = Math.hypot(cx, cy);
  const focalLength = Math.max(model.width, model.height) * 1.05;
  const cellsPerTile = Math.max(1, Math.ceil(model.cells.length / maxTiles));
  const tiles: FlyInTile[] = [];

  for (let b = 0; b < model.rowBuckets.length; b++) {
    const rowCells = model.rowBuckets[b].cells;
    for (let i = 0; i < rowCells.length; i += cellsPerTile) {
      const first = rowCells[i];
      const last = rowCells[Math.min(rowCells.length - 1, i + cellsPerTile - 1)];

      const x = first.x;
      const y = first.y;
      const w = last.x + last.w - first.x;
      const h = first.h;

      let maxOpacity = 0;
      for (let k = i; k < Math.min(rowCells.length, i + cellsPerTile); k++) {
        if (rowCells[k].opacity > maxOpacity) maxOpacity = rowCells[k].opacity;
      }
      if (maxOpacity < 0.04 && model.cells.length > 600) continue;

      const px = x + w / 2;
      const py = y + h / 2;
      const radNorm = Math.min(1, Math.hypot(px - cx, py - cy) / maxRadius);

      // Clean dramatic Z-depth right in front of the viewer
      const isHero = maxOpacity > 0.45 && rand() < 0.16;
      const startZ = isHero
        ? focalLength * (0.70 + rand() * 0.16)
        : focalLength * (0.34 + rand() * 0.34);

      tiles.push({
        x,
        y,
        w,
        h,
        startZ,
        delay: clamp(radNorm * 0.22 + rand() * 0.20, 0, 0.40),
        duration: clamp((isHero ? 0.50 : 0.42) + rand() * 0.06, 0.42, 0.56),
        alpha: maxOpacity,
        isHero,
      });
    }
  }
  return tiles;
}

function easeOutQuint(t: number): number {
  const inv = 1 - t;
  return 1 - inv * inv * inv * inv * inv;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

interface ProjectedTile {
  tile: FlyInTile;
  depth: number;
  sx: number;
  sy: number;
  persp: number;
  alpha: number;
}

const projectedBuffer: ProjectedTile[] = [];

export function renderPortraitFlyInFrame(
  model: PortraitModel,
  sourceCanvas: HTMLCanvasElement,
  targetCanvas: HTMLCanvasElement,
  sourceScale: number,
  targetScale: number,
  tiles: FlyInTile[],
  progress: number,
  viewport?: { width: number; height: number; offsetX: number; offsetY: number; drawScale: number }
) {
  const ctx = targetCanvas.getContext('2d', { alpha: model.settings.background === 'transparent' });
  if (!ctx) return;

  const logicalW = viewport ? viewport.width : model.width;
  const logicalH = viewport ? viewport.height : model.height;
  const targetW = Math.round(logicalW * targetScale);
  const targetH = Math.round(logicalH * targetScale);
  if (targetCanvas.width !== targetW || targetCanvas.height !== targetH) {
    targetCanvas.width = targetW;
    targetCanvas.height = targetH;
  }

  ctx.setTransform(targetScale, 0, 0, targetScale, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  if (model.settings.background === 'black') {
    ctx.fillStyle = viewport ? '#050506' : '#070708';
    ctx.fillRect(0, 0, logicalW, logicalH);
  } else if (model.settings.background === 'white') {
    ctx.fillStyle = '#FAF8F4';
    ctx.fillRect(0, 0, logicalW, logicalH);
  } else {
    ctx.clearRect(0, 0, logicalW, logicalH);
  }

  const baseScale = viewport ? targetScale * viewport.drawScale : targetScale;
  const baseTx = viewport ? targetScale * viewport.offsetX : 0;
  const baseTy = viewport ? targetScale * viewport.offsetY : 0;

  ctx.setTransform(baseScale, 0, 0, baseScale, baseTx, baseTy);

  // Final frame: single crisp 1:1 blit with zero seam or jump
  if (progress >= 1) {
    ctx.globalAlpha = 1;
    ctx.drawImage(sourceCanvas, 0, 0, model.width, model.height);
    return;
  }

  const invScale = viewport ? 1 / viewport.drawScale : 1;
  const minVisX = viewport ? -viewport.offsetX * invScale - 160 : -160;
  const maxVisX = viewport ? (logicalW - viewport.offsetX) * invScale + 160 : model.width + 160;
  const minVisY = viewport ? -viewport.offsetY * invScale - 160 : -160;
  const maxVisY = viewport ? (logicalH - viewport.offsetY) * invScale + 160 : model.height + 160;

  const cx = model.width / 2;
  const cy = model.height / 2;
  const focalLength = Math.max(model.width, model.height) * 1.05;

  // Clean straight-on camera pullback from close-up directly in front of the portrait (zero tilt/glow)
  const camSettle = easeInOutCubic(Math.min(1, progress / 0.96));
  const startCamDistFactor = viewport ? 0.56 : 0.68;
  const camZ = focalLength * (startCamDistFactor + (1 - startCamDistFactor) * camSettle);
  const minDepth = focalLength * 0.14;

  projectedBuffer.length = 0;

  for (let i = 0; i < tiles.length; i++) {
    const t = tiles[i];
    const rawLocal = (progress - t.delay) / t.duration;
    if (rawLocal <= 0) continue;

    const tileCx = t.x + t.w / 2;
    const tileCy = t.y + t.h / 2;

    const wx = tileCx - cx;
    const wy = tileCy - cy;
    let wz = 0;
    let alpha = 1;

    if (rawLocal < 1) {
      const eased = easeOutQuint(rawLocal);
      const inv = 1 - eased;
      // Straight Z-axis travel directly from in front of the viewer onto the canvas plane
      wz = t.startZ * inv;
      const fadeIn = clamp(rawLocal / 0.22, 0, 1);
      alpha = fadeIn * (0.78 + 0.22 * eased);
    }

    const depth = camZ - wz;
    if (depth < minDepth) continue;

    const persp = focalLength / depth;
    const sx = cx + wx * persp;
    const sy = cy + wy * persp;

    const halfW = (t.w * persp) / 2;
    const halfH = (t.h * persp) / 2;
    if (sx + halfW < minVisX || sx - halfW > maxVisX || sy + halfH < minVisY || sy - halfH > maxVisY) {
      continue;
    }

    const nearFade = depth < focalLength * 0.28 ? clamp((depth - minDepth) / (focalLength * 0.14), 0, 1) : 1;

    projectedBuffer.push({
      tile: t,
      depth,
      sx,
      sy,
      persp,
      alpha: alpha * nearFade,
    });
  }

  // Painter's algorithm: farthest-to-closest so closer foreground words pass cleanly in front
  projectedBuffer.sort((a, b) => b.depth - a.depth);

  for (let i = 0; i < projectedBuffer.length; i++) {
    const p = projectedBuffer[i];
    const t = p.tile;
    const drawW = t.w * p.persp;
    const drawH = t.h * p.persp;

    ctx.globalAlpha = p.alpha;
    ctx.drawImage(
      sourceCanvas,
      t.x * sourceScale,
      t.y * sourceScale,
      t.w * sourceScale,
      t.h * sourceScale,
      p.sx - drawW / 2,
      p.sy - drawH / 2,
      drawW,
      drawH
    );
  }

  ctx.globalAlpha = 1;
}

export function findCellAtPoint(model: PortraitModel, x: number, y: number): PortraitCell | null {
  if (x < 0 || y < 0 || x > model.width || y > model.height) return null;
  let lo = 0;
  let hi = model.rowBuckets.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const bucket = model.rowBuckets[mid];
    if (y < bucket.y0) hi = mid - 1;
    else if (y > bucket.y1) lo = mid + 1;
    else {
      for (let i = 0; i < bucket.cells.length; i++) {
        const c = bucket.cells[i];
        if (x >= c.x && x <= c.x + c.w) return c;
      }
      return null;
    }
  }
  return null;
}

export function exportPortraitToSVG(model: PortraitModel): string {
  const escapeXml = (str: string) =>
    str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const bgRect =
    model.settings.background === 'black'
      ? `<rect width="${model.width}" height="${model.height}" fill="#070708"/>`
      : model.settings.background === 'white'
      ? `<rect width="${model.width}" height="${model.height}" fill="#FAF8F4"/>`
      : '';

  const weightShift = model.settings.boldness || 0;
  const textElements = model.cells
    .map((cell) => {
      const cx = (cell.x + cell.w / 2).toFixed(1);
      const cy = (cell.y + cell.h / 2).toFixed(1);
      const adjustedWeight = Math.round(clamp(cell.fontWeight + weightShift, 400, 900) / 100) * 100;
      const dirAttr = cell.language.dir === 'rtl' ? ' direction="rtl" unicode-bidi="embed"' : '';
      return `<text x="${cx}" y="${cy}" font-size="${cell.fontSize.toFixed(1)}" font-weight="${adjustedWeight}" fill="${cell.fillStyle}" fill-opacity="${cell.opacity.toFixed(2)}" text-anchor="middle" dominant-baseline="central"${dirAttr}>${escapeXml(cell.language.phrase)}</text>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${model.width} ${model.height}" width="${model.width}" height="${model.height}">
  <style>text { font-family: ${model.fontFamily.replace(/"/g, "'")}; }</style>
  ${bgRect}
  ${textElements}
</svg>`;
}

export function getFramePalette(frameColor: FrameColor): { bg: string; border: string; title: string; subtitle: string } {
  if (frameColor === 'ivory') {
    return {
      bg: '#F7F3EC',
      border: 'rgba(18, 16, 14, 0.14)',
      title: '#1A1816',
      subtitle: '#6E6860',
    };
  }
  if (frameColor === 'charcoal') {
    return {
      bg: '#1A1718',
      border: 'rgba(246, 243, 238, 0.18)',
      title: '#F6F3EE',
      subtitle: '#B8AEB0',
    };
  }
  return {
    bg: '#09090B',
    border: 'rgba(246, 243, 238, 0.14)',
    title: '#F6F3EE',
    subtitle: '#9E9890',
  };
}

export interface FrameOverride {
  frameStyle: FrameStyle;
  frameColor: FrameColor;
  dedicationTitle: string;
  dedicationSubtitle: string;
}

export async function portraitToBlob(
  model: PortraitModel,
  scale = 1,
  frameOverride?: FrameOverride
): Promise<Blob> {
  const artworkCanvas = document.createElement('canvas');
  renderPortraitToCanvas(model, artworkCanvas, scale);

  const activeFrame = frameOverride ?? model.settings;
  const frameStyle = activeFrame.frameStyle ?? 'none';
  const title = activeFrame.dedicationTitle?.trim() ?? '';
  const subtitle = activeFrame.dedicationSubtitle?.trim() ?? '';
  const hasCaption = Boolean(title || subtitle);

  if (frameStyle === 'none' && !hasCaption) {
    return new Promise((resolve, reject) => {
      artworkCanvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Failed to create image blob.'));
        },
        'image/png',
        1.0
      );
    });
  }

  const palette = getFramePalette(activeFrame.frameColor ?? 'obsidian');
  const padSide =
    frameStyle === 'mat'
      ? Math.round(artworkCanvas.width * 0.085)
      : frameStyle === 'polaroid'
      ? Math.round(artworkCanvas.width * 0.055)
      : frameStyle === 'hairline'
      ? Math.round(artworkCanvas.width * 0.025)
      : 0;
  const padTop = padSide;
  const captionSpace =
    frameStyle === 'polaroid'
      ? Math.round(artworkCanvas.height * 0.15)
      : hasCaption || frameStyle === 'mat'
      ? Math.round(artworkCanvas.height * 0.105)
      : padSide;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = artworkCanvas.width + padSide * 2;
  outCanvas.height = artworkCanvas.height + padTop + Math.max(padSide, captionSpace);
  const ctx = outCanvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is not available.');

  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, outCanvas.width, outCanvas.height);

  if (frameStyle !== 'none') {
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = Math.max(1, Math.round(2 * scale));
    ctx.strokeRect(
      padSide - ctx.lineWidth,
      padTop - ctx.lineWidth,
      artworkCanvas.width + ctx.lineWidth * 2,
      artworkCanvas.height + ctx.lineWidth * 2
    );
  }

  ctx.drawImage(artworkCanvas, padSide, padTop);

  if (hasCaption) {
    const centerX = outCanvas.width / 2;
    const footerTop = padTop + artworkCanvas.height;
    const footerHeight = outCanvas.height - footerTop;
    const centerY = footerTop + footerHeight / 2;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const titleSize = Math.max(
      14,
      Math.round(Math.min(footerHeight * 0.4, artworkCanvas.width * 0.042))
    );
    const subSize = Math.max(
      10,
      Math.round(Math.min(footerHeight * 0.21, artworkCanvas.width * 0.018))
    );

    if (title && subtitle) {
      const gap = Math.max(4, Math.round(footerHeight * 0.08));
      const totalH = titleSize + gap + subSize;
      const startY = footerTop + (footerHeight - totalH) / 2;

      ctx.fillStyle = palette.title;
      ctx.font = `italic 500 ${titleSize}px "Cormorant Garamond", Georgia, serif`;
      ctx.fillText(title, centerX, startY + titleSize / 2, artworkCanvas.width * 0.92);

      ctx.fillStyle = palette.subtitle;
      ctx.font = `400 ${subSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.fillText(subtitle, centerX, startY + titleSize + gap + subSize / 2, artworkCanvas.width * 0.9);
    } else if (title) {
      ctx.fillStyle = palette.title;
      ctx.font = `italic 500 ${titleSize}px "Cormorant Garamond", Georgia, serif`;
      ctx.fillText(title, centerX, centerY, artworkCanvas.width * 0.92);
    } else {
      ctx.fillStyle = palette.subtitle;
      ctx.font = `400 ${subSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.fillText(subtitle, centerX, centerY, artworkCanvas.width * 0.9);
    }
  }

  return new Promise((resolve, reject) => {
    outCanvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to create image blob.'));
      },
      'image/png',
      1.0
    );
  });
}
