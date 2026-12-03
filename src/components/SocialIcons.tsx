import { SOCIAL_LINKS } from '../data/siteData';
import { useCms } from '../context/CmsContext';

export function FacebookIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
    </svg>
  );
}

export function InstagramIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
    </svg>
  );
}

export function TikTokIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
    </svg>
  );
}

export function XTwitterIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

export function WhatsAppIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12.031 2C6.504 2 2.008 6.495 2.008 12.022c0 1.773.464 3.504 1.345 5.03L2 22l5.084-1.333a9.985 9.985 0 0 0 4.947 1.307h.004c5.526 0 10.022-4.496 10.022-10.022C22.057 6.495 17.557 2 12.031 2zm5.812 14.234c-.244.687-1.425 1.314-1.969 1.394-.503.074-1.158.106-1.872-.12-.433-.138-.99-.322-1.703-.63-2.996-1.294-4.953-4.316-5.103-4.516-.15-.2-1.22-1.622-1.22-3.095 0-1.473.771-2.196 1.045-2.495.274-.3.598-.375.797-.375.2 0 .399.002.573.01.184.01.43-.07.673.513.249.6.847 2.072.922 2.222.075.15.125.324.025.524-.1.2-.15.324-.3.499-.15.174-.314.39-.449.524-.15.15-.306.312-.131.612.174.3.776 1.281 1.667 2.076 1.146 1.021 2.111 1.338 2.411 1.488.3.15.474.125.649-.075.175-.2.748-.874.948-1.173.2-.3.399-.25.673-.15.275.1 1.746.824 2.045.973.3.15.499.225.574.35.074.125.074.724-.17 1.411z" />
    </svg>
  );
}

interface SocialLinksBarProps {
  variant?: 'light' | 'dark' | 'green';
  size?: 'sm' | 'md';
  className?: string;
}

export function SocialLinksBar({
  variant = 'light',
  size = 'md',
  className = '',
}: SocialLinksBarProps) {
  const { cms } = useCms();
  const links = cms?.settings?.socialLinks || SOCIAL_LINKS;

  const baseBox =
    size === 'sm'
      ? 'w-9 h-9 rounded-full flex items-center justify-center transition-all duration-200'
      : 'w-10 h-10 rounded-full flex items-center justify-center transition-all duration-200';

  const variantClasses =
    variant === 'light'
      ? 'bg-white/10 text-white hover:bg-[#1ecd56] hover:text-white border border-white/15'
      : variant === 'green'
        ? 'bg-[#f1f6f2] text-[#181e19] hover:bg-[#1ecd56] hover:text-white border border-[#e2ebe2]'
        : 'bg-white/10 text-white/90 hover:bg-[#1ecd56] hover:text-white';

  const items = [
    { label: 'Facebook', href: links.facebook, Icon: FacebookIcon },
    { label: 'Instagram', href: links.instagram, Icon: InstagramIcon },
    { label: 'TikTok', href: links.tiktok, Icon: TikTokIcon },
    { label: 'X (Twitter)', href: links.x, Icon: XTwitterIcon },
  ];

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      {items.map(({ label, href, Icon }) => (
        <a
          key={label}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Follow Value Ingredients LTD on ${label}`}
          className={`${baseBox} ${variantClasses} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1ecd56]`}
        >
          <Icon className={size === 'sm' ? 'w-4 h-4' : 'w-[18px] h-[18px]'} />
        </a>
      ))}
    </div>
  );
}
