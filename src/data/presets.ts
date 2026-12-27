import { PortraitSettings } from '../utils/portraitEngine';

export interface StylePreset {
  id: string;
  label: string;
  description: string;
  swatch: string;
  patch: Partial<PortraitSettings>;
}

export const STYLE_PRESETS: StylePreset[] = [
  {
    id: 'gallery',
    label: 'Gallery',
    description: 'True photo color on obsidian',
    swatch: 'linear-gradient(135deg, #070708 15%, #F59E0B 55%, #FDA4AF 100%)',
    patch: {
      colorMode: 'original',
      background: 'black',
      density: 'high',
      textSize: 'medium',
      contrast: 1.25,
      brightness: 0.06,
      saturation: 1.0,
      invertTone: false,
      boldness: 0,
    },
  },
  {
    id: 'noir',
    label: 'Noir B&W',
    description: 'Crisp silver-gelatin monochrome',
    swatch: 'linear-gradient(135deg, #070708 20%, #71717A 60%, #FAFAFA 100%)',
    patch: {
      colorMode: 'white',
      background: 'black',
      density: 'high',
      textSize: 'medium',
      contrast: 1.4,
      brightness: 0.04,
      saturation: 0,
      invertTone: false,
      boldness: 100,
    },
  },
  {
    id: 'rose',
    label: 'Rose Velvet',
    description: 'Warm crimson to blush tones',
    swatch: 'linear-gradient(135deg, #4C0519 10%, #E11D48 58%, #FECDD3 100%)',
    patch: {
      colorMode: 'romantic',
      background: 'black',
      density: 'high',
      textSize: 'medium',
      contrast: 1.3,
      brightness: 0.05,
      saturation: 1.15,
      invertTone: false,
      boldness: 0,
    },
  },
  {
    id: 'ivory',
    label: 'Ivory Print',
    description: 'Dark ink on warm paper',
    swatch: 'linear-gradient(135deg, #FAF8F4 20%, #A8A29E 68%, #18181B 100%)',
    patch: {
      colorMode: 'black',
      background: 'white',
      density: 'high',
      textSize: 'medium',
      contrast: 1.3,
      brightness: 0.02,
      saturation: 0,
      invertTone: false,
      boldness: 100,
    },
  },
  {
    id: 'spectrum',
    label: 'Spectrum',
    description: 'Vivid chromatic gradient',
    swatch: 'linear-gradient(135deg, #F43F5E, #F59E0B, #10B981, #38BDF8)',
    patch: {
      colorMode: 'rainbow',
      background: 'black',
      density: 'high',
      textSize: 'medium',
      contrast: 1.25,
      brightness: 0.06,
      saturation: 1.2,
      invertTone: false,
      boldness: 100,
    },
  },
  {
    id: 'gold',
    label: 'Gold Leaf',
    description: 'Champagne gilt on deep matte',
    swatch: 'linear-gradient(135deg, #1C1917 15%, #B45309 55%, #FDE68A 100%)',
    patch: {
      colorMode: 'custom',
      customColor: '#EAB308',
      background: 'black',
      density: 'ultra',
      textSize: 'small',
      contrast: 1.35,
      brightness: 0.05,
      saturation: 1.0,
      invertTone: false,
      boldness: 100,
    },
  },
];

export interface SavedPortraitSnapshot {
  id: string;
  name: string;
  createdAt: number;
  photoSrc: string;
  photoName: string;
  photoWidth: number;
  photoHeight: number;
  thumbnail: string;
  settings: PortraitSettings;
  languageCount: number;
  cellCount: number;
}

const STORAGE_KEY = 'multilingual_love_saved_v1';
const MAX_SAVED = 12;

export function loadSavedSnapshots(): SavedPortraitSnapshot[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function persistSavedSnapshots(items: SavedPortraitSnapshot[]): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, MAX_SAVED)));
    return true;
  } catch {
    // Gracefully handle quota exceeded (e.g., trim oldest items and retry once)
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, 6)));
      return true;
    } catch {
      return false;
    }
  }
}

export function makeSettingsKey(s: PortraitSettings): string {
  return JSON.stringify({
    d: s.density,
    r: s.region,
    cIds: s.region === 'Custom' ? [...s.customLanguageIds].sort() : [],
    cm: s.colorMode,
    cc: s.customColor,
    ts: s.textSize,
    bg: s.background,
    ar: s.arrangement,
    ct: s.contrast,
    br: s.brightness,
    sat: s.saturation,
    inv: s.invertTone,
    b: s.boldness,
    cp: s.customPhrase.trim(),
    cpm: s.customPhraseMode ?? 'featured',
  });
}
