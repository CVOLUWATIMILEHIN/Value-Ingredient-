import { MapPin, Phone, Mail } from 'lucide-react';
import { ASSETS, FOOTER_SERVICES, NAV_ITEMS } from '../data/siteData';
import { useRouter } from '../context/RouterContext';
import { useCms } from '../context/CmsContext';
import { SocialLinksBar } from './SocialIcons';
import type { PageRoute } from '../types/cms';

export function Footer() {
  const { navigate } = useRouter();
  const { cms } = useCms();
  const { settings } = cms;

  const logoSrc = settings.logoUrl || ASSETS.logoSmall;
  const footerCustomPages = (cms.pages || []).filter(
    (p) => p.status === 'published' && p.showInFooter
  );
  const serviceNames =
    cms.services && cms.services.length > 0
      ? cms.services.map((s) => s.title)
      : FOOTER_SERVICES;

  return (
    <footer className="bg-[#181e19] text-white/80">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 pt-16 pb-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-8">
          {/* Column 1: Logo, Factory Address & Socials */}
          <div className="space-y-5">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigate('/');
              }}
              className="inline-block"
            >
              <img
                src={logoSrc}
                alt={settings.companyName}
                referrerPolicy="no-referrer"
                className="h-12 w-auto object-contain brightness-110"
              />
            </a>
            <div className="flex items-start gap-2.5 text-sm leading-relaxed text-white/75">
              <MapPin className="w-4 h-4 text-[#1ecd56] shrink-0 mt-1" aria-hidden="true" />
              <p>
                <strong className="text-white font-display font-medium">Factory Address:</strong>{' '}
                {settings.factoryAddress}
              </p>
            </div>
            <SocialLinksBar variant="dark" size="sm" />
          </div>

          {/* Column 2: Get In Touch */}
          <div>
            <h3 className="font-display text-lg font-semibold text-white mb-5">Get In Touch</h3>
            <ul className="space-y-3 text-sm">
              {settings.nigeriaPhones.map((phone) => (
                <li key={phone}>
                  <a
                    href={`tel:${phone.replace(/\s+/g, '')}`}
                    className="inline-flex items-center gap-2.5 text-white/80 hover:text-[#1ecd56] transition-colors"
                  >
                    <Phone className="w-4 h-4 text-[#1ecd56] shrink-0" aria-hidden="true" />
                    <span className="tabular-nums">{phone}</span>
                  </a>
                </li>
              ))}
              <li className="pt-1">
                <a
                  href={`mailto:${settings.primaryEmail}`}
                  className="inline-flex items-center gap-2.5 text-white/80 hover:text-[#1ecd56] transition-colors break-all"
                >
                  <Mail className="w-4 h-4 text-[#1ecd56] shrink-0" aria-hidden="true" />
                  <span>{settings.primaryEmail}</span>
                </a>
              </li>
            </ul>
          </div>

          {/* Column 3: Quick Link */}
          <div>
            <h3 className="font-display text-lg font-semibold text-white mb-5">Quick Link</h3>
            <ul className="space-y-2.5 text-sm">
              {NAV_ITEMS.map((item) => (
                <li key={item.path}>
                  <a
                    href={item.path}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(item.path);
                    }}
                    className="font-display text-white/80 hover:text-[#1ecd56] transition-colors"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
              {settings.showBlogInNav && (
                <li>
                  <a
                    href="/blog"
                    onClick={(e) => {
                      e.preventDefault();
                      navigate('/blog');
                    }}
                    className="font-display text-white/80 hover:text-[#1ecd56] transition-colors"
                  >
                    Blog &amp; Recipes
                  </a>
                </li>
              )}
              {footerCustomPages.map((pg) => (
                <li key={pg.id}>
                  <a
                    href={`/${pg.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(`/${pg.slug}` as PageRoute);
                    }}
                    className="font-display text-white/80 hover:text-[#1ecd56] transition-colors"
                  >
                    {pg.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Services */}
          <div>
            <h3 className="font-display text-lg font-semibold text-white mb-5">Services</h3>
            <ul className="space-y-2.5 text-sm">
              {serviceNames.map((service) => (
                <li key={service}>
                  <a
                    href="/our-products#services"
                    onClick={(e) => {
                      e.preventDefault();
                      navigate('/our-products', 'services');
                    }}
                    className="font-display text-white/80 hover:text-[#1ecd56] transition-colors"
                  >
                    {service}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom Copyright Bar */}
      <div className="border-t border-white/10">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/60 font-display">
          <p>{settings.footerCopyright || `Copyright © 2026 ${settings.companyName}`}</p>
          <p>
            Powered by{' '}
            <a
              href="https://oluwatimilehinc.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-white/80 hover:text-[#1ecd56] underline underline-offset-2 transition-colors"
            >
              Cv Vicent
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
