import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Search,
  Shuffle,
  Undo2,
  Redo2,
  RotateCcw,
  Volume2,
  Square,
  Crosshair,
  Bookmark,
  Trash2,
  FolderOpen,
  X,
} from 'lucide-react';
import {
  LOVE_LANGUAGES,
  LanguageRegion,
  SUPPORTED_LANGUAGE_COUNT,
} from '../data/languages';
import {
  PortraitModel,
  PortraitSettings,
  DensityLevel,
  ColorMode,
  TextSizeLevel,
  BackgroundMode,
  ArrangementMode,
  FrameStyle,
  FrameColor,
  CustomPhraseMode,
} from '../utils/portraitEngine';
import { STYLE_PRESETS, SavedPortraitSnapshot } from '../data/presets';
import { speakLovePhrase, stopSpeaking, isSpeechSupported } from '../utils/speech';

type InspectorTab = 'style' | 'languages' | 'frame' | 'saved';

interface CustomizationPanelProps {
  settings: PortraitSettings;
  onChange: (next: PortraitSettings) => void;
  onGenerate: () => void;
  disabled: boolean;
  isGenerating: boolean;
  hasGenerated: boolean;
  isDirty?: boolean;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
  onResetDefaults?: () => void;
  portraitModel?: PortraitModel | null;
  spotlightLangId?: string | null;
  onSpotlightChange?: (langId: string | null) => void;
  savedSnapshots: SavedPortraitSnapshot[];
  onSaveSnapshot: (name: string) => void;
  onLoadSnapshot: (snap: SavedPortraitSnapshot) => void;
  onDeleteSnapshot: (id: string) => void;
}

const DENSITY_OPTIONS: Array<{ id: DensityLevel; label: string }> = [
  { id: 'low', label: 'Low' },
  { id: 'medium', label: 'Medium' },
  { id: 'high', label: 'High' },
  { id: 'ultra', label: 'Ultra' },
];

const REGION_OPTIONS: Array<{ id: 'All' | LanguageRegion | 'Custom'; label: string }> = [
  { id: 'All', label: `All (${SUPPORTED_LANGUAGE_COUNT})` },
  { id: 'Asian', label: 'Asian' },
  { id: 'European', label: 'European' },
  { id: 'African', label: 'African' },
  { id: 'Middle Eastern', label: 'Middle Eastern' },
  { id: 'Americas', label: 'Americas' },
  { id: 'Oceanic', label: 'Oceanic' },
  { id: 'Custom', label: 'Custom' },
];

const COLOR_OPTIONS: Array<{ id: ColorMode; label: string; swatch: string }> = [
  { id: 'original', label: 'Original color', swatch: 'linear-gradient(135deg, #F59E0B, #EC4899, #38BDF8)' },
  { id: 'white', label: 'White text', swatch: '#F5F4F1' },
  { id: 'black', label: 'Black text', swatch: '#1F1F22' },
  { id: 'rainbow', label: 'Rainbow', swatch: 'linear-gradient(90deg, #F43F5E, #F59E0B, #10B981, #3B82F6, #A855F7)' },
  { id: 'romantic', label: 'Romantic rose', swatch: 'linear-gradient(135deg, #9F1239, #E11D48, #FDA4AF)' },
  { id: 'custom', label: 'Custom color', swatch: '' },
];

const TEXT_SIZE_OPTIONS: Array<{ id: TextSizeLevel; label: string }> = [
  { id: 'small', label: 'Small' },
  { id: 'medium', label: 'Medium' },
  { id: 'large', label: 'Large' },
];

const BG_OPTIONS: Array<{ id: BackgroundMode; label: string }> = [
  { id: 'black', label: 'Black' },
  { id: 'white', label: 'White' },
  { id: 'transparent', label: 'Transparent' },
];

const ARRANGEMENT_OPTIONS: Array<{ id: ArrangementMode; label: string }> = [
  { id: 'horizontal', label: 'Horizontal' },
  { id: 'mosaic', label: 'Mosaic' },
  { id: 'mixed', label: 'Mixed' },
];

const FRAME_STYLE_OPTIONS: Array<{ id: FrameStyle; label: string }> = [
  { id: 'none', label: 'None' },
  { id: 'hairline', label: 'Hairline' },
  { id: 'mat', label: 'Museum' },
  { id: 'polaroid', label: 'Polaroid' },
];

const FRAME_COLOR_OPTIONS: Array<{ id: FrameColor; label: string; swatch: string }> = [
  { id: 'obsidian', label: 'Obsidian', swatch: '#09090B' },
  { id: 'ivory', label: 'Ivory', swatch: '#F7F3EC' },
  { id: 'charcoal', label: 'Charcoal', swatch: '#221C1D' },
];

