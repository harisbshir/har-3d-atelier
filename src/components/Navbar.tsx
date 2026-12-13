import React, { useEffect, useState } from 'react';
import { ArrowRight, User } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { HarBagIcon } from './HarBagIcon';
import { HarLogo } from './HarLogo';
import { useSiteConfig } from '../context/SiteConfigContext';
import { Category, PageRoute } from '../types/store';

interface NavbarProps {
  currentPage: PageRoute;
  activeNavSection: 'home' | Category | 'profile';
  onSelectHome: () => void;
  onSelectCategorySection: (category: Category) => void;
  onSelectProfile: () => void;
  onNavigate?: (page: PageRoute) => void;
  cartCount: number;
  onOpenCart: () => void;
}

const MOBILE_CATEGORIES: { category: Category; num: string }[] = [
  { category: 'Jackets', num: '01' },
  { category: 'Shirts', num: '02' },
  { category: 'Pants', num: '03' },
  { category: 'Boots', num: '04' },
];

export const Navbar: React.FC<NavbarProps> = ({
  currentPage,
  activeNavSection,
  onSelectHome,
  onSelectCategorySection,
  onSelectProfile,
  onNavigate,
  cartCount,
  onOpenCart,
}) => {
  const { siteConfig } = useSiteConfig();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 18);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navLinks: { id: 'home' | Category | 'profile'; label: string; action: () => void }[] = [
    {
      id: 'home',
      label: siteConfig.text.nav.home,
      action: () => {
        setMobileMenuOpen(false);
        onSelectHome();
      },
    },
    {
      id: 'Jackets',
      label: siteConfig.text.nav.jackets,
      action: () => {
        setMobileMenuOpen(false);
        onSelectCategorySection('Jackets');
      },
    },
    {
      id: 'Shirts',
      label: siteConfig.text.nav.shirts,
      action: () => {
        setMobileMenuOpen(false);
        onSelectCategorySection('Shirts');
      },
    },
    {
      id: 'Pants',
      label: siteConfig.text.nav.pants,
      action: () => {
        setMobileMenuOpen(false);
        onSelectCategorySection('Pants');
      },
    },
    {
      id: 'Boots',
      label: siteConfig.text.nav.boots,
      action: () => {
        setMobileMenuOpen(false);
        onSelectCategorySection('Boots');
      },
    },
    {
      id: 'profile',
      label: siteConfig.text.nav.profile,
      action: () => {
        setMobileMenuOpen(false);
        onSelectProfile();
      },
    },
  ];

  const resolvedActive =
    currentPage === 'profile'
      ? 'profile'
      : currentPage === 'jackets'
        ? 'Jackets'
        : currentPage === 'shirts'
          ? 'Shirts'
          : currentPage === 'pants'
            ? 'Pants'
            : currentPage === 'boots'
              ? 'Boots'
              : currentPage === 'home'
                ? activeNavSection
                : '';

  const categoryLabelMap: Record<Category, string> = {
    Jackets: siteConfig.text.nav.jackets,
    Shirts: siteConfig.text.nav.shirts,
    Pants: siteConfig.text.nav.pants,
    Boots: siteConfig.text.nav.boots,
  };

  return (
    <header
      className={`sticky top-0 z-40 w-full border-b transition-all duration-300 ${
        scrolled
          ? 'bg-[var(--har-card)]/90 backdrop-blur-md border-[var(--har-border)] shadow-[0_14px_34px_rgba(24,19,16,0.09)]'
          : 'bg-[var(--har-card)]/[0.97] border-[var(--har-border)] shadow-[0_8px_28px_rgba(24,19,16,0.05)]'
      }`}
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-4 md:gap-8">
        {/* Zone 1: Brand Logo */}
        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen(false);
            onSelectHome();
          }}
          className="cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--har-accent)] focus-visible:outline-offset-4 whitespace-nowrap shrink-0"
          aria-label="Har Home"
        >
          <HarLogo />
        </button>

        {/* Zone 2: Desktop Category Links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary Navigation">
          {navLinks.map((item) => {
            const isActive = resolvedActive === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={item.action}
                className={`relative py-1 text-[13px] font-semibold tracking-[0.04em] transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--har-accent)] ${
                  isActive
                    ? 'text-[var(--har-accent)]'
                    : 'text-[var(--har-ink)] hover:text-[var(--har-accent)]'
                }`}
              >
                {item.label}
                {isActive && (
                  <motion.span
                    layoutId="har-nav-underline"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    className="absolute left-0 right-0 -bottom-0.5 h-[2px] bg-[var(--har-accent)]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Bag Action + Bespoke Three-Line Mobile Category Menu Button */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenCart();
            }}
            className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold bg-[var(--har-accent)] text-[var(--har-button-text)] hover:bg-[var(--har-accent-dark)] border border-[var(--har-accent-dark)] transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer tabular-nums focus-visible:outline-2 focus-visible:outline-[var(--har-accent)] focus-visible:outline-offset-2"
          >
            <HarBagIcon tone="light" className="w-4 h-4" />
            <span>
              {siteConfig.text.nav.bag} ({cartCount})
            </span>
          </button>

          {/* Designed Three-Line Mobile Category Trigger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className={`md:hidden w-11 h-11 flex flex-col items-center justify-center gap-[5px] border transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--har-accent)] ${
              mobileMenuOpen
                ? 'bg-[var(--har-accent)] border-[var(--har-accent)]'
                : 'bg-[var(--har-surface)] border-[var(--har-border)] hover:border-[var(--har-accent)]'
            }`}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close category menu' : 'Open category menu'}
          >
            <span
              className={`block h-[1.75px] w-5 origin-center transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                mobileMenuOpen
                  ? 'translate-y-[6.75px] rotate-45 bg-[var(--har-button-text)]'
                  : 'bg-[var(--har-ink)]'
              }`}
            />
            <span
              className={`block h-[1.75px] w-3.5 origin-center transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                mobileMenuOpen
                  ? 'opacity-0 scale-x-0 bg-[var(--har-button-text)]'
                  : 'bg-[var(--har-logo-accent)]'
              }`}
            />
            <span
              className={`block h-[1.75px] w-5 origin-center transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                mobileMenuOpen
                  ? '-translate-y-[6.75px] -rotate-45 bg-[var(--har-button-text)]'
                  : 'bg-[var(--har-ink)]'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Designed Mobile Category Menu Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setMobileMenuOpen(false)}
              className="md:hidden fixed inset-x-0 top-16 bottom-0 z-30 bg-[var(--har-ink)]/45"
              aria-hidden="true"
            />
            <motion.nav
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="md:hidden absolute inset-x-0 top-full z-40 bg-[var(--har-bg)] border-b border-[var(--har-border)] shadow-[0_24px_48px_rgba(24,19,16,0.14)] px-4 py-5 space-y-5 max-h-[calc(100svh-4rem)] overflow-y-auto"
              aria-label="Mobile Category Navigation"
            >
              {/* Categories Grid */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between px-0.5">
                  <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--har-muted)]">
                    Categories
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onSelectHome();
                    }}
                    className={`text-xs font-semibold transition-colors cursor-pointer ${
                      resolvedActive === 'home'
                        ? 'text-[var(--har-accent)] underline underline-offset-4'
                        : 'text-[var(--har-muted)] hover:text-[var(--har-ink)]'
                    }`}
                  >
                    {siteConfig.text.nav.home}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {MOBILE_CATEGORIES.map(({ category, num }) => {
                    const isActive = resolvedActive === category;
                    return (
                      <button
                        key={category}
                        type="button"
                        onClick={() => {
                          setMobileMenuOpen(false);
                          onSelectCategorySection(category);
                        }}
                        className={`group flex items-center gap-3 p-2.5 text-left border transition-all duration-200 cursor-pointer min-h-[58px] hover:-translate-y-0.5 hover:shadow-[0_10px_22px_rgba(24,19,16,0.08)] ${
                          isActive
                            ? 'bg-[var(--har-card)] border-[var(--har-accent)] ring-1 ring-[var(--har-accent)] shadow-[0_8px_18px_rgba(63,42,29,0.08)]'
                            : 'bg-[var(--har-card)] border-[var(--har-border)] hover:border-[var(--har-accent)]'
                        }`}
                      >
                        <img
                          src={siteConfig.media.categoryBanners[category]}
                          alt={category}
                          referrerPolicy="no-referrer"
                          className="w-11 h-12 object-cover border border-[var(--har-border)] shrink-0 bg-[var(--har-surface)]"
                        />
                        <div className="min-w-0 flex-1">
                          <span className="block font-mono text-[10px] text-[var(--har-muted)]">
                            {num}
                          </span>
                          <span className="block font-display text-lg font-semibold text-[var(--har-ink)] leading-tight truncate">
                            {categoryLabelMap[category]}
                          </span>
                        </div>
                        <ArrowRight
                          size={14}
                          className={`shrink-0 transition-transform group-hover:translate-x-0.5 ${
                            isActive ? 'text-[var(--har-accent)]' : 'text-[var(--har-muted)]'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Department Shortcuts */}
              {onNavigate && (
                <div className="grid grid-cols-2 gap-2.5 pt-1 border-t border-[var(--har-border)]">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onNavigate('women');
                    }}
                    className={`py-3 px-3 text-xs font-semibold uppercase tracking-[0.16em] border transition-colors cursor-pointer ${
                      currentPage === 'women'
                        ? 'bg-[var(--har-accent)] text-[var(--har-button-text)] border-[var(--har-accent)]'
                        : 'bg-[var(--har-surface)] text-[var(--har-ink)] border-[var(--har-border)] hover:border-[var(--har-accent)]'
                    }`}
                  >
                    {siteConfig.text.hero.shopWomenButton}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onNavigate('men');
                    }}
                    className={`py-3 px-3 text-xs font-semibold uppercase tracking-[0.16em] border transition-colors cursor-pointer ${
                      currentPage === 'men'
                        ? 'bg-[var(--har-accent)] text-[var(--har-button-text)] border-[var(--har-accent)]'
                        : 'bg-[var(--har-surface)] text-[var(--har-ink)] border-[var(--har-border)] hover:border-[var(--har-accent)]'
                    }`}
                  >
                    {siteConfig.text.hero.shopMenButton}
                  </button>
                </div>
              )}

              {/* Account Link Row */}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onSelectProfile();
                }}
                className={`w-full flex items-center justify-between px-3.5 py-3 text-xs font-semibold border transition-colors cursor-pointer ${
                  resolvedActive === 'profile'
                    ? 'bg-[var(--har-accent)] text-[var(--har-button-text)] border-[var(--har-accent)]'
                    : 'bg-[var(--har-card)] text-[var(--har-ink)] border-[var(--har-border)] hover:border-[var(--har-accent)]'
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <User size={14} />
                  {siteConfig.text.nav.profile} &amp; Admin Access
                </span>
                <ArrowRight size={14} />
              </button>
            </motion.nav>
          </>
        )}
      </AnimatePresence>
    </header>
  );
};
