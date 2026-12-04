import { useEffect, useState } from 'react';
import {
  Award,
  Leaf,
  Briefcase,
  Sprout,
  Sparkles,
  HeartHandshake,
  Download,
  ChevronLeft,
  ChevronRight,
  Check,
  ArrowRight,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ABOUT_CAROUSEL_IMAGES,
  ABOUT_CORE_VALUES,
  ABOUT_WHY_CHOOSE_US,
  ASSETS,
} from '../data/siteData';
import { useRouter } from '../context/RouterContext';
import { useCms } from '../context/CmsContext';
import { AnimatedRule, HeroBackdrop, Reveal } from '../components/Reveal';
import { SafeImage } from '../components/SafeImage';
import { SubscribeSection } from '../components/SubscribeSection';

function ReasonIcon({ name }: { name: string }) {
  switch (name) {
    case 'award':
      return <Award className="w-7 h-7 text-[#1ecd56]" aria-hidden="true" />;
    case 'leaf':
      return <Leaf className="w-7 h-7 text-[#1ecd56]" aria-hidden="true" />;
    case 'briefcase':
      return <Briefcase className="w-7 h-7 text-[#1ecd56]" aria-hidden="true" />;
    case 'sprout':
      return <Sprout className="w-7 h-7 text-[#1ecd56]" aria-hidden="true" />;
    case 'sparkles':
      return <Sparkles className="w-7 h-7 text-[#1ecd56]" aria-hidden="true" />;
    default:
      return <HeartHandshake className="w-7 h-7 text-[#1ecd56]" aria-hidden="true" />;
  }
}

