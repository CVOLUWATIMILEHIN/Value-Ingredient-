import { useEffect, useMemo, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ASSETS, NAV_ITEMS } from '../data/siteData';
import { useRouter } from '../context/RouterContext';
import { useCms } from '../context/CmsContext';
import { SocialLinksBar, WhatsAppIcon } from './SocialIcons';
import type { PageRoute } from '../types/cms';

export function Header() {
  const { route, navigate } = useRouter();
  const { cms } = useCms();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const logoSrc = cms.settings.logoUrl || ASSETS.logoSmall;

  const navItems = useMemo(() => {
    const items: Array<{ label: string; path: PageRoute }> = [...NAV_ITEMS];
    if (cms.settings.showBlogInNav) {
      // Insert Blog right before Contact Us
      const contactIdx = items.findIndex((i) => i.path === '/contact-us');
      if (contactIdx >= 0) {
        items.splice(contactIdx, 0, { label: 'Blog', path: '/blog' });
      } else {
        items.push({ label: 'Blog', path: '/blog' });
      }
    }
    const headerPages = (cms.pages || []).filter(
      (p) => p.status === 'published' && p.showInHeader
    );
    headerPages.forEach((p) => {
      const pagePath = `/${p.slug}` as PageRoute;
      if (!items.some((i) => i.path === pagePath)) {
        const contactIdx = items.findIndex((i) => i.path === '/contact-us');
        if (contactIdx >= 0) {
          items.splice(contactIdx, 0, { label: p.title, path: pagePath });
        } else {
          items.push({ label: p.title, path: pagePath });
        }
      }
    });
    return items;
  }, [cms.pages, cms.settings.showBlogInNav]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [route]);

  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          scrolled
            ? 'bg-[#181e19]/95 backdrop-blur-md shadow-md py-3'
            : 'bg-gradient-to-b from-[#181e19]/75 via-[#181e19]/30 to-transparent py-4 md:py-5'
        }`}
      >
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 flex items-center justify-between gap-6">
          {/* Zone 1: Brand Logo */}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigate('/');
            }}
            className="flex items-center shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1ecd56]"
            aria-label={`${cms.settings.companyName} Home`}
          >
            <img
              src={logoSrc}
              alt={cms.settings.companyName}
              referrerPolicy="no-referrer"
              className="h-10 md:h-12 w-auto object-contain brightness-110"
            />
          </a>

          {/* Zone 2: Desktop Navigation Links */}
          <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-7">
            {navItems.map((item) => {
              const active =
                route === item.path ||
                (item.path === '/blog' && route.startsWith('/blog/'));
              return (
                <a
                  key={item.path}
                  href={item.path}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(item.path);
                  }}
                  className={`relative font-display text-[15px] font-medium whitespace-nowrap shrink-0 py-1 transition-colors duration-200 ${
                    active ? 'text-[#1ecd56]' : 'text-white/95 hover:text-[#1ecd56]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <motion.span
                      layoutId="vil-nav-underline"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute left-0 right-0 -bottom-0.5 h-[2px] bg-[#1ecd56]"
                    />
                  )}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Quick Chat Primary Action + Mobile Menu Trigger */}
          <div className="flex items-center gap-3 shrink-0">
            <a
              href={cms.settings.socialLinks.whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-2 font-display text-sm font-semibold px-5 py-2.5 border border-[#1ecd56] text-[#1ecd56] hover:bg-[#1ecd56] hover:text-white transition-all duration-200 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1ecd56]"
            >
              <WhatsAppIcon className="w-4 h-4" />
              <span>Quick Chat</span>
            </a>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              className="lg:hidden inline-flex items-center justify-center w-11 h-11 text-white border border-white/25 hover:border-[#1ecd56] hover:text-[#1ecd56] transition-colors cursor-pointer"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs lg:hidden"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              aria-label="Mobile navigation"
              className="fixed top-0 right-0 bottom-0 z-50 w-[min(86vw,340px)] bg-[#181e19] text-white shadow-2xl flex flex-col justify-between p-6 overflow-y-auto lg:hidden"
            >
              <div>
                <div className="flex items-center justify-between pb-5 border-b border-white/10">
                  <img
                    src={logoSrc}
                    alt={cms.settings.companyName}
                    referrerPolicy="no-referrer"
                    className="h-10 w-auto object-contain"
                  />
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    aria-label="Close navigation menu"
                    className="w-11 h-11 flex items-center justify-center text-white/80 hover:text-[#1ecd56] border border-white/15 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <nav className="mt-6 flex flex-col gap-1">
                  {navItems.map((item) => {
                    const active =
                      route === item.path ||
                      (item.path === '/blog' && route.startsWith('/blog/'));
                    return (
                      <a
                        key={item.path}
                        href={item.path}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(item.path);
                          setMobileOpen(false);
                        }}
                        className={`font-display text-base font-medium px-3 py-3.5 border-b border-white/8 transition-colors ${
                          active ? 'text-[#1ecd56]' : 'text-white/90 hover:text-[#1ecd56]'
                        }`}
                      >
                        {item.label}
                      </a>
                    );
                  })}
                </nav>

                <div className="mt-6">
                  <a
                    href={cms.settings.socialLinks.whatsapp}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 font-display text-sm font-semibold px-5 py-3.5 bg-[#1ecd56] text-white hover:bg-[#56b259] transition-colors"
                  >
                    <WhatsAppIcon className="w-4 h-4" />
                    <span>Quick Chat on WhatsApp</span>
                  </a>
                </div>
              </div>

              <div className="pt-8 mt-8 border-t border-white/10 space-y-4">
                <p className="text-xs leading-relaxed text-white/70">
                  {cms.settings.factoryAddress}
                </p>
                <SocialLinksBar variant="dark" size="sm" />
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
