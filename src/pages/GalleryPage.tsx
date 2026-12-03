import { useEffect, useState } from 'react';
import { X, ChevronLeft, ChevronRight, ShoppingBag, Maximize2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ASSETS } from '../data/siteData';
import { useRouter } from '../context/RouterContext';
import { useCms } from '../context/CmsContext';
import { Reveal } from '../components/Reveal';
import { SafeImage } from '../components/SafeImage';
import { SubscribeSection } from '../components/SubscribeSection';

const CATEGORIES = ['All', 'Products', 'Operations', 'Farm & Field'] as const;
type CategoryFilter = (typeof CATEGORIES)[number];

export function GalleryPage() {
  const { navigate } = useRouter();
  const { cms } = useCms();
  const [filter, setFilter] = useState<CategoryFilter>('All');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const visiblePhotos =
    filter === 'All'
      ? cms.gallery
      : cms.gallery.filter((photo) => photo.category === filter);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) => (prev === null ? null : (prev + 1) % visiblePhotos.length));
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + visiblePhotos.length) % visiblePhotos.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex, visiblePhotos.length]);

  const openPhoto = (idx: number) => setLightboxIndex(idx);
  const activePhoto = lightboxIndex !== null ? visiblePhotos[lightboxIndex] : null;

  return (
    <div>
      {/* 1. HERO BANNER */}
      <section
        className="relative min-h-[400px] md:min-h-[450px] flex items-center bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url(${ASSETS.galleryHeroBg})` }}
      >
        <div className="absolute inset-0 bg-[#181e19]/80" aria-hidden="true" />
        <div className="relative z-10 max-w-[1200px] w-full mx-auto px-5 sm:px-8 pt-28 pb-16">
          <Reveal animation="fadeInUp" immediate className="max-w-3xl">
            <div className="w-16 h-[3px] bg-[#1ecd56] mb-5" />
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-semibold text-white leading-tight">
              Our Products are Approved
            </h1>
            <p className="mt-5 text-white/90 text-base sm:text-[17px] leading-[1.78]">
              All products from {cms.settings.companyName} are approved by the National Agency for
              Food and Drug Administration and Control (NAFDAC), ensuring compliance with safety and
              quality standards.
            </p>
          </Reveal>
        </div>
      </section>

      {/* 2. PHOTO GALLERY GRID */}
      <section className="py-16 md:py-24 bg-white">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-10 pb-6 border-b border-[#e2ebe2]">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#181e19]">
                Photo Gallery
              </h2>
              <p className="text-sm text-[#5f695f] mt-1">
                Explore our Royal Value Foods range, processing facility, and farm operations.
              </p>
            </div>
            <div
              role="tablist"
              aria-label="Filter gallery by category"
              className="inline-flex flex-wrap items-center gap-1.5 p-1 bg-[#f1f6f2] border border-[#e2ebe2]"
            >
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={filter === cat}
                  onClick={() => {
                    setFilter(cat);
                    setLightboxIndex(null);
                  }}
                  className={`px-4 py-2 font-display text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    filter === cat
                      ? 'bg-[#1ecd56] text-white'
                      : 'text-[#5f695f] hover:text-[#181e19]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {visiblePhotos.map((photo, idx) => {
              const isWide = filter === 'All' && (idx === 0 || idx === 4);
              return (
                <Reveal
                  key={photo.id}
                  animation="fadeInUp"
                  delay={(idx % 3) * 0.06}
                  className={isWide ? 'sm:col-span-2 lg:col-span-3' : ''}
                >
                  <button
                    type="button"
                    onClick={() => openPhoto(idx)}
                    className="group relative block w-full overflow-hidden border border-[#e2ebe2] bg-[#f1f6f2] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1ecd56] cursor-pointer"
                  >
                    <div
                      className={`w-full overflow-hidden ${
                        isWide ? 'aspect-[16/9] max-h-[540px]' : 'aspect-[4/5]'
                      }`}
                    >
                      <SafeImage
                        src={photo.src}
                        alt={photo.caption}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-t from-[#181e19]/80 via-[#181e19]/15 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-250 flex flex-col justify-between p-5">
                      <div className="self-end w-10 h-10 rounded-full bg-white/15 backdrop-blur-xs text-white flex items-center justify-center">
                        <Maximize2 className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="font-display text-xs text-[#1ecd56] font-medium">
                          {photo.category}
                        </p>
                        <p className="font-display text-sm sm:text-base font-medium text-white mt-0.5">
                          {photo.caption}
                        </p>
                      </div>
                    </div>
                  </button>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. ONLINE STORE CTA */}
      <section className="py-16 bg-[#f1f6f2] border-t border-[#e2ebe2]">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <Reveal animation="fadeInLeft">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 bg-white border border-[#e2ebe2] p-8 sm:p-10">
              <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#181e19] max-w-2xl">
                Visit our Online Store to explore and order your favorite items with ease!
              </h3>
              <button
                type="button"
                onClick={() => navigate('/our-products', 'request-form')}
                className="vil-btn-solid shrink-0"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Online Store</span>
              </button>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 4. SUBSCRIBE */}
      <SubscribeSection source="gallery" />

      {/* LIGHTBOX MODAL */}
      <AnimatePresence>
        {activePhoto && lightboxIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setLightboxIndex(null)}
            className="fixed inset-0 z-50 bg-[#181e19]/92 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
          >
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              aria-label="Close image viewer"
              className="absolute top-4 right-4 sm:top-6 sm:right-6 w-11 h-11 rounded-full bg-white/10 hover:bg-[#1ecd56] text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxIndex(
                  (lightboxIndex - 1 + visiblePhotos.length) % visiblePhotos.length
                );
              }}
              aria-label="Previous photo"
              className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/10 hover:bg-[#1ecd56] text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>

            <div
              onClick={(e) => e.stopPropagation()}
              className="max-w-4xl w-full flex flex-col items-center"
            >
              <img
                src={activePhoto.src}
                alt={activePhoto.caption}
                referrerPolicy="no-referrer"
                className="max-h-[76vh] w-auto object-contain border border-white/15 shadow-2xl"
              />
              <div className="mt-4 text-center">
                <p className="font-display text-sm sm:text-base font-medium text-white">
                  {activePhoto.caption}
                </p>
                <p className="font-display text-xs text-white/60 mt-1 tabular-nums">
                  {lightboxIndex + 1} / {visiblePhotos.length}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxIndex((lightboxIndex + 1) % visiblePhotos.length);
              }}
              aria-label="Next photo"
              className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/10 hover:bg-[#1ecd56] text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