export function AboutPage() {
  const { navigate } = useRouter();
  const { cms } = useCms();
  const { settings, products } = cms;

  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setSlide((prev) => (prev + 1) % ABOUT_CAROUSEL_IMAGES.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [paused]);

  const prevSlide = () =>
    setSlide((prev) => (prev - 1 + ABOUT_CAROUSEL_IMAGES.length) % ABOUT_CAROUSEL_IMAGES.length);
  const nextSlide = () => setSlide((prev) => (prev + 1) % ABOUT_CAROUSEL_IMAGES.length);
  const activeSlide = ABOUT_CAROUSEL_IMAGES[slide];

  return (
    <div>
      {/* 1. ABOUT HERO BANNER */}
      <section className="relative min-h-[420px] md:min-h-[480px] flex items-center overflow-hidden bg-[#181e19]">
        <HeroBackdrop imageUrl={ASSETS.aboutHeroBg} overlayClassName="bg-[#181e19]/76" />
        <div className="relative z-10 max-w-[1200px] w-full mx-auto px-5 sm:px-8 pt-28 pb-16">
          <div className="max-w-3xl">
            <AnimatedRule immediate delay={0.04} className="w-16 h-[3px] bg-[#1ecd56] mb-5" />
            <Reveal animation="fadeInUp" immediate delay={0.08}>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-[56px] font-semibold text-white leading-tight">
                About Us
              </h1>
            </Reveal>
            <Reveal animation="fadeInUp" immediate delay={0.16}>
              <p className="mt-5 text-white/90 text-base sm:text-[17px] leading-[1.78]">
                {settings.aboutIntro}
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 2. WE HAVE ONE GOAL */}
      <section className="py-20 md:py-24 bg-white overflow-x-clip">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <Reveal animation="fadeInUp" className="max-w-4xl mb-12">
            <p className="font-display text-sm font-semibold text-[#1ecd56] tracking-wide">
              We Have One Goal
            </p>
            <AnimatedRule className="w-14 h-[2px] bg-[#1ecd56] my-3.5" />
            <h2 className="font-display text-2xl sm:text-3xl lg:text-[36px] font-semibold text-[#181e19] leading-[1.3]">
              {settings.aboutGoalHeading}
            </h2>
          </Reveal>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <Reveal animation="fadeInLeft" delay={0.05} className="lg:col-span-6">
              <div className="group overflow-hidden border border-[#e2ebe2] bg-[#f1f6f2]">
                <SafeImage
                  src={ASSETS.aboutGoalImage}
                  alt="Value Ingredients LTD farmland and agricultural backward integration"
                  loading="lazy"
                  className="w-full aspect-[4/3] object-cover vil-img-zoom"
                />
              </div>
            </Reveal>
            <Reveal
              animation="fadeInRight"
              delay={0.12}
              className="lg:col-span-6 space-y-5 text-[#5f695f] text-base leading-[1.82]"
            >
              <p>{settings.aboutGoalBody1}</p>
              <p>{settings.aboutGoalBody2}</p>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 3. OUR JOURNEY */}
      <section className="py-20 md:py-24 bg-[#f1f6f2] overflow-x-clip">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <Reveal animation="fadeInUp">
            <AnimatedRule className="w-14 h-[2px] bg-[#1ecd56] mb-4" />
            <h2 className="font-display text-3xl sm:text-[40px] font-semibold text-[#181e19] mb-10">
              Our Journey
            </h2>
          </Reveal>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
            <Reveal
              animation="fadeInLeft"
              delay={0.06}
              className="lg:col-span-5 space-y-5 text-[#5f695f] text-base leading-[1.82]"
            >
              <p>
                <strong className="text-[#181e19]">{settings.companyName}</strong> was incorporated
                on <strong className="text-[#181e19]">May 14th, 2013</strong>, in{' '}
                <strong className="text-[#181e19]">Lagos, Nigeria</strong>, with registration number{' '}
                <strong className="text-[#181e19] tabular-nums">RC 1114747</strong>. The company was
                established to help address the pressing issue of food insecurity in Nigeria by
                enhancing both the quality and quantity of food production.
              </p>
              <p>
                Our operations span the{' '}
                <strong className="text-[#181e19]">
                  processing of human food and animal feeds
                </strong>
                , including premixes for livestock.
              </p>
            </Reveal>

            <Reveal
              animation="fadeInRight"
              delay={0.12}
              className="lg:col-span-7 space-y-5 text-[#5f695f] text-base leading-[1.82]"
            >
              <p>
                The company is led by{' '}
                <strong className="text-[#181e19]">{settings.ceoName}</strong>, a seasoned
                professional with over{' '}
                <strong className="text-[#181e19]">28 years of industry experience</strong>. With
                academic credentials in Agriculture and Animal Science, Dr. Adetoyi has traveled
                across all six continents for training and consulting on agricultural development
                projects. He has received over 70 national and international awards recognizing his
                contributions to the agriculture sector and has held various strategic positions at
                both local and international levels.
              </p>
              <p>
                Our journey began with the importation and trading of essential feed ingredients,
                premixes, poultry vitamins, and minerals, all certified and quality-assured. Today,
                we proudly produce <strong className="text-[#181e19]">Royal Value Foods</strong>{' '}
                which include:
              </p>

              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 pt-2">
                {products.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-start gap-2.5 font-display text-sm font-medium text-[#181e19] transition-transform duration-200 hover:translate-x-1"
                  >
                    <Check className="w-4 h-4 text-[#1ecd56] shrink-0 mt-0.5 stroke-[2.5]" />
                    <span>{item.name}</span>
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 4. OUR GUIDING PRINCIPLES */}
      <section className="py-20 md:py-24 bg-white">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <Reveal animation="fadeInUp">
            <AnimatedRule className="w-14 h-[2px] bg-[#1ecd56] mb-4" />
            <h2 className="font-display text-3xl sm:text-[40px] font-semibold text-[#181e19] mb-12">
              Our Guiding Principles
            </h2>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <Reveal animation="fadeInUp" delay={0.04}>
              <div className="vil-card h-full bg-[#f1f6f2] border border-[#e2ebe2] p-8">
                <h3 className="font-display text-xl font-semibold text-[#181e19] mb-3">
                  Our Vision
                </h3>
                <p className="text-[#5f695f] text-base leading-relaxed">
                  To produce <strong className="text-[#181e19]">healthy foods for healthy living</strong>.
                </p>
              </div>
            </Reveal>

            <Reveal animation="fadeInUp" delay={0.1}>
              <div className="vil-card h-full bg-[#f1f6f2] border border-[#e2ebe2] p-8">
                <h3 className="font-display text-xl font-semibold text-[#181e19] mb-3">
                  Our Mission
                </h3>
                <p className="text-[#5f695f] text-base leading-relaxed">
                  To bridge the gap in food insecurity through innovative value addition and
                  exceptional services in the global agribusiness sector, while delivering{' '}
                  <strong className="text-[#181e19]">value to stakeholders</strong>.
                </p>
              </div>
            </Reveal>

            <Reveal animation="fadeInUp" delay={0.16}>
              <div className="vil-card h-full bg-[#f1f6f2] border border-[#e2ebe2] p-8">
                <h3 className="font-display text-xl font-semibold text-[#181e19] mb-3">
                  Core Values
                </h3>
                <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm font-display font-medium text-[#181e19]">
                  {ABOUT_CORE_VALUES.map((val) => (
                    <li key={val} className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#1ecd56] shrink-0" />
                      <span>{val}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 5. MEET OUR CEO */}
      <section className="py-20 md:py-24 bg-[#f1f6f2] overflow-x-clip">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <Reveal animation="fadeInLeft" className="lg:col-span-5">
              <div className="group overflow-hidden border border-[#e2ebe2] bg-white shadow-sm">
                <SafeImage
                  src={ASSETS.ceoPortrait}
                  alt={`${settings.ceoName} — ${settings.ceoTitle}`}
                  loading="lazy"
                  className="w-full aspect-[3/4] object-cover object-top vil-img-zoom"
                />
              </div>
            </Reveal>

            <Reveal animation="fadeInRight" delay={0.1} className="lg:col-span-7">
              <AnimatedRule className="w-14 h-[2px] bg-[#1ecd56] mb-4" />
              <h2 className="font-display text-2xl sm:text-3xl lg:text-[36px] font-semibold text-[#181e19] leading-tight">
                Meet Our CEO – {settings.ceoName}
              </h2>
              <div className="mt-6 space-y-4 text-[#5f695f] text-base leading-[1.82]">
                <p>{settings.ceoBio1}</p>
                <p>{settings.ceoBio2}</p>
                <p className="pt-1 text-[#181e19] font-medium">
                  To learn more about our CEO’s accomplishments and professional journey, please
                  explore his resume.
                </p>
              </div>

              <div className="mt-6">
                <a
                  href={ASSETS.ceoResumePdf}
                  download="ADETOYI-EZEKIEL-OLABODE.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="vil-btn-solid"
                >
                  <Download className="w-4 h-4" />
                  <span>Click here to Download</span>
                </a>
              </div>

              {/* CEO Signature Lockup */}
              <div className="mt-8 pt-6 border-t border-[#d8e3d8] flex flex-wrap items-center gap-5">
                <img
                  src={ASSETS.ceoSignature}
                  alt={`Signature of ${settings.ceoName}`}
                  referrerPolicy="no-referrer"
                  className="h-14 w-auto object-contain"
                />
                <div>
                  <p className="font-display text-base font-semibold text-[#181e19]">
                    {settings.ceoName}
                  </p>
                  <p className="font-display text-xs text-[#5f695f]">{settings.ceoTitle}</p>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 6. SIX (6) REASONS WHY CHOOSE US */}
      <section className="py-20 md:py-24 bg-white">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <Reveal animation="fadeInLeft">
            <AnimatedRule className="w-14 h-[2px] bg-[#1ecd56] mb-4" />
            <h2 className="font-display text-3xl sm:text-[40px] font-semibold text-[#181e19] mb-12">
              Six(6) Reasons why Choose us
            </h2>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {ABOUT_WHY_CHOOSE_US.map((reason, idx) => (
              <Reveal key={reason.title} animation="fadeInUp" delay={idx * 0.06}>
                <div className="group vil-card h-full bg-[#f8f7f2] border border-[#e2ebe2] p-7">
                  <div className="w-12 h-12 bg-white border border-[#e2ebe2] flex items-center justify-center mb-5 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105 group-hover:border-[#1ecd56]/50">
                    <ReasonIcon name={reason.icon} />
                  </div>
                  <h3 className="font-display text-lg font-semibold text-[#181e19] mb-2.5 transition-colors duration-200 group-hover:text-[#1ecd56]">
                    {reason.title}
                  </h3>
                  <p className="text-sm sm:text-[15px] leading-relaxed text-[#5f695f]">
                    {reason.description}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 7. OPERATIONS PHOTO CAROUSEL & PARTNERSHIP CALLOUT */}
      <section className="py-20 md:py-24 bg-[#f1f6f2]">
        <div className="max-w-[1000px] mx-auto px-5 sm:px-8">
          <Reveal animation="scaleIn">
            <div
              onMouseEnter={() => setPaused(true)}
              onMouseLeave={() => setPaused(false)}
              className="relative overflow-hidden border border-[#e2ebe2] bg-[#181e19] aspect-[16/10] sm:aspect-[16/9]"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeSlide.src}
                  initial={{ opacity: 0, scale: 1.03 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.99 }}
                  transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute inset-0"
                >
                  <SafeImage
                    src={activeSlide.src}
                    alt={activeSlide.alt}
                    className="w-full h-full object-cover"
                  />
                </motion.div>
              </AnimatePresence>

              <button
                type="button"
                onClick={prevSlide}
                aria-label="Previous photo"
                className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-[#181e19]/75 hover:bg-[#1ecd56] text-white flex items-center justify-center transition-all duration-200 hover:scale-105 cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={nextSlide}
                aria-label="Next photo"
                className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-[#181e19]/75 hover:bg-[#1ecd56] text-white flex items-center justify-center transition-all duration-200 hover:scale-105 cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center justify-center gap-2.5 mt-5">
              {ABOUT_CAROUSEL_IMAGES.map((img, i) => (
                <button
                  key={img.src}
                  type="button"
                  onClick={() => setSlide(i)}
                  aria-label={`View slide ${i + 1}`}
                  className={`h-2.5 rounded-full transition-all duration-300 cursor-pointer ${
                    i === slide ? 'w-8 bg-[#1ecd56]' : 'w-2.5 bg-[#a4b6a4] hover:bg-[#56b259]'
                  }`}
                />
              ))}
            </div>

            <Reveal animation="fadeInUp" delay={0.1} className="mt-10 text-center max-w-2xl mx-auto">
              <p className="text-[#181e19] text-base sm:text-lg leading-relaxed font-medium">
                Looking for a reputable agricultural firm to invest in or purchase large quantities
                of farm produce? Look no further—contact {settings.companyName} today. We are
                trusted, reputable, and driven by results.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-4">
                <button
                  type="button"
                  onClick={() => navigate('/contact-us')}
                  className="vil-btn-solid group"
                >
                  <span>Contact Us Today</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/our-products', 'request-form')}
                  className="vil-btn-outline"
                >
                  Request Bulk Supply
                </button>
              </div>
            </Reveal>
          </Reveal>
        </div>
      </section>

      {/* 8. SUBSCRIBE */}
      <SubscribeSection source="about" />
    </div>
  );
}
