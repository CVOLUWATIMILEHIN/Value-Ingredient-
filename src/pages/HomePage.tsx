import {
  MapPin,
  ShieldCheck,
  Sprout,
  Leaf,
  Play,
  Check,
  Quote,
  ArrowRight,
} from 'lucide-react';
import {
  ASSETS,
  HOME_PRODUCT_LIST_LEFT,
  HOME_PRODUCT_LIST_RIGHT,
  HOME_QUALITY_PILLARS,
} from '../data/siteData';
import { useRouter } from '../context/RouterContext';
import { useCms } from '../context/CmsContext';
import { AnimatedRule, HeroBackdrop, Reveal } from '../components/Reveal';
import { SafeImage } from '../components/SafeImage';
import { SocialLinksBar } from '../components/SocialIcons';
import { SubscribeSection } from '../components/SubscribeSection';

function PillarIcon({ name }: { name: string }) {
  if (name === 'shield') return <ShieldCheck className="w-9 h-9 text-[#1ecd56]" aria-hidden="true" />;
  if (name === 'sprout') return <Sprout className="w-9 h-9 text-[#1ecd56]" aria-hidden="true" />;
  return <Leaf className="w-9 h-9 text-[#1ecd56]" aria-hidden="true" />;
}

export function HomePage() {
  const { navigate } = useRouter();
  const { cms } = useCms();
  const { settings, products, testimonials } = cms;

  const featuredProducts = products.filter((p) => p.featuredOnHome);
  const displayProducts = featuredProducts.length > 0 ? featuredProducts : products.slice(0, 6);
  const homeTestimonials = testimonials.filter((t) => t.featuredOnHome);
  const displayTestimonials =
    homeTestimonials.length > 0 ? homeTestimonials : testimonials.slice(0, 3);

  const midIdx = Math.ceil(products.length / 2);
  const leftList =
    products.length > 0 ? products.slice(0, midIdx).map((p) => p.name) : HOME_PRODUCT_LIST_LEFT;
  const rightList =
    products.length > 0 ? products.slice(midIdx).map((p) => p.name) : HOME_PRODUCT_LIST_RIGHT;

  return (
    <div>
      {/* 1. HERO SECTION */}
      <section className="relative min-h-[680px] lg:min-h-[800px] flex flex-col justify-between overflow-hidden bg-[#181e19]">
        <HeroBackdrop
          imageUrl={settings.heroBgImage || ASSETS.heroHomeBg}
          overlayClassName="bg-gradient-to-b from-[#181e19]/80 via-[#181e19]/72 to-[#181e19]/88"
        />

        <div className="relative z-10 flex-1 flex items-center pt-28 pb-12 md:pt-36 md:pb-16">
          <div className="max-w-[1200px] w-full mx-auto px-5 sm:px-8">
            <div className="max-w-[740px]">
              <Reveal animation="fadeInDown" immediate delay={0.02}>
                <p className="font-display text-base sm:text-lg font-medium text-[#1ecd56] tracking-wide">
                  {settings.heroKicker}
                </p>
              </Reveal>
              <AnimatedRule immediate delay={0.1} className="w-16 h-[2px] bg-[#1ecd56] my-4" />
              <Reveal animation="fadeInUp" immediate delay={0.12}>
                <h1 className="font-display text-4xl sm:text-5xl lg:text-[64px] font-semibold text-white leading-[1.12] tracking-tight">
                  {settings.heroTitle}
                </h1>
              </Reveal>
              <Reveal animation="fadeInUp" immediate delay={0.2}>
                <p className="mt-6 text-white/90 text-base sm:text-[17px] leading-[1.75] max-w-[650px]">
                  {settings.heroSubtitle}
                </p>
              </Reveal>
              <Reveal animation="fadeInUp" immediate delay={0.28}>
                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => navigate('/about-us')}
                    className="vil-btn-solid group"
                  >
                    <span>Learn More</span>
                    <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/our-products', 'request-form')}
                    className="vil-btn-outline border-white/60 text-white hover:border-[#1ecd56]"
                  >
                    Order Products
                  </button>
                </div>
              </Reveal>
            </div>
          </div>
        </div>

        {/* Bottom Hero Strip: Social Icons + Factory Address */}
        <Reveal
          animation="fadeInUp"
          immediate
          delay={0.34}
          className="relative z-10 border-t border-white/12 bg-[#181e19]/45 backdrop-blur-xs"
        >
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <SocialLinksBar variant="light" size="sm" />
            <div className="flex items-start sm:items-center gap-2.5 text-xs sm:text-sm text-white/85">
              <MapPin className="w-4 h-4 text-[#1ecd56] shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
              <span>
                <strong className="font-display font-medium text-white">Factory Address:</strong>{' '}
                {settings.factoryAddress}
              </span>
            </div>
          </div>
        </Reveal>
      </section>

      {/* 2. OUR PRODUCTS SHOWCASE GRID */}
      <section className="py-20 md:py-24 bg-white">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-14">
            <Reveal animation="fadeInLeft" className="max-w-2xl">
              <h2 className="font-display text-3xl sm:text-[40px] font-semibold text-[#181e19] leading-tight">
                Our Products
              </h2>
              <AnimatedRule className="w-14 h-[2px] bg-[#1ecd56] my-4" />
              <p className="text-[#5f695f] text-base leading-relaxed">
                At <strong className="text-[#181e19]">{settings.companyName}</strong>, we
                specialize in processing high-quality, locally sourced food products that promote
                healthy living. Our flagship brand,{' '}
                <strong className="text-[#181e19]">Royal Value Foods</strong>, offers a variety of
                nutritious and convenient staples including Garri, Odorless Fufu, Plantain Flour,
                Poundo Yam, Yam Flour, Beans Flour, Ogi (Maize Custard), Sorghum Pap, and Plantain
                Chips.
              </p>
            </Reveal>
            <Reveal animation="fadeInRight" delay={0.1} className="shrink-0">
              <button
                type="button"
                onClick={() => navigate('/our-products')}
                className="vil-btn-outline"
              >
                View All Produce
              </button>
            </Reveal>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {displayProducts.map((card, idx) => (
              <Reveal key={card.id} animation="fadeInUp" delay={idx * 0.06}>
                <button
                  type="button"
                  onClick={() => navigate('/our-products', 'request-form')}
                  className="group vil-card w-full text-left bg-[#f8f7f2] border border-[#e2ebe2] overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1ecd56] cursor-pointer"
                >
                  <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#f1f6f2]">
                    <SafeImage
                      src={card.image}
                      alt={card.shortTitle || card.name}
                      loading="lazy"
                      className="w-full h-full object-cover vil-img-zoom"
                    />
                    <div
                      className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#181e19]/35 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="p-5 flex items-center justify-between gap-3 bg-white border-t border-[#e2ebe2]">
                    <div className="transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0.5">
                      <h3 className="font-display text-base sm:text-lg font-semibold text-[#181e19] group-hover:text-[#1ecd56] transition-colors duration-200">
                        {card.shortTitle || card.name}
                      </h3>
                      {card.priceNgn > 0 && (
                        <p className="font-display text-xs text-[#5f695f] mt-0.5 tabular-nums">
                          ₦{card.priceNgn.toLocaleString()} · {card.unitLabel}
                        </p>
                      )}
                    </div>
                    <ArrowRight
                      className="w-4 h-4 text-[#1ecd56] shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-1.5"
                      aria-hidden="true"
                    />
                  </div>
                </button>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 3. OUR STORY SECTION */}
      <section className="py-20 md:py-24 bg-[#f1f6f2] overflow-x-clip">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
            <Reveal animation="fadeInLeft" className="lg:col-span-6">
              <p className="font-display text-sm font-semibold text-[#1ecd56] tracking-wide">
                {settings.storyKicker}
              </p>
              <AnimatedRule className="w-14 h-[2px] bg-[#1ecd56] my-3.5" />
              <h2 className="font-display text-2xl sm:text-3xl lg:text-[36px] font-semibold text-[#181e19] leading-[1.24]">
                {settings.storyHeading}
              </h2>
              <div className="mt-6 space-y-4 text-[#5f695f] text-[15px] sm:text-base leading-[1.78]">
                <p>{settings.storyParagraph1}</p>
                <p>{settings.storyParagraph2}</p>
              </div>
              <div className="mt-8">
                <button
                  type="button"
                  onClick={() => navigate('/about-us')}
                  className="vil-btn-outline"
                >
                  About Us
                </button>
              </div>
            </Reveal>

            <Reveal animation="fadeInRight" delay={0.1} className="lg:col-span-6">
              <div className="group relative pl-4 pb-4 sm:pl-7 sm:pb-7">
                <div
                  className="absolute left-0 bottom-0 w-4/5 h-4/5 vil-dots-bg opacity-70 pointer-events-none transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-x-1 group-hover:translate-y-1"
                  aria-hidden="true"
                />
                <div className="relative overflow-hidden border border-[#e2ebe2] bg-white shadow-sm">
                  <SafeImage
                    src={settings.storyImage || ASSETS.storyImage}
                    alt="Value Ingredients LTD Royal Value Foods products and team"
                    loading="lazy"
                    className="w-full h-full aspect-[3/2] object-cover vil-img-zoom"
                  />
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 4. THREE QUALITY PILLARS */}
      <section className="py-16 md:py-20 bg-white">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {HOME_QUALITY_PILLARS.map((pillar, idx) => (
              <Reveal key={pillar.title} animation="fadeInUp" delay={idx * 0.08}>
                <div className="group vil-card h-full bg-[#f1f6f2] border border-[#e2ebe2] p-8">
                  <div className="w-14 h-14 bg-white border border-[#e2ebe2] flex items-center justify-center mb-6 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105 group-hover:border-[#1ecd56]/50">
                    <PillarIcon name={pillar.icon} />
                  </div>
                  <h3 className="font-display text-xl font-semibold text-[#181e19] mb-3 transition-colors duration-200 group-hover:text-[#1ecd56]">
                    {pillar.title}
                  </h3>
                  <p className="text-sm sm:text-[15px] leading-relaxed text-[#5f695f]">
                    {pillar.description}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 5. THE HOME FOR OUR FARM (Video Thumbnail + Product Checklist) */}
      <section className="py-20 md:py-24 bg-white border-t border-[#e2ebe2] overflow-x-clip">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <Reveal animation="fadeInLeft">
              <p className="font-display text-sm font-semibold text-[#1ecd56] tracking-wide">
                Our Products
              </p>
              <AnimatedRule className="w-14 h-[2px] bg-[#1ecd56] my-3.5" />
              <h2 className="font-display text-3xl sm:text-[40px] font-semibold text-[#181e19] leading-tight">
                The Home For Our Farm. Natural. Sustainable.
              </h2>
            </Reveal>
            <Reveal animation="fadeInRight" delay={0.1}>
              <button
                type="button"
                onClick={() => navigate('/our-products')}
                className="vil-btn-outline shrink-0 self-start md:self-auto"
              >
                Learn More
              </button>
            </Reveal>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <Reveal animation="fadeInLeft" delay={0.05} className="lg:col-span-6">
              <a
                href={settings.socialLinks.farmVideo}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Watch Value Ingredients LTD farm video on Facebook"
                className="group vil-card relative block w-full h-full min-h-[300px] sm:min-h-[360px] overflow-hidden border border-[#e2ebe2]"
              >
                <SafeImage
                  src={ASSETS.videoThumbnail}
                  alt="Value Ingredients LTD greenhouse and farm tour video"
                  loading="lazy"
                  className="w-full h-full object-cover vil-img-zoom"
                />
                <div className="absolute inset-0 bg-[#181e19]/40 group-hover:bg-[#181e19]/52 transition-colors duration-300 flex flex-col items-center justify-center gap-3">
                  <span className="w-20 h-20 rounded-full bg-[#1ecd56] text-white flex items-center justify-center shadow-lg transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-110">
                    <Play className="w-8 h-8 fill-white ml-1" />
                  </span>
                  <span className="font-display text-sm font-medium text-white tracking-wide transition-transform duration-300 group-hover:translate-y-0.5">
                    Watch Our Farm Story
                  </span>
                </div>
              </a>
            </Reveal>

            <Reveal animation="fadeInRight" delay={0.12} className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-[#5f695f] text-base leading-[1.8] mb-8">
                Each product is carefully processed to preserve natural taste and nutrients,
                ensuring safe, hygienic, and delicious options for everyday meals. From farm to
                shelf, our goal is to deliver food that nourishes families and supports food
                security.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3.5">
                <ul className="space-y-3.5">
                  {leftList.map((item) => (
                    <li
                      key={item}
                      className="flex items-center gap-3 font-display text-[15px] font-medium text-[#181e19] transition-transform duration-200 hover:translate-x-1"
                    >
                      <span className="w-5 h-5 rounded-full bg-[#1ecd56]/15 text-[#1ecd56] flex items-center justify-center shrink-0">
                        <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <ul className="space-y-3.5">
                  {rightList.map((item) => (
                    <li
                      key={item}
                      className="flex items-center gap-3 font-display text-[15px] font-medium text-[#181e19] transition-transform duration-200 hover:translate-x-1"
                    >
                      <span className="w-5 h-5 rounded-full bg-[#1ecd56]/15 text-[#1ecd56] flex items-center justify-center shrink-0">
                        <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 6. WHAT PEOPLE SAY ABOUT US (Testimonials) */}
      <section className="py-20 md:py-24 bg-[#f1f6f2]">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
            <Reveal animation="fadeInLeft">
              <p className="font-display text-sm font-semibold text-[#1ecd56] tracking-wide">
                Our Story
              </p>
              <AnimatedRule className="w-14 h-[2px] bg-[#1ecd56] my-3.5" />
              <h2 className="font-display text-3xl sm:text-[40px] font-semibold text-[#181e19] leading-tight">
                What People Say About Us
              </h2>
            </Reveal>
            <Reveal animation="fadeInRight" delay={0.1}>
              <button
                type="button"
                onClick={() => navigate('/our-products', 'request-form')}
                className="vil-btn-outline shrink-0 self-start md:self-auto"
              >
                Shop Now
              </button>
            </Reveal>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {displayTestimonials.map((t, idx) => (
              <Reveal key={t.id} animation="fadeInUp" delay={idx * 0.08}>
                <article className="group vil-card h-full bg-white border border-[#e2ebe2] p-8 flex flex-col justify-between">
                  <div>
                    <Quote
                      className="w-9 h-9 text-[#1ecd56]/35 mb-4 transition-colors duration-200 group-hover:text-[#1ecd56]/70"
                      aria-hidden="true"
                    />
                    <p className="text-[#5f695f] text-[15px] leading-[1.8] italic">
                      “{t.quote}”
                    </p>
                  </div>
                  <div className="mt-7 pt-5 border-t border-[#e2ebe2]">
                    <p className="font-display text-base font-semibold text-[#181e19]">
                      {t.author}
                    </p>
                    <p className="font-display text-xs text-[#5f695f] mt-0.5">
                      {t.role || 'Verified Royal Value Foods Customer'}
                    </p>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 7. SUBSCRIBE SECTION */}
      <SubscribeSection source="home" />
    </div>
  );
}
