import { useEffect, useState } from 'react';
import { ArrowDown } from 'lucide-react';
import { SUPPORTED_LANGUAGE_COUNT, SAMPLE_PORTRAITS } from '../data/languages';
import {
  PortraitModel,
  DEFAULT_SETTINGS,
  generatePortraitModel,
  loadImageFromSrc,
} from '../utils/portraitEngine';
import { InteractivePortraitCanvas } from './InteractivePortraitCanvas';

interface HeroSectionProps {
  onCreateClick: () => void;
}

export function HeroSection({ onCreateClick }: HeroSectionProps) {
  const [heroModel, setHeroModel] = useState<PortraitModel | null>(null);
  const [heroError, setHeroError] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        if (document.fonts?.ready) {
          await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 900))]);
        }
        const img = await loadImageFromSrc(SAMPLE_PORTRAITS[0].url);
        if (!active) return;
        const model = await generatePortraitModel(img, {
          ...DEFAULT_SETTINGS,
          density: 'high',
          colorMode: 'romantic',
          textSize: 'medium',
          background: 'black',
          arrangement: 'horizontal',
          contrast: 1.28,
          brightness: 0.08,
        });
        if (active) setHeroModel(model);
      } catch {
        if (active) setHeroError(true);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  return (
    <section
      id="top"
      className="relative overflow-hidden border-b border-[#F6F3EE]/[0.08]"
    >
      {/* Zero-cost subtle ambient gallery spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-[8%] h-[620px] w-[620px] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(225, 29, 72, 0.13) 0%, rgba(225, 29, 72, 0.03) 45%, transparent 72%)',
        }}
      />

      <div className="mx-auto max-w-[1340px] px-4 pb-16 pt-10 sm:px-6 sm:pb-20 sm:pt-14 lg:px-10 lg:pb-24 lg:pt-16">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Left editorial headline */}
          <div className="lg:col-span-6">
            <p className="text-xs font-medium tracking-wide text-[#FB7185]">
              {SUPPORTED_LANGUAGE_COUNT} languages · Private in-browser studio
            </p>

            <h1 className="font-display mt-4 text-[clamp(2.8rem,5.4vw,4.9rem)] font-medium leading-[1.02] tracking-[-0.02em] text-[#F6F3EE]">
              One Image. A Thousand Ways to Say{' '}
              <span className="italic font-normal text-[#FDA4AF]">I Love You.</span>
            </h1>

            <p className="mt-6 max-w-lg text-sm leading-relaxed text-[#A19B93] sm:text-base">
              Turn your favorite memories into a gallery-quality portrait composed entirely of
              multilingual phrases. Every letter inherits the exact light and shadow of your
              photograph.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={onCreateClick}
                className="inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-md bg-[#E11D48] px-7 py-3 text-sm font-semibold tracking-wide text-white transition-colors duration-150 hover:bg-[#BE123C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDA4AF]"
              >
                <span>Create Your Love Portrait</span>
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </button>

              <a
                href="#languages"
                onClick={(e) => {
                  e.preventDefault();
                  document.querySelector('#languages')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="inline-flex min-h-[48px] items-center justify-center rounded-md border border-[#F6F3EE]/[0.16] px-6 py-3 text-sm font-medium text-[#E8E4DC] transition-colors duration-150 hover:border-[#F6F3EE]/35 hover:bg-white/[0.04] hover:text-white"
              >
                Browse Languages
              </a>
            </div>
          </div>

          {/* Right commanding gallery portrait frame */}
          <div className="lg:col-span-6">
            <div className="mx-auto w-full max-w-[500px] lg:ml-auto lg:mr-0">
              <div className="rounded-lg border border-[#F6F3EE]/[0.12] bg-[#0B0B0D] p-2.5 shadow-2xl shadow-black/70">
                {heroModel ? (
                  <InteractivePortraitCanvas
                    model={heroModel}
                    revealAnimation
                    compactHint
                  />
                ) : (
                  <div className="relative flex aspect-[3/4] w-full items-center justify-center overflow-hidden bg-[#070708]">
                    <img
                      src={SAMPLE_PORTRAITS[0].url}
                      alt="Sample couple portrait preview"
                      referrerPolicy="no-referrer"
                      className={`h-full w-full object-cover ${heroError ? 'opacity-65' : 'opacity-20'}`}
                    />
                    {!heroError && (
                      <span className="font-display italic absolute text-lg text-[#FDA4AF]">
                        Composing portrait…
                      </span>
                    )}
                  </div>
                )}
              </div>
              <div className="mt-3 flex items-center justify-between px-1 text-xs text-[#8E8880]">
                <span>Hover or tap any phrase to inspect</span>
                <span className="font-mono-tabular text-[#D6D1C8]">
                  {SUPPORTED_LANGUAGE_COUNT} languages
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Full-width quiet unboxed editorial strip */}
        <div className="mt-16 grid grid-cols-2 gap-8 border-t border-[#F6F3EE]/[0.08] pt-8 sm:grid-cols-4">
          <div>
            <p className="font-display text-3xl font-medium text-[#F6F3EE] sm:text-4xl">
              {SUPPORTED_LANGUAGE_COUNT}
            </p>
            <p className="mt-1 text-xs text-[#8E8880]">Supported languages</p>
          </div>
          <div>
            <p className="font-display text-3xl font-medium text-[#F6F3EE] sm:text-4xl">
              20+
            </p>
            <p className="mt-1 text-xs text-[#8E8880]">Global writing systems</p>
          </div>
          <div>
            <p className="font-display text-3xl font-medium text-[#F6F3EE] sm:text-4xl">
              100%
            </p>
            <p className="mt-1 text-xs text-[#8E8880]">Private in-browser engine</p>
          </div>
          <div>
            <p className="font-display text-3xl font-medium text-[#F6F3EE] sm:text-4xl">
              PNG / SVG
            </p>
            <p className="mt-1 text-xs text-[#8E8880]">Print-ready exports</p>
          </div>
        </div>
      </div>
    </section>
  );
}
