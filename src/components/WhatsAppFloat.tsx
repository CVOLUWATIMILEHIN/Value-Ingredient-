import { useCms } from '../context/CmsContext';
import { WhatsAppIcon } from './SocialIcons';

export function WhatsAppFloat() {
  const { cms } = useCms();

  return (
    <a
      href={`${cms.settings.socialLinks.whatsapp}?text=${encodeURIComponent(
        `Hello ${cms.settings.companyName}, I would like to make an inquiry about your products and services.`
      )}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Quick Chat with ${cms.settings.companyName} on WhatsApp`}
      className="fixed bottom-5 right-5 z-40 group flex items-center gap-2.5 bg-[#1ecd56] hover:bg-[#56b259] text-white px-4 py-3 rounded-full shadow-lg hover:shadow-xl transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#181e19]"
    >
      <WhatsAppIcon className="w-5 h-5 shrink-0" />
      <span className="font-display text-sm font-semibold hidden sm:inline">Quick Chat</span>
    </a>
  );
}
