'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

const links = [
  { href: '/', label: 'Product' },
  { href: '/pricing', label: 'Pricing' },
  { href: '/dashboard', label: 'Dashboard' },
];

export default function NavBar() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const touchHandledRef = useRef(false);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  function toggleMobileMenu() {
    setMobileMenuOpen((open) => !open);
  }

  function handleMenuTouchStart(event: React.TouchEvent<HTMLButtonElement>) {
    touchHandledRef.current = true;
    event.preventDefault();
    toggleMobileMenu();
  }

  function handleMenuClick() {
    if (touchHandledRef.current) {
      touchHandledRef.current = false;
      return;
    }

    toggleMobileMenu();
  }

  return (
    <header className="sticky top-0 z-50 px-3 pb-2 pt-[calc(0.75rem+env(safe-area-inset-top))] sm:px-4 md:px-0">
      <div className="section-wrap">
        <div className="nav-glass px-3 py-3.5 sm:px-4 sm:py-4 md:px-6">
          <div className="flex items-center justify-between gap-2.5 sm:gap-3">
            <Link href="/" className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
              <div className="nav-mark">
                <Image src="/icon.png" alt="Layermint icon" width={44} height={44} className="h-full w-full object-cover" />
              </div>
              <div className="min-w-0">
                <div className="truncate text-[15px] font-semibold text-white sm:text-lg">Layermint</div>
                <div className="hidden truncate text-[10px] uppercase tracking-[0.28em] text-white/42 md:block">
                  Own The Web You Use
                </div>
              </div>
            </Link>

            <nav className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] p-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] md:flex">
              {links.map((link) => (
                <Link key={link.href} href={link.href} className="nav-link" data-active={pathname === link.href}>
                  {link.label}
                </Link>
              ))}
            </nav>

            <div className="hidden items-center gap-3 md:flex">
              <Link href="/open-app" className="btn-secondary nav-secondary-cta">
                Open App
              </Link>
              <Link href="/pricing" className="btn-primary nav-primary-cta">
                Go Pro
              </Link>
            </div>

            <div className="relative z-10 flex shrink-0 items-center gap-2 md:hidden">
              <Link href="/pricing" className="btn-primary nav-primary-cta">
                Go Pro
              </Link>
              <button
                type="button"
                className="nav-menu-button"
                data-open={mobileMenuOpen}
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-site-menu"
                aria-label="Toggle navigation"
                onClick={handleMenuClick}
                onTouchStart={handleMenuTouchStart}
              >
                <span />
                <span />
                <span />
              </button>
            </div>
          </div>

          {mobileMenuOpen ? (
            <div id="mobile-site-menu" className="nav-mobile-panel md:hidden">
              <div className="grid gap-2">
                {links.map((link) => (
                  <Link key={link.href} href={link.href} className="nav-mobile-link" data-active={pathname === link.href}>
                    <span>{link.label}</span>
                    <span className="text-white/30">/</span>
                  </Link>
                ))}
              </div>

              <div className="mt-3 flex flex-col gap-2">
                <Link href="/open-app" className="btn-secondary w-full justify-center">
                  Open App
                </Link>
                <div className="nav-mobile-note">
                  Layermint customizes the site you are on. Start on a real page, then press <strong>Cmd/Ctrl + K</strong>.
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
