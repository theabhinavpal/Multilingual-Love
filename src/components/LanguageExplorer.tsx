import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import {
  LOVE_LANGUAGES,
  LANGUAGE_REGIONS,
  LanguageRegion,
  SUPPORTED_LANGUAGE_COUNT,
} from '../data/languages';

export function LanguageExplorer() {
  const [region, setRegion] = useState<'All' | LanguageRegion>('All');
  const [query, setQuery] = useState('');
  const [showAll, setShowAll] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return LOVE_LANGUAGES.filter((lang) => {
      if (region !== 'All' && lang.region !== region) return false;
      if (!q) return true;
      return (
        lang.name.toLowerCase().includes(q) ||
        lang.nativeName.toLowerCase().includes(q) ||
        lang.phrase.toLowerCase().includes(q) ||
        lang.pronunciation.toLowerCase().includes(q) ||
        lang.script.toLowerCase().includes(q) ||
        lang.iso.toLowerCase().includes(q)
      );
    });
  }, [region, query]);

  const visible = showAll || query.trim() !== '' ? filtered : filtered.slice(0, 18);

  return (
    <section
      id="languages"
      className="border-b border-white/[0.08] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-medium tracking-tight text-[#F5F4F1] sm:text-4xl">
              {SUPPORTED_LANGUAGE_COUNT} ways to say I Love You
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#A19E99] sm:text-base">
              Our curated database spans Latin, Devanagari, Arabic, Cyrillic, Han, Japanese,
              Hangul, Bengali, Tamil, Telugu, Thai, Ethiopic, Hebrew, and more. Where grammar
              varies by speaker or gender, the most common form is shown and noted.
            </p>
          </div>

          <div className="relative w-full md:w-72 shrink-0">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7E7B76]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search language, script, or phrase..."
              aria-label="Search supported languages"
              className="min-h-[42px] w-full rounded-lg border border-white/[0.12] bg-[#0F0F11] pl-9 pr-3 text-sm text-[#F5F4F1] placeholder:text-[#6E6B67] focus:border-[#E11D48] focus:outline-none"
            />
          </div>
        </div>

        {/* Region filter tabs */}
        <div className="mt-8 flex flex-wrap gap-1.5 border-b border-white/[0.08] pb-5">
          {LANGUAGE_REGIONS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setRegion(item.id);
                setShowAll(false);
              }}
              className={`min-h-[38px] rounded-md px-3.5 text-xs font-medium whitespace-nowrap transition-colors ${
                region === item.id
                  ? 'bg-[#F5F4F1] text-[#080808]'
                  : 'text-[#A19E99] hover:bg-white/[0.05] hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Clean editorial grid */}
        {visible.length === 0 ? (
          <p className="py-12 text-center text-sm text-[#8E8B86]">
            No languages matched "{query}". Try clearing your search.
          </p>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((lang) => (
              <article
                key={lang.id}
                className="flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#0D0D0F] p-5 transition-colors hover:border-white/[0.18]"
              >
                <div>
                  <p className="text-xs text-[#8E8B86]">
                    {lang.name}
                    <span aria-hidden="true" className="mx-1.5">·</span>
                    <span>{lang.script}</span>
                    {lang.dir === 'rtl' && (
                      <>
                        <span aria-hidden="true" className="mx-1.5">·</span>
                        <span className="font-mono-tabular">RTL</span>
                      </>
                    )}
                  </p>
                  <p
                    dir={lang.dir}
                    className="font-multilingual mt-2.5 text-xl font-medium leading-snug text-[#F5F4F1]"
                  >
                    {lang.phrase}
                  </p>
                </div>

                <div className="mt-4 border-t border-white/[0.06] pt-3 text-xs text-[#A19E99]">
                  <p className="truncate">{lang.pronunciation}</p>
                  {lang.note && (
                    <p className="mt-1 text-[11px] leading-relaxed text-[#7E7B76]">
                      {lang.note}
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}

        {query.trim() === '' && filtered.length > 18 && (
          <div className="mt-10 flex justify-center">
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              className="min-h-[44px] rounded-lg border border-white/[0.14] px-6 py-2.5 text-sm font-medium text-[#F5F4F1] transition-colors hover:border-white/30 hover:bg-white/[0.04]"
            >
              {showAll
                ? 'Show fewer languages'
                : `Show all ${filtered.length} supported languages`}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
