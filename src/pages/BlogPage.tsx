import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Calendar, User } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCms } from '../context/CmsContext';
import { useRouter } from '../context/RouterContext';
import { AnimatedRule, HeroBackdrop, Reveal } from '../components/Reveal';
import { SafeImage } from '../components/SafeImage';
import { SubscribeSection } from '../components/SubscribeSection';
import type { CmsBlogPost } from '../types/cms';

const CATEGORIES: Array<'All' | CmsBlogPost['category']> = [
  'All',
  'News',
  'Recipes',
  'Agribusiness',
  'Company Updates',
];

function formatPubDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-NG', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  } catch {
    return iso;
  }
}

export function BlogPage({ slug }: { slug?: string }) {
  const { cms } = useCms();
  const { navigate } = useRouter();
  const [selectedCategory, setSelectedCategory] = useState<'All' | CmsBlogPost['category']>('All');

  const posts = cms.posts;
  const activePost = useMemo(
    () => (slug ? posts.find((p) => p.slug === slug) : undefined),
    [posts, slug]
  );

  const filteredPosts = useMemo(
    () =>
      selectedCategory === 'All'
        ? posts
        : posts.filter((p) => p.category === selectedCategory),
    [posts, selectedCategory]
  );

  // Article Reader View (/blog/:slug)
  if (slug) {
    if (!activePost) {
      return (
        <div className="pt-32 pb-24 max-w-[900px] mx-auto px-5 sm:px-8 text-center">
          <h1 className="font-display text-3xl font-semibold text-[#181e19]">Article Not Found</h1>
          <p className="mt-3 text-[#5f695f]">
            The article you are looking for may have been unpublished or moved.
          </p>
          <button
            type="button"
            onClick={() => navigate('/blog')}
            className="vil-btn-solid mt-6"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to News &amp; Recipes
          </button>
        </div>
      );
    }

    const paragraphs = activePost.content
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);

    return (
      <div>
        <section className="relative min-h-[380px] sm:min-h-[440px] flex items-end overflow-hidden bg-[#181e19]">
          <HeroBackdrop
            imageUrl={activePost.coverImage}
            overlayClassName="bg-gradient-to-t from-[#181e19]/92 via-[#181e19]/70 to-[#181e19]/55"
          />
          <div className="relative z-10 max-w-[920px] w-full mx-auto px-5 sm:px-8 pt-32 pb-12">
            <Reveal animation="fadeInDown" immediate delay={0.02}>
              <button
                type="button"
                onClick={() => navigate('/blog')}
                className="inline-flex items-center gap-1.5 text-sm font-display font-medium text-[#1ecd56] hover:underline mb-4 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                All Articles
              </button>
              <p className="font-display text-xs uppercase tracking-widest text-[#1ecd56] font-semibold">
                {activePost.category}
              </p>
            </Reveal>
            <Reveal animation="fadeInUp" immediate delay={0.08}>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-[46px] font-semibold text-white leading-tight mt-2">
                {activePost.title}
              </h1>
            </Reveal>
            <Reveal animation="fadeInUp" immediate delay={0.16}>
              <div className="mt-5 flex flex-wrap items-center gap-5 text-xs sm:text-sm text-white/80 font-display">
                <span className="inline-flex items-center gap-1.5">
                  <User className="w-4 h-4 text-[#1ecd56]" />
                  {activePost.author}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-[#1ecd56]" />
                  {formatPubDate(activePost.publishedAt)}
                </span>
              </div>
            </Reveal>
          </div>
        </section>

        <article className="py-16 md:py-20 bg-white">
          <div className="max-w-[820px] mx-auto px-5 sm:px-8 space-y-6 text-[#3e473e] text-base sm:text-[17px] leading-[1.85]">
            <Reveal animation="fadeInUp" delay={0.05}>
              <p className="font-display text-lg sm:text-xl font-medium text-[#181e19] leading-relaxed bg-[#f1f6f2] border border-[#e2ebe2] p-6">
                {activePost.excerpt}
              </p>
            </Reveal>
            {paragraphs.map((para, idx) => (
              <Reveal key={idx} animation="fadeInUp" delay={Math.min(0.2, idx * 0.04)}>
                <p>{para}</p>
              </Reveal>
            ))}

            <div className="pt-8 mt-10 border-t border-[#e2ebe2] flex flex-wrap items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => navigate('/blog')}
                className="vil-btn-outline"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Blog
              </button>
              <button
                type="button"
                onClick={() => navigate('/our-products', 'request-form')}
                className="vil-btn-solid group"
              >
                <span>Order Royal Value Foods</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
              </button>
            </div>
          </div>
        </article>

        <SubscribeSection source="blog-article" />
      </div>
    );
  }

  // Blog Listing View (/blog)
  return (
    <div>
      <section className="relative min-h-[340px] sm:min-h-[380px] flex items-center overflow-hidden bg-[#181e19]">
        <HeroBackdrop imageUrl={cms.settings.heroBgImage} overlayClassName="bg-[#181e19]/78" />
        <div className="relative z-10 max-w-[1200px] w-full mx-auto px-5 sm:px-8 pt-28 pb-14">
          <Reveal animation="fadeInDown" immediate delay={0.02}>
            <p className="font-display text-sm font-semibold text-[#1ecd56] tracking-wide">
              News, Recipes &amp; Insights
            </p>
          </Reveal>
          <AnimatedRule immediate delay={0.08} className="w-14 h-[2px] bg-[#1ecd56] my-3.5" />
          <Reveal animation="fadeInUp" immediate delay={0.1}>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold text-white leading-tight">
              Agribusiness Journal &amp; Recipes
            </h1>
          </Reveal>
          <Reveal animation="fadeInUp" immediate delay={0.18}>
            <p className="mt-4 max-w-2xl text-white/85 text-base leading-relaxed">
              Stories from our farms in Ekiti State, wholesome Royal Value Foods recipes, and
              updates on food security across Nigeria and the diaspora.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="py-16 md:py-20 bg-white">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <Reveal animation="fadeInUp">
            <div className="flex flex-wrap items-center gap-2.5 mb-10">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`font-display text-sm font-medium px-4 py-2 border transition-all duration-200 cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-[#1ecd56] border-[#1ecd56] text-white shadow-xs'
                      : 'bg-white border-[#e2ebe2] text-[#181e19] hover:border-[#1ecd56]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </Reveal>

          <AnimatePresence mode="wait">
            <motion.div
              key={selectedCategory}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            >
              {filteredPosts.length === 0 ? (
                <div className="bg-[#f1f6f2] border border-[#e2ebe2] p-12 text-center">
                  <p className="font-display text-lg font-semibold text-[#181e19]">
                    No published articles in this category yet.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {filteredPosts.map((post, idx) => (
                    <Reveal key={post.id} animation="fadeInUp" delay={(idx % 3) * 0.06}>
                      <article className="group vil-card h-full bg-white border border-[#e2ebe2] flex flex-col overflow-hidden">
                        <button
                          type="button"
                          onClick={() => navigate(`/blog/${post.slug}`)}
                          className="aspect-[16/10] w-full overflow-hidden bg-[#f1f6f2] cursor-pointer"
                        >
                          <SafeImage
                            src={post.coverImage}
                            alt={post.title}
                            loading="lazy"
                            className="w-full h-full object-cover vil-img-zoom"
                          />
                        </button>
                        <div className="p-6 flex-1 flex flex-col justify-between">
                          <div>
                            <div className="flex items-center justify-between gap-2 text-xs font-display text-[#5f695f] mb-3">
                              <span className="font-semibold text-[#1ecd56] uppercase tracking-wide">
                                {post.category}
                              </span>
                              <span>{formatPubDate(post.publishedAt)}</span>
                            </div>
                            <h2 className="font-display text-xl font-semibold text-[#181e19] leading-snug group-hover:text-[#1ecd56] transition-colors duration-200">
                              <button
                                type="button"
                                onClick={() => navigate(`/blog/${post.slug}`)}
                                className="text-left cursor-pointer"
                              >
                                {post.title}
                              </button>
                            </h2>
                            <p className="mt-3 text-sm text-[#5f695f] leading-relaxed line-clamp-3">
                              {post.excerpt}
                            </p>
                          </div>
                          <div className="mt-6 pt-4 border-t border-[#e2ebe2] flex items-center justify-between">
                            <span className="text-xs font-display text-[#5f695f]">{post.author}</span>
                            <button
                              type="button"
                              onClick={() => navigate(`/blog/${post.slug}`)}
                              className="inline-flex items-center gap-1 font-display text-sm font-semibold text-[#1ecd56] hover:underline cursor-pointer"
                            >
                              <span>Read Article</span>
                              <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                            </button>
                          </div>
                        </div>
                      </article>
                    </Reveal>
                  ))}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      <SubscribeSection source="blog" />
    </div>
  );
}
