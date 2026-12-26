import { useState } from 'react';
import { Menu, X } from 'lucide-react';

interface NavbarProps {
  onCreateClick: () => void;
}

const NAV_LINKS = [
  { href: '#studio', label: 'Studio' },
  { href: '#languages', label: 'Languages' },
  { href: '#how-it-works', label: 'How It Works' },
  { href: '#faq', label: 'FAQ' },
];

export function Navbar({ onCreateClick }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLinkClick = (href: string) => {
    setMobileOpen(false);
    document.querySelector(href)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#F6F3EE]/[0.08] bg-[#070708]/95">
      <div className="mx-auto flex h-16 max-w-[1340px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-10">
        {/* Zone 1: Editorial serif wordmark */}
        <a
          href="#top"
          className="font-display text-2xl font-medium tracking-tight text-[#F6F3EE] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] rounded-sm"
        >
          Multilingual <span className="italic text-[#FB7185]">Love</span>
        </a>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-8 text-[13px] font-medium text-[#9E9890]"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={(e) => {
                e.preventDefault();
                handleLinkClick(link.href);
              }}
              className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#F6F3EE] hover:underline underline-offset-4 decoration-[#FB7185]/60"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Primary action + mobile toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onCreateClick();
            }}
            className="hidden sm:inline-flex items-center justify-center rounded-md bg-[#E11D48] px-4 py-2 text-xs font-semibold tracking-wide text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#BE123C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDA4AF]"
          >
            Create Portrait
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex md:hidden h-11 w-11 items-center justify-center rounded-md text-[#F6F3EE] transition-colors hover:bg-white/[0.06]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[#F6F3EE]/[0.08] bg-[#0B0B0D] px-4 pb-5 pt-2">
          <nav aria-label="Mobile navigation" className="flex flex-col">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(link.href);
                }}
                className="flex min-h-[44px] items-center border-b border-[#F6F3EE]/[0.06] text-sm font-medium text-[#E8E4DC] transition-colors hover:text-white"
              >
                {link.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onCreateClick();
              }}
              className="mt-4 flex min-h-[44px] w-full items-center justify-center rounded-md bg-[#E11D48] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#BE123C]"
            >
              Create Your Love Portrait
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