const TABS: Array<{ id: InspectorTab; label: string }> = [
  { id: 'style', label: 'Style' },
  { id: 'languages', label: 'Languages' },
  { id: 'frame', label: 'Frame' },
  { id: 'saved', label: 'Saved' },
];

export function CustomizationPanel({
  settings,
  onChange,
  onGenerate,
  disabled,
  isGenerating,
  hasGenerated,
  isDirty = false,
  canUndo = false,
  canRedo = false,
  onUndo,
  onRedo,
  onResetDefaults,
  portraitModel,
  spotlightLangId,
  onSpotlightChange,
  savedSnapshots,
  onSaveSnapshot,
  onLoadSnapshot,
  onDeleteSnapshot,
}: CustomizationPanelProps) {
  const [activeTab, setActiveTab] = useState<InspectorTab>('style');
  const [langSearch, setLangSearch] = useState('');
  const [usedSearch, setUsedSearch] = useState('');
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [snapshotName, setSnapshotName] = useState('');

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  useEffect(() => {
    if (activeTab !== 'languages' && speakingId) {
      stopSpeaking();
      setSpeakingId(null);
    }
  }, [activeTab, speakingId]);

  const update = <K extends keyof PortraitSettings>(key: K, value: PortraitSettings[K]) => {
    onChange({ ...settings, [key]: value });
  };

  const handleRandomize = () => {
    const preset = STYLE_PRESETS[Math.floor(Math.random() * STYLE_PRESETS.length)];
    const arrangements: ArrangementMode[] = ['horizontal', 'mosaic', 'mixed'];
    const arr = arrangements[Math.floor(Math.random() * arrangements.length)];
    onChange({
      ...settings,
      ...preset.patch,
      arrangement: arr,
    });
  };

  const filteredCustomLanguages = useMemo(() => {
    const q = langSearch.trim().toLowerCase();
    if (!q) return LOVE_LANGUAGES;
    return LOVE_LANGUAGES.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.nativeName.toLowerCase().includes(q) ||
        l.phrase.toLowerCase().includes(q) ||
        l.region.toLowerCase().includes(q)
    );
  }, [langSearch]);

  const portraitLanguageStats = useMemo(() => {
    if (!portraitModel) return [];
    const counts = new Map<string, number>();
    for (let i = 0; i < portraitModel.cells.length; i++) {
      const id = portraitModel.cells[i].language.id;
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    const q = usedSearch.trim().toLowerCase();
    return portraitModel.languagesUsed
      .map((lang) => ({ lang, count: counts.get(lang.id) ?? 0 }))
      .filter((item) => {
        if (!q) return true;
        return (
          item.lang.name.toLowerCase().includes(q) ||
          item.lang.phrase.toLowerCase().includes(q) ||
          item.lang.region.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.count - a.count);
  }, [portraitModel, usedSearch]);

  const toggleCustomLanguage = (id: string) => {
    const exists = settings.customLanguageIds.includes(id);
    const nextIds = exists
      ? settings.customLanguageIds.filter((x) => x !== id)
      : [...settings.customLanguageIds, id];
    update('customLanguageIds', nextIds);
  };

  const handleSave = () => {
    if (!portraitModel) return;
    const label = snapshotName.trim() || settings.dedicationTitle.trim() || `Edition ${savedSnapshots.length + 1}`;
    onSaveSnapshot(label);
    setSnapshotName('');
  };

  return (
    <div className="flex flex-col overflow-hidden bg-[#0C0C0E] lg:h-full">
      {/* Fixed inspector header with Undo / Redo / Shuffle / Reset */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#F6F3EE]/[0.08] px-4 py-2.5">
        <h3 className="font-display text-lg font-medium tracking-tight text-[#F6F3EE] whitespace-nowrap">
          Studio <span className="italic font-normal text-[#FDA4AF]">inspector</span>
        </h3>
        <div className="flex items-center gap-0.5">
          {onUndo && (
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              title="Undo (Ctrl+Z)"
              aria-label="Undo settings"
              className="flex h-7 w-7 items-center justify-center rounded text-[#9E9890] transition-colors hover:bg-white/[0.06] hover:text-white disabled:opacity-30"
            >
              <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
          {onRedo && (
            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              title="Redo (Ctrl+Shift+Z)"
              aria-label="Redo settings"
              className="flex h-7 w-7 items-center justify-center rounded text-[#9E9890] transition-colors hover:bg-white/[0.06] hover:text-white disabled:opacity-30"
            >
              <Redo2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={handleRandomize}
            title="Randomize style"
            aria-label="Randomize style"
            className="flex h-7 w-7 items-center justify-center rounded text-[#9E9890] transition-colors hover:bg-white/[0.06] hover:text-white"
          >
            <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          {onResetDefaults && (
            <button
              type="button"
              onClick={onResetDefaults}
              title="Reset defaults"
              aria-label="Reset settings to default"
              className="flex h-7 w-7 items-center justify-center rounded text-[#9E9890] transition-colors hover:bg-white/[0.06] hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* 4-Tab Segmented Bar */}
      <div className="shrink-0 border-b border-[#F6F3EE]/[0.08] px-3 py-2">
        <div role="tablist" aria-label="Studio controls" className="grid grid-cols-4 gap-1 rounded-md bg-white/[0.04] p-1">
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[30px] rounded px-1.5 text-[11px] font-medium whitespace-nowrap transition-colors ${
                  active ? 'bg-[#F6F3EE] text-[#070708]' : 'text-[#9E9890] hover:text-white'
                }`}
              >
                {tab.id === 'saved' && savedSnapshots.length > 0
                  ? `Saved (${savedSnapshots.length})`
                  : tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Independently scrollable options body */}
      <div className="space-y-4 px-4 py-4 lg:flex-1 lg:min-h-0 lg:overflow-y-auto">
        {activeTab === 'style' && (
          <>
            {/* Text density */}
            <fieldset className="space-y-2">
              <legend className="text-xs font-semibold text-[#D6D1C8]">Text density</legend>
              <div className="grid grid-cols-4 gap-1 rounded-md bg-white/[0.04] p-1">
                {DENSITY_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => update('density', opt.id)}
                    className={`min-h-[32px] rounded px-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                      settings.density === opt.id
                        ? 'bg-[#F6F3EE] text-[#070708]'
                        : 'text-[#9E9890] hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </fieldset>

            {/* Artwork color */}
            <fieldset className="space-y-2">
              <legend className="text-xs font-semibold text-[#D6D1C8]">Artwork color</legend>
              <div className="grid grid-cols-2 gap-1.5">
                {COLOR_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      if (opt.id === 'black' && settings.background === 'black') {
                        onChange({ ...settings, colorMode: 'black', background: 'white' });
                      } else if (opt.id === 'white' && settings.background === 'white') {
                        onChange({ ...settings, colorMode: 'white', background: 'black' });
                      } else {
                        update('colorMode', opt.id);
                      }
                    }}
                    className={`flex min-h-[34px] items-center gap-2 rounded-md border px-2.5 text-xs font-medium transition-colors ${
                      settings.colorMode === opt.id
                        ? 'border-[#E11D48] bg-[#E11D48]/10 text-white'
                        : 'border-[#F6F3EE]/[0.09] text-[#9E9890] hover:border-[#F6F3EE]/25 hover:text-white'
                    }`}
                  >
                    <span
                      className="h-3 w-3 shrink-0 rounded-full border border-white/20"
                      style={{
                        background: opt.id === 'custom' ? settings.customColor : opt.swatch,
                      }}
                      aria-hidden="true"
                    />
                    <span className="truncate">{opt.label}</span>
                  </button>
                ))}
              </div>

              {settings.colorMode === 'custom' && (
                <div className="flex items-center justify-between gap-3 rounded-md border border-[#F6F3EE]/[0.08] bg-[#070708] px-3 py-2">
                  <label htmlFor="custom-artwork-color" className="text-xs text-[#9E9890]">
                    Custom ink color
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-tabular text-xs text-[#E8E4DC]">
                      {settings.customColor.toUpperCase()}
                    </span>
                    <input
                      id="custom-artwork-color"
                      type="color"
                      value={settings.customColor}
                      onChange={(e) => update('customColor', e.target.value)}
                      className="h-7 w-9 cursor-pointer rounded border border-white/15 bg-transparent"
                    />
                  </div>
                </div>
              )}
            </fieldset>

            {/* Background, Text size & Arrangement */}
            <fieldset className="space-y-2">
              <legend className="text-xs font-semibold text-[#D6D1C8]">Background</legend>
              <div className="grid grid-cols-3 gap-1 rounded-md bg-white/[0.04] p-1">
                {BG_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => update('background', opt.id)}
                    className={`min-h-[30px] rounded px-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                      settings.background === opt.id
                        ? 'bg-[#F6F3EE] text-[#070708]'
                        : 'text-[#9E9890] hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="grid grid-cols-2 gap-3">
              <fieldset className="space-y-2">
                <legend className="text-xs font-semibold text-[#D6D1C8]">Text size</legend>
                <div className="grid grid-cols-3 gap-0.5 rounded-md bg-white/[0.04] p-1">
                  {TEXT_SIZE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => update('textSize', opt.id)}
                      className={`min-h-[28px] rounded px-1 text-[11px] font-medium transition-colors ${
                        settings.textSize === opt.id
                          ? 'bg-[#F6F3EE] text-[#070708]'
                          : 'text-[#9E9890] hover:text-white'
                      }`}
                    >
                      {opt.label[0]}
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset className="space-y-2">
                <legend className="text-xs font-semibold text-[#D6D1C8]">Layout</legend>
                <div className="grid grid-cols-3 gap-0.5 rounded-md bg-white/[0.04] p-1">
                  {ARRANGEMENT_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      title={opt.label}
                      onClick={() => update('arrangement', opt.id)}
                      className={`min-h-[28px] rounded px-1 text-[10px] font-medium whitespace-nowrap truncate transition-colors ${
                        settings.arrangement === opt.id
                          ? 'bg-[#F6F3EE] text-[#070708]'
                          : 'text-[#9E9890] hover:text-white'
                      }`}
                    >
                      {opt.id === 'horizontal' ? 'Rows' : opt.label}
                    </button>
                  ))}
                </div>
              </fieldset>
            </div>

            {/* Tone calibration sliders */}
            <div className="space-y-3 border-t border-[#F6F3EE]/[0.08] pt-3.5">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="contrast-slider" className="text-[#9E9890]">Contrast</label>
                  <span className="font-mono-tabular text-[#E8E4DC]">{Math.round(settings.contrast * 100)}%</span>
                </div>
                <input
                  id="contrast-slider"
                  type="range"
                  min="0.85"
                  max="1.8"
                  step="0.05"
                  value={settings.contrast}
                  onChange={(e) => update('contrast', parseFloat(e.target.value))}
                  className="studio-slider w-full"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="brightness-slider" className="text-[#9E9890]">Brightness</label>
                  <span className="font-mono-tabular text-[#E8E4DC]">
                    {settings.brightness >= 0 ? '+' : ''}
                    {Math.round(settings.brightness * 100)}
                  </span>
                </div>
                <input
                  id="brightness-slider"
                  type="range"
                  min="-0.2"
                  max="0.25"
                  step="0.02"
                  value={settings.brightness}
                  onChange={(e) => update('brightness', parseFloat(e.target.value))}
                  className="studio-slider w-full"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="saturation-slider" className="text-[#9E9890]">Saturation</label>
                  <span className="font-mono-tabular text-[#E8E4DC]">
                    {settings.saturation === 0 ? 'B&W' : `${Math.round(settings.saturation * 100)}%`}
                  </span>
                </div>
                <input
                  id="saturation-slider"
                  type="range"
                  min="0"
                  max="1.8"
                  step="0.05"
                  value={settings.saturation}
                  onChange={(e) => update('saturation', parseFloat(e.target.value))}
                  className="studio-slider w-full"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="boldness-slider" className="text-[#9E9890]">Letter weight</label>
                  <span className="font-mono-tabular text-[#E8E4DC]">
                    {settings.boldness === 0
                      ? 'Standard'
                      : settings.boldness > 0
                      ? `+${settings.boldness}`
                      : settings.boldness}
                  </span>
                </div>
                <input
                  id="boldness-slider"
                  type="range"
                  min="-100"
                  max="200"
                  step="100"
                  value={settings.boldness}
                  onChange={(e) => update('boldness', parseInt(e.target.value, 10))}
                  className="studio-slider w-full"
                />
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={settings.invertTone}
                onClick={() => update('invertTone', !settings.invertTone)}
                className="flex w-full items-center justify-between rounded-md border border-[#F6F3EE]/[0.09] bg-white/[0.02] px-3 py-2 text-xs text-[#D6D1C8] transition-colors hover:border-[#F6F3EE]/20"
              >
                <span>Invert photo tone</span>
                <span
                  className={`flex h-4 w-7 items-center rounded-full p-0.5 transition-colors ${
                    settings.invertTone ? 'bg-[#E11D48] justify-end' : 'bg-white/15 justify-start'
                  }`}
                >
                  <span className="h-3 w-3 rounded-full bg-white" />
                </span>
              </button>
            </div>
          </>
        )}

        {activeTab === 'languages' && (
          <>
            {/* Personal Dedication Phrase */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="custom-phrase-input" className="block text-xs font-semibold text-[#D6D1C8]">
                  Personal phrase
                </label>
                {portraitModel && (() => {
                  const customCount = portraitModel.cells.reduce(
                    (acc, c) => acc + (c.language.id === 'custom-dedication' ? 1 : 0),
                    0
                  );
                  if (customCount === 0) return null;
                  const isCustomSpot = spotlightLangId === 'custom-dedication';
                  return onSpotlightChange ? (
                    <button
                      type="button"
                      onClick={() => onSpotlightChange(isCustomSpot ? null : 'custom-dedication')}
                      className="font-mono-tabular text-[10px] text-[#FDA4AF] hover:underline whitespace-nowrap"
                    >
                      {isCustomSpot ? 'Clear spotlight' : `Shown ×${customCount} · Spotlight`}
                    </button>
                  ) : (
                    <span className="font-mono-tabular text-[10px] text-[#9E9890] whitespace-nowrap">
                      Shown ×{customCount}
                    </span>
                  );
                })()}
              </div>

              <div className="relative">
                <input
                  id="custom-phrase-input"
                  type="text"
                  maxLength={32}
                  value={settings.customPhrase}
                  onChange={(e) => update('customPhrase', e.target.value)}
                  placeholder="e.g. Forever Yours, Maya & Sam"
                  className="w-full rounded-md border border-[#F6F3EE]/[0.12] bg-[#070708] py-2 pl-3 pr-8 text-xs text-[#F6F3EE] placeholder:text-[#6E6B67] focus:border-[#E11D48] focus:outline-none"
                />
                {settings.customPhrase && (
                  <button
                    type="button"
                    aria-label="Clear personal phrase"
                    onClick={() => update('customPhrase', '')}
                    className="absolute right-2 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded text-[#8E8880] hover:bg-white/10 hover:text-white"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                )}
              </div>

              {settings.customPhrase.trim().length > 0 && (
                <div className="grid grid-cols-3 gap-1 rounded-md bg-white/[0.04] p-1">
                  {(
                    [
                      { id: 'blend', label: 'Mix in' },
                      { id: 'featured', label: 'Featured' },
                      { id: 'only', label: 'Only phrase' },
                    ] as Array<{ id: CustomPhraseMode; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => update('customPhraseMode', opt.id)}
                      className={`min-h-[30px] rounded px-1.5 text-[11px] font-medium whitespace-nowrap transition-colors ${
                        (settings.customPhraseMode ?? 'featured') === opt.id
                          ? 'bg-[#F6F3EE] text-[#070708]'
                          : 'text-[#9E9890] hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}

              <p className="text-[11px] text-[#7E7B76]">
                {settings.customPhrase.trim().length === 0
                  ? 'Add a name, date, or note and regenerate to weave it into the portrait.'
                  : settings.customPhraseMode === 'only'
                  ? 'Fills the entire portrait with your personal phrase.'
                  : settings.customPhraseMode === 'blend'
                  ? 'Appears subtly (~1 in 6 phrases) alongside the selected languages.'
                  : 'Appears prominently (~1 in 3 phrases) throughout the portrait.'}
              </p>
            </div>

            {/* Region coverage */}
            <fieldset
              className={`space-y-2 border-t border-[#F6F3EE]/[0.08] pt-3.5 ${
                settings.customPhrase.trim().length > 0 && settings.customPhraseMode === 'only'
                  ? 'opacity-55'
                  : ''
              }`}
            >
              <legend className="text-xs font-semibold text-[#D6D1C8]">
                Language coverage
                {settings.customPhrase.trim().length > 0 && settings.customPhraseMode === 'only' && (
                  <span className="ml-2 text-[10px] font-normal text-[#8E8880]">
                    (Paused — Only phrase)
                  </span>
                )}
              </legend>
              <div className="flex flex-wrap gap-1.5">
                {REGION_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => update('region', opt.id)}
                    className={`min-h-[30px] rounded border px-2.5 text-[11px] font-medium whitespace-nowrap transition-colors ${
                      settings.region === opt.id
                        ? 'border-[#E11D48] bg-[#E11D48]/15 text-[#FECDD3]'
                        : 'border-[#F6F3EE]/[0.1] bg-transparent text-[#9E9890] hover:border-[#F6F3EE]/25 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {settings.region === 'Custom' && (
                <div className="mt-2 space-y-2 rounded-lg border border-[#F6F3EE]/[0.08] bg-[#070708] p-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[11px] text-[#9E9890]">
                    <span className="font-mono-tabular whitespace-nowrap">
                      {settings.customLanguageIds.length} selected
                    </span>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => update('customLanguageIds', LOVE_LANGUAGES.map((l) => l.id))}
                        className="whitespace-nowrap hover:text-white"
                      >
                        All
                      </button>
                      <button
                        type="button"
                        disabled={settings.customLanguageIds.length === 0}
                        onClick={() => update('customLanguageIds', [])}
                        className="whitespace-nowrap text-[#FDA4AF] hover:text-white disabled:opacity-35 disabled:hover:text-[#FDA4AF]"
                      >
                        Deselect all
                      </button>
                      <button
                        type="button"
                        onClick={() => update('customLanguageIds', ['en', 'hi', 'es', 'fr', 'ja', 'ar'])}
                        className="whitespace-nowrap hover:text-white"
                      >
                        Core 6
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          update(
                            'customLanguageIds',
                            LOVE_LANGUAGES.filter((l) => l.dir === 'rtl').map((l) => l.id)
                          )
                        }
                        className="whitespace-nowrap hover:text-white"
                      >
                        RTL
                      </button>
                    </div>
                  </div>
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7E7B76]" />
                    <input
                      type="text"
                      value={langSearch}
                      onChange={(e) => setLangSearch(e.target.value)}
                      placeholder="Search languages..."
                      aria-label="Search custom languages"
                      className="w-full rounded-md border border-[#F6F3EE]/[0.1] bg-[#111113] py-1.5 pl-8 pr-2.5 text-xs text-[#F6F3EE] placeholder:text-[#6E6B67] focus:border-[#E11D48] focus:outline-none"
                    />
                  </div>
                  <div className="max-h-48 space-y-0.5 overflow-y-auto pr-1">
                    {filteredCustomLanguages.map((lang) => {
                      const checked = settings.customLanguageIds.includes(lang.id);
                      return (
                        <button
                          key={lang.id}
                          type="button"
                          onClick={() => toggleCustomLanguage(lang.id)}
                          className={`flex w-full items-center justify-between gap-2 rounded px-2 py-1.5 text-left text-xs transition-colors ${
                            checked ? 'bg-[#E11D48]/15 text-white' : 'text-[#9E9890] hover:bg-white/[0.04]'
                          }`}
                        >
                          <span className="truncate">
                            <span className="font-medium text-[#F6F3EE]">{lang.name}</span>
                            <span className="ml-2 font-multilingual text-[#9E9890]">{lang.phrase}</span>
                          </span>
                          <span
                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                              checked ? 'border-[#E11D48] bg-[#E11D48] text-white' : 'border-white/20'
                            }`}
                          >
                            {checked && <Check className="h-3 w-3" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </fieldset>

            {/* Live interactive language list from the current generated portrait */}
            {portraitModel && (
              <div className="space-y-2 border-t border-[#F6F3EE]/[0.08] pt-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#D6D1C8]">In this portrait</span>
                  {spotlightLangId && onSpotlightChange && (
                    <button
                      type="button"
                      onClick={() => onSpotlightChange(null)}
                      className="text-[11px] text-[#FDA4AF] hover:underline"
                    >
                      Clear spotlight
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7E7B76]" />
                  <input
                    type="text"
                    value={usedSearch}
                    onChange={(e) => setUsedSearch(e.target.value)}
                    placeholder="Find & spotlight a language..."
                    aria-label="Filter languages in portrait"
                    className="w-full rounded-md border border-[#F6F3EE]/[0.1] bg-[#070708] py-1.5 pl-8 pr-2.5 text-xs text-[#F6F3EE] placeholder:text-[#6E6B67] focus:border-[#E11D48] focus:outline-none"
                  />
                </div>
                <div className="max-h-56 space-y-1 overflow-y-auto pr-1">
                  {portraitLanguageStats.map(({ lang, count }) => {
                    const isSpot = spotlightLangId === lang.id;
                    const isSpeaking = speakingId === lang.id;
                    return (
                      <div
                        key={lang.id}
                        className={`flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-xs transition-colors ${
                          isSpot ? 'bg-[#E11D48]/18 text-white' : 'hover:bg-white/[0.04]'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-[#F6F3EE]">
                            {lang.name}
                            <span className="font-mono-tabular ml-1.5 text-[10px] text-[#8E8880]">
                              ×{count}
                            </span>
                          </p>
                          <p
                            dir={lang.dir}
                            className="font-multilingual truncate text-[11px] text-[#9E9890]"
                          >
                            {lang.phrase}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          {isSpeechSupported() && lang.id !== 'custom-dedication' && (
                            <button
                              type="button"
                              aria-label={`Listen to ${lang.name}`}
                              onClick={() => {
                                if (isSpeaking) {
                                  stopSpeaking();
                                  setSpeakingId(null);
                                  return;
                                }
                                speakLovePhrase(lang, {
                                  onStart: () => setSpeakingId(lang.id),
                                  onEnd: () => setSpeakingId(null),
                                  onError: () => setSpeakingId(null),
                                });
                              }}
                              className={`flex h-6 w-6 items-center justify-center rounded transition-colors ${
                                isSpeaking
                                  ? 'bg-[#E11D48] text-white'
                                  : 'text-[#8E8880] hover:bg-white/10 hover:text-white'
                              }`}
                            >
                              {isSpeaking ? <Square className="h-2.5 w-2.5 fill-current" /> : <Volume2 className="h-3 w-3" />}
                            </button>
                          )}
                          {onSpotlightChange && (
                            <button
                              type="button"
                              aria-label={`Spotlight ${lang.name}`}
                              onClick={() => onSpotlightChange(isSpot ? null : lang.id)}
                              className={`flex h-6 w-6 items-center justify-center rounded transition-colors ${
                                isSpot
                                  ? 'bg-[#E11D48] text-white'
                                  : 'text-[#8E8880] hover:bg-white/10 hover:text-white'
                              }`}
                            >
                              <Crosshair className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}

        {activeTab === 'frame' && (
          <>
            <p className="text-[11px] leading-relaxed text-[#8E8880]">
              Frame previews update instantly on the canvas and are baked directly into downloaded PNG files.
            </p>

            <fieldset className="space-y-2">
              <legend className="text-xs font-semibold text-[#D6D1C8]">Gallery frame style</legend>
              <div className="grid grid-cols-4 gap-1 rounded-md bg-white/[0.04] p-1">
                {FRAME_STYLE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => update('frameStyle', opt.id)}
                    className={`min-h-[32px] rounded px-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                      settings.frameStyle === opt.id
                        ? 'bg-[#F6F3EE] text-[#070708]'
                        : 'text-[#9E9890] hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset className="space-y-2">
              <legend className="text-xs font-semibold text-[#D6D1C8]">Mat finish</legend>
              <div className="grid grid-cols-3 gap-1.5">
                {FRAME_COLOR_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => update('frameColor', opt.id)}
                    className={`flex min-h-[34px] items-center justify-center gap-2 rounded-md border px-2 text-xs font-medium transition-colors ${
                      settings.frameColor === opt.id
                        ? 'border-[#E11D48] bg-[#E11D48]/12 text-white'
                        : 'border-[#F6F3EE]/[0.1] text-[#9E9890] hover:border-[#F6F3EE]/25 hover:text-white'
                    }`}
                  >
                    <span
                      className="h-3 w-3 rounded-sm border border-white/25"
                      style={{ backgroundColor: opt.swatch }}
                      aria-hidden="true"
                    />
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="space-y-3 border-t border-[#F6F3EE]/[0.08] pt-3.5">
              <div className="space-y-1.5">
                <label htmlFor="dedication-title" className="block text-xs font-semibold text-[#D6D1C8]">
                  Keepsake title
                </label>
                <input
                  id="dedication-title"
                  type="text"
                  maxLength={48}
                  value={settings.dedicationTitle}
                  onChange={(e) => update('dedicationTitle', e.target.value)}
                  placeholder="e.g. Forever & Always"
                  className="w-full rounded-md border border-[#F6F3EE]/[0.12] bg-[#070708] px-3 py-2 text-xs text-[#F6F3EE] placeholder:text-[#6E6B67] focus:border-[#E11D48] focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="dedication-subtitle" className="block text-xs font-semibold text-[#D6D1C8]">
                  Date or subtitle
                </label>
                <input
                  id="dedication-subtitle"
                  type="text"
                  maxLength={64}
                  value={settings.dedicationSubtitle}
                  onChange={(e) => update('dedicationSubtitle', e.target.value)}
                  placeholder="e.g. Paris · December 2026"
                  className="w-full rounded-md border border-[#F6F3EE]/[0.12] bg-[#070708] px-3 py-2 text-xs text-[#F6F3EE] placeholder:text-[#6E6B67] focus:border-[#E11D48] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...settings,
                      frameStyle: settings.frameStyle === 'none' ? 'mat' : settings.frameStyle,
                      dedicationTitle: 'Forever & Always',
                      dedicationSubtitle: `${SUPPORTED_LANGUAGE_COUNT} ways to say I love you`,
                    })
                  }
                  className="rounded border border-[#F6F3EE]/[0.12] px-2.5 py-1 text-[11px] text-[#D6D1C8] hover:border-[#F6F3EE]/30 hover:text-white"
                >
                  Forever & Always
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...settings,
                      frameStyle: settings.frameStyle === 'none' ? 'polaroid' : settings.frameStyle,
                      dedicationTitle: 'I Love You',
                      dedicationSubtitle: 'In every language we share',
                    })
                  }
                  className="rounded border border-[#F6F3EE]/[0.12] px-2.5 py-1 text-[11px] text-[#D6D1C8] hover:border-[#F6F3EE]/30 hover:text-white"
                >
                  Polaroid Note
                </button>
                {(settings.dedicationTitle || settings.dedicationSubtitle || settings.frameStyle !== 'none') && (
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...settings,
                        frameStyle: 'none',
                        dedicationTitle: '',
                        dedicationSubtitle: '',
                      })
                    }
                    className="rounded border border-[#F6F3EE]/[0.08] px-2.5 py-1 text-[11px] text-[#8E8880] hover:text-white"
                  >
                    Clear frame
                  </button>
                )}
              </div>
            </div>
          </>
        )}

        {activeTab === 'saved' && (
          <div className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="snapshot-name" className="block text-xs font-semibold text-[#D6D1C8]">
                Save current edition locally
              </label>
              <div className="flex gap-1.5">
                <input
                  id="snapshot-name"
                  type="text"
                  maxLength={32}
                  value={snapshotName}
                  onChange={(e) => setSnapshotName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && portraitModel) {
                      e.preventDefault();
                      handleSave();
                    }
                  }}
                  placeholder="Edition name..."
                  disabled={!portraitModel}
                  className="min-w-0 flex-1 rounded-md border border-[#F6F3EE]/[0.12] bg-[#070708] px-2.5 py-2 text-xs text-[#F6F3EE] placeholder:text-[#6E6B67] focus:border-[#E11D48] focus:outline-none disabled:opacity-45"
                />
                <button
                  type="button"
                  disabled={!portraitModel}
                  onClick={handleSave}
                  className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-md bg-white/[0.08] px-3 text-xs font-medium text-[#F6F3EE] transition-colors hover:bg-[#E11D48] hover:text-white disabled:opacity-40"
                >
                  <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Save</span>
                </button>
              </div>
              {!portraitModel && (
                <p className="text-[11px] text-[#7E7B76]">
                  Generate a portrait first to save snapshots in your browser.
                </p>
              )}
            </div>

            {savedSnapshots.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#F6F3EE]/[0.1] px-4 py-10 text-center">
                <FolderOpen className="h-6 w-6 text-[#5E5A55]" aria-hidden="true" />
                <p className="mt-2.5 text-xs font-medium text-[#A19B93]">No saved editions yet</p>
                <p className="mt-1 text-[11px] text-[#736F6A]">
                  Save favorite styles and restore them anytime right inside this browser.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {savedSnapshots.map((snap) => (
                  <div
                    key={snap.id}
                    className="flex items-center gap-2.5 rounded-lg border border-[#F6F3EE]/[0.09] bg-[#08080A] p-2"
                  >
                    <img
                      src={snap.thumbnail}
                      alt={snap.name}
                      className="h-12 w-12 shrink-0 rounded object-cover bg-black"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-[#F6F3EE]">{snap.name}</p>
                      <p className="font-mono-tabular truncate text-[10px] text-[#8E8880]">
                        {snap.languageCount} langs · {new Date(snap.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onLoadSnapshot(snap)}
                        className="rounded border border-[#F6F3EE]/[0.14] px-2 py-1 text-[11px] font-medium text-[#F6F3EE] hover:bg-white/[0.08]"
                      >
                        Load
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteSnapshot(snap.id)}
                        aria-label={`Delete ${snap.name}`}
                        className="flex h-7 w-7 items-center justify-center rounded text-[#8E8880] hover:bg-[#E11D48]/15 hover:text-[#FDA4AF]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Fixed bottom Generate action */}
      <div className="shrink-0 space-y-1.5 border-t border-[#F6F3EE]/[0.08] bg-[#0C0C0E] p-3.5">
        {settings.region === 'Custom' &&
        settings.customLanguageIds.length === 0 &&
        !(settings.customPhrase.trim().length > 0 && settings.customPhraseMode === 'only') ? (
          <p className="text-center text-[11px] text-[#FDA4AF]">
            Select at least one language in Custom to generate
          </p>
        ) : (
          isDirty &&
          hasGenerated &&
          !isGenerating && (
            <p className="text-center text-[11px] text-[#FDA4AF]">
              Settings updated — regenerate to apply to text
            </p>
          )
        )}
        <button
          type="button"
          disabled={
            disabled ||
            isGenerating ||
            (settings.region === 'Custom' &&
              settings.customLanguageIds.length === 0 &&
              !(settings.customPhrase.trim().length > 0 && settings.customPhraseMode === 'only'))
          }
          onClick={onGenerate}
          className="flex min-h-[46px] w-full items-center justify-center rounded-md bg-[#E11D48] px-4 py-2.5 text-xs font-semibold tracking-wider text-white transition-colors duration-150 hover:bg-[#BE123C] disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDA4AF]"
        >
          {isGenerating
            ? 'Creating portrait...'
            : hasGenerated
            ? 'REGENERATE PORTRAIT'
            : 'GENERATE MY LOVE PORTRAIT'}
        </button>
      </div>
    </div>
  );
}
