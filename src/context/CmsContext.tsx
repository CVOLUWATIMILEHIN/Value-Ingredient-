import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  ASSETS,
  CONTACT_INFO,
  GALLERY_PHOTOS,
  HIGHLIGHTED_PRODUCTS,
  HOME_PRODUCT_CARDS,
  HOME_TESTIMONIALS,
  SOCIAL_LINKS,
} from '../data/siteData';
import type { CmsPublicPayload } from '../types/cms';

interface CmsContextValue {
  cms: CmsPublicPayload;
  loading: boolean;
  refreshCms: () => Promise<void>;
  adminToken: string | null;
  setAdminToken: (token: string | null) => void;
}

const FALLBACK_CMS: CmsPublicPayload = {
  settings: {
    companyName: 'Value Ingredients Limited',
    tagline: 'Quality Farm Foods',
    logoUrl: ASSETS.logoSmall,
    footerCopyright: 'Copyright © 2026 Value Ingredients Limited',
    showBlogInNav: true,
    heroKicker: 'Welcome to',
    heroTitle: 'Value Ingredients Limited',
    heroSubtitle:
      'At Value Ingredients Limited, we are driven by a passion to combat food insecurity and promote sustainable agribusiness in Nigeria and beyond. Since our incorporation in 2013, we have been at the forefront of food production, processing, and trading, offering high-quality food products and feed ingredients that meet both local and international standards.',
    heroBgImage: ASSETS.heroHomeBg,
    storyKicker: 'Our Story',
    storyHeading:
      'Nourishing Lives, Empowering Agriculture – From Farm to Table, We Deliver Quality You Can Trust',
    storyParagraph1:
      'Value Ingredients LTD was born out of a passion to solve Nigeria’s food insecurity challenges through innovation, dedication, and excellence. Founded in 2013 by Dr. Olabode Adetoyi, an accomplished agribusiness expert with over 28 years of global experience, our journey began with the importation of feed ingredients and evolved into full-scale farming, food processing, and agribusiness consulting.',
    storyParagraph2:
      'From humble beginnings, we’ve grown into a trusted name in the agro-allied industry — committed to producing nutritious foods, empowering farmers, reducing post-harvest losses, and building a healthier nation. At Value Ingredients, we don’t just process food — we create value, one product at a time.',
    storyImage: ASSETS.storyImage,
    aboutIntro:
      'We are the proud makers of Royal Value Foods – a premium line of nutritious, locally sourced, and expertly processed food items like Gaari, Odorless Fufu, Plantain Flour, Poundo Yam, Beans Flour, and more. Our mission is to turn Nigeria’s rich agricultural resources into finished products that nourish families, support farmers, and drive economic growth.',
    aboutGoalHeading:
      'to be a catalyst for food security by transforming locally sourced raw materials into healthy, accessible, and sustainable food products.',
    aboutGoalBody1:
      'With over 1,200 hectares of farmland and a state-of-the-art processing facility, we are committed to backward integration, ensuring full control of our value chain — from planting to processing to packaging.',
    aboutGoalBody2:
      'Whether you are a retailer, distributor, international buyer, or development partner, Value Ingredients LTD is your trusted partner for sustainable agribusiness, innovative food processing, and reliable supply of agro products.',
    ceoName: 'Dr. Ezekiel Olabode Adetoyi',
    ceoTitle: 'CEO Value Ingredients Limited',
    ceoBio1:
      'Dr. Adetoyi, Ezekiel Olabode is an accomplished agribusiness expert, entrepreneur, and visionary leader with over 28 years of hands-on experience in the agriculture and food processing industry. A seasoned professional with degrees in Agriculture and Animal Science, he has traveled across all six continents, consulting and training on various agricultural projects globally.',
    ceoBio2:
      'As the founder and CEO of Value Ingredients LTD, Dr. Adetoyi is passionate about solving food insecurity through innovation, sustainable farming, and value-added processing. With over 70 local and international awards, his contributions to the agricultural sector have earned him recognition as a trusted voice and driving force in agro-industrial transformation in Nigeria and beyond.',
    subscribeTitle: 'Subscribe To Get Special Offer',
    subscribeDescription:
      'Join our mailing list to enjoy exclusive deals, early access to new products, and special subscriber-only discounts. Stay updated with healthy food tips, recipes, and more — straight to your inbox.',
    factoryAddress: CONTACT_INFO.factoryAddress,
    lagosAddress: CONTACT_INFO.lagosAddress,
    ukAddress: CONTACT_INFO.ukAddress,
    nigeriaPhones: CONTACT_INFO.nigeriaPhones,
    ukPhone: CONTACT_INFO.ukPhone,
    primaryEmail: CONTACT_INFO.primaryEmail,
    allEmails: CONTACT_INFO.allEmails,
    socialLinks: { ...SOCIAL_LINKS },
    bankDetails: {
      bankName: 'Zenith Bank PLC',
      accountName: 'Value Ingredients Limited',
      accountNumber: '1015382991',
      instructions:
        'Transfer the total order amount to our Zenith Bank account above, then upload your payment receipt screenshot or enter your transaction reference for instant AI verification.',
    },
  },
  products: HOME_PRODUCT_CARDS.map((card, idx) => ({
    id: `prod-${idx + 1}`,
    name: card.title.replace(/^VIL Royal Value\s*/i, ''),
    shortTitle: card.title,
    category: 'Grains & Flours',
    description: HIGHLIGHTED_PRODUCTS[idx]?.description || 'NAFDAC-accredited natural food staple.',
    priceNgn: 5000 + idx * 1000,
    unitLabel: 'per 5 kg pack',
    packagingSizes: ['1 kg', '5 kg', '10 kg', 'Bulk order'],
    image: card.image,
    featuredOnHome: true,
    highlighted: true,
    inStock: true,
  })),
  services: [],
  testimonials: HOME_TESTIMONIALS.map((t, idx) => ({
    id: `test-${idx + 1}`,
    quote: t.quote,
    author: t.author,
    role: 'Verified Royal Value Foods Customer',
    featuredOnHome: true,
  })),
  gallery: GALLERY_PHOTOS.map((g, idx) => ({
    id: `gal-${idx + 1}`,
    src: g.src,
    caption: g.caption,
    category: g.category as 'Products' | 'Operations' | 'Farm & Field',
  })),
  pages: [],
  posts: [],
};

const CmsContext = createContext<CmsContextValue>({
  cms: FALLBACK_CMS,
  loading: false,
  refreshCms: async () => {},
  adminToken: null,
  setAdminToken: () => {},
});

export function CmsProvider({ children }: { children: React.ReactNode }) {
  const [cms, setCms] = useState<CmsPublicPayload>(FALLBACK_CMS);
  const [loading, setLoading] = useState(true);
  // Keep admin token strictly in React memory (never localStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);

  const refreshCms = useCallback(async () => {
    try {
      const res = await fetch('/api/cms/public');
      const json = await res.json();
      if (res.ok && json.ok && json.data) {
        setCms({
          ...FALLBACK_CMS,
          ...json.data,
          settings: { ...FALLBACK_CMS.settings, ...(json.data.settings || {}) },
          pages: Array.isArray(json.data.pages) ? json.data.pages : [],
          posts: Array.isArray(json.data.posts) ? json.data.posts : [],
        });
      }
    } catch {
      // Retain fallback or previous state if offline
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshCms();
  }, [refreshCms]);

  return (
    <CmsContext.Provider value={{ cms, loading, refreshCms, adminToken, setAdminToken }}>
      {children}
    </CmsContext.Provider>
  );
}

export function useCms() {
  return useContext(CmsContext);
}
