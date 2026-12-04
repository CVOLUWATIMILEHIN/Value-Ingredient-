import { lazy, Suspense, useEffect, useMemo } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { RouterProvider, useRouter } from './context/RouterContext';
import { CmsProvider, useCms } from './context/CmsContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { WhatsAppFloat } from './components/WhatsAppFloat';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { ProductsPage } from './pages/ProductsPage';
import { GalleryPage } from './pages/GalleryPage';
import { ContactPage } from './pages/ContactPage';
import { BlogPage } from './pages/BlogPage';
import { DynamicCmsPage } from './pages/DynamicCmsPage';
import { trackPublicLeave, trackPublicVisit } from './utils/visitorTracking';

const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((mod) => ({ default: mod.AdminPage }))
);

function AppShell() {
  const { route } = useRouter();
  const { cms } = useCms();

  const matchedCustomPage = useMemo(() => {
    const slug = route.replace(/^\/+/, '');
    if (!slug || slug.includes('/')) return undefined;
    return (cms.pages || []).find((p) => p.status === 'published' && p.slug === slug);
  }, [route, cms.pages]);

  const blogSlug = useMemo(() => {
    if (route.startsWith('/blog/')) {
      return route.slice('/blog/'.length).replace(/\/+$/, '');
    }
    return undefined;
  }, [route]);

  const matchedPost = useMemo(() => {
    if (!blogSlug) return undefined;
    return (cms.posts || []).find((p) => p.status === 'published' && p.slug === blogSlug);
  }, [blogSlug, cms.posts]);

  useEffect(() => {
    const brand = cms.settings.companyName || 'Value Ingredients LTD';
    let title = `${brand} – ${cms.settings.tagline || 'Quality Farm Foods'}`;

    if (route === '/about-us') title = `About Us – ${brand}`;
    else if (route === '/our-products') title = `Our Products & Services – ${brand}`;
    else if (route === '/gallery') title = `Gallery – ${brand}`;
    else if (route === '/contact-us') title = `Contact Us – ${brand}`;
    else if (route === '/blog') title = `Blog & Recipes – ${brand}`;
    else if (matchedPost) title = `${matchedPost.title} – ${brand}`;
    else if (matchedCustomPage) title = `${matchedCustomPage.title} – ${brand}`;
    else if (route === '/admin') title = `CMS & Payment Portal – ${brand}`;

    document.title = title;

    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && matchedCustomPage?.metaDescription) {
      metaDesc.setAttribute('content', matchedCustomPage.metaDescription);
    } else if (metaDesc && matchedPost?.excerpt) {
      metaDesc.setAttribute('content', matchedPost.excerpt);
    }
  }, [route, cms.settings.companyName, cms.settings.tagline, matchedCustomPage, matchedPost]);

  useEffect(() => {
    if (route === '/admin') return;
    trackPublicVisit(route);
  }, [route]);

  useEffect(() => {
    if (route === '/admin') return;
    const handleLeave = () => {
      trackPublicLeave();
    };
    window.addEventListener('pagehide', handleLeave);
    window.addEventListener('beforeunload', handleLeave);
    return () => {
      window.removeEventListener('pagehide', handleLeave);
      window.removeEventListener('beforeunload', handleLeave);
    };
  }, [route]);

  if (route === '/admin') {
    return (
      <ErrorBoundary fallbackTitle="Admin Portal Notice">
        <Suspense
          fallback={
            <div className="min-h-screen bg-[#F5F7F5] flex items-center justify-center text-sm text-slate-600">
              Loading Admin Portal...
            </div>
          }
        >
          <AdminPage />
        </Suspense>
      </ErrorBoundary>
    );
  }

  const renderPage = () => {
    if (route === '/about-us') return <AboutPage />;
    if (route === '/our-products') return <ProductsPage />;
    if (route === '/gallery') return <GalleryPage />;
    if (route === '/contact-us') return <ContactPage />;
    if (route === '/blog') return <BlogPage />;
    if (blogSlug) return <BlogPage slug={blogSlug} />;
    if (matchedCustomPage) return <DynamicCmsPage page={matchedCustomPage} />;
    return <HomePage />;
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#5f695f]">
      <Header />
      <main id="content" className="flex-1">
        <ErrorBoundary>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={route}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            >
              {renderPage()}
            </motion.div>
          </AnimatePresence>
        </ErrorBoundary>
      </main>
      <Footer />
      <WhatsAppFloat />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <CmsProvider>
          <RouterProvider>
            <AppShell />
          </RouterProvider>
        </CmsProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
