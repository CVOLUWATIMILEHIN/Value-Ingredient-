import { ArrowRight } from 'lucide-react';
import { useRouter } from '../context/RouterContext';
import { AnimatedRule, HeroBackdrop, Reveal } from '../components/Reveal';
import { SafeImage } from '../components/SafeImage';
import { SubscribeSection } from '../components/SubscribeSection';
import type { CmsCustomPage, PageRoute } from '../types/cms';

export function DynamicCmsPage({ page }: { page: CmsCustomPage }) {
  const { navigate } = useRouter();

  const isExternalCta = Boolean(
    page.ctaLink && (page.ctaLink.startsWith('http://') || page.ctaLink.startsWith('https://'))
  );

  const handleInternalCta = () => {
    if (!page.ctaLink) {
      navigate('/contact-us');
      return;
    }
    navigate(page.ctaLink as PageRoute);
  };

  return (
    <div>
      {/* Page Hero */}
      <section className="relative min-h-[360px] sm:min-h-[420px] flex items-center overflow-hidden bg-[#181e19]">
        <HeroBackdrop imageUrl={page.heroImage} overlayClassName="bg-[#181e19]/78" />
        <div className="relative z-10 max-w-[1200px] w-full mx-auto px-5 sm:px-8 pt-28 pb-16">
          <div className="max-w-3xl">
            <Reveal animation="fadeInDown" immediate delay={0.02}>
              <p className="font-display text-sm font-semibold text-[#1ecd56] tracking-wide">
                Value Ingredients LTD
              </p>
            </Reveal>
            <AnimatedRule immediate delay={0.08} className="w-14 h-[2px] bg-[#1ecd56] my-3.5" />
            <Reveal animation="fadeInUp" immediate delay={0.1}>
              <h1 className="font-display text-4xl sm:text-5xl font-semibold text-white leading-tight">
                {page.title}
              </h1>
            </Reveal>
            {page.heroSubtitle && (
              <Reveal animation="fadeInUp" immediate delay={0.18}>
                <p className="mt-5 text-white/90 text-base sm:text-lg leading-relaxed">
                  {page.heroSubtitle}
                </p>
              </Reveal>
            )}
            {page.ctaLabel && (
              <Reveal animation="fadeInUp" immediate delay={0.24}>
                <div className="mt-8">
                  {isExternalCta ? (
                    <a
                      href={page.ctaLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="vil-btn-solid group"
                    >
                      <span>{page.ctaLabel}</span>
                      <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={handleInternalCta}
                      className="vil-btn-solid group"
                    >
                      <span>{page.ctaLabel}</span>
                      <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                    </button>
                  )}
                </div>
              </Reveal>
            )}
          </div>
        </div>
      </section>

      {/* Structured CMS Content Sections */}
      <div className="divide-y divide-[#e2ebe2] overflow-x-clip">
        {page.sections.map((section, idx) => {
          const isAlternateBg = idx % 2 === 1;
          const paragraphs = section.body
            .split(/\n{2,}/)
            .map((p) => p.trim())
            .filter(Boolean);

          return (
            <section
              key={section.id || idx}
              className={`py-16 md:py-20 ${isAlternateBg ? 'bg-[#f1f6f2]' : 'bg-white'}`}
            >
              <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
                {section.image ? (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
                    <Reveal
                      animation={isAlternateBg ? 'fadeInRight' : 'fadeInLeft'}
                      className={`lg:col-span-6 ${isAlternateBg ? 'lg:order-2' : ''}`}
                    >
                      {section.heading && (
                        <>
                          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#181e19] leading-tight">
                            {section.heading}
                          </h2>
                          <AnimatedRule className="w-14 h-[2px] bg-[#1ecd56] my-4" />
                        </>
                      )}
                      <div className="space-y-4 text-[#5f695f] text-base leading-[1.8]">
                        {paragraphs.map((para, pIdx) => (
                          <p key={pIdx}>{para}</p>
                        ))}
                      </div>
                    </Reveal>
                    <Reveal
                      animation={isAlternateBg ? 'fadeInLeft' : 'fadeInRight'}
                      delay={0.08}
                      className={`lg:col-span-6 ${isAlternateBg ? 'lg:order-1' : ''}`}
                    >
                      <div className="group overflow-hidden border border-[#e2ebe2] bg-white shadow-sm">
                        <SafeImage
                          src={section.image}
                          alt={section.heading || page.title}
                          loading="lazy"
                          className="w-full aspect-[4/3] object-cover vil-img-zoom"
                        />
                      </div>
                    </Reveal>
                  </div>
                ) : (
                  <Reveal animation="fadeInUp" className="max-w-3xl">
                    {section.heading && (
                      <>
                        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#181e19] leading-tight">
                          {section.heading}
                        </h2>
                        <AnimatedRule className="w-14 h-[2px] bg-[#1ecd56] my-4" />
                      </>
                    )}
                    <div className="space-y-4 text-[#5f695f] text-base leading-[1.8]">
                      {paragraphs.map((para, pIdx) => (
                        <p key={pIdx}>{para}</p>
                      ))}
                    </div>
                  </Reveal>
                )}
              </div>
            </section>
          );
        })}
      </div>

      {page.ctaLabel && (
        <section className="py-14 bg-[#181e19] text-white">
          <Reveal animation="fadeInUp">
            <div className="max-w-[1200px] mx-auto px-5 sm:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold">
                  Ready to work with Value Ingredients LTD?
                </h2>
                <p className="text-white/75 text-sm sm:text-base mt-1.5">
                  Speak with our team or submit your order directly online.
                </p>
              </div>
              {isExternalCta ? (
                <a
                  href={page.ctaLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="vil-btn-solid shrink-0"
                >
                  <span>{page.ctaLabel}</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={handleInternalCta}
                  className="vil-btn-solid shrink-0"
                >
                  <span>{page.ctaLabel}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </Reveal>
        </section>
      )}

      <SubscribeSection source={`page-${page.slug}`} />
    </div>
  );
}
