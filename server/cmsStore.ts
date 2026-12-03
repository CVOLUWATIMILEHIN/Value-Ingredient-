import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import type {
  AdminRole,
  AdminSessionRecord,
  AdminUserPublic,
  AuditLogEntry,
  CmsBlogPost,
  CmsCustomPage,
  CmsGalleryItem,
  CmsMediaItem,
  CmsProduct,
  CmsPublicPayload,
  CmsService,
  CmsSiteSettings,
  CmsTestimonial,
  ContactRecord,
  OrderRecord,
  SubscriberRecord,
  VisitorSessionRecord,
} from '../src/types/cms.ts';

export interface AdminCredential {
  salt: string;
  hash: string;
  updatedAt: string;
}

export interface AdminUserRecord {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  active: boolean;
  password: AdminCredential;
  createdAt: string;
  lastLoginAt?: string;
  createdBy?: string;
}

export interface DatabaseSchema {
  sessionSecret?: string;
  revokedSessionIds?: string[];
  adminCredential: AdminCredential | null;
  adminUsers: AdminUserRecord[];
  settings: CmsSiteSettings;
  products: CmsProduct[];
  services: CmsService[];
  testimonials: CmsTestimonial[];
  gallery: CmsGalleryItem[];
  pages: CmsCustomPage[];
  posts: CmsBlogPost[];
  media: CmsMediaItem[];
  orders: OrderRecord[];
  contacts: ContactRecord[];
  subscribers: SubscriberRecord[];
  auditLogs: AuditLogEntry[];
  adminSessions: AdminSessionRecord[];
  visitorSessions: VisitorSessionRecord[];
}

export const IS_SERVERLESS = Boolean(
  process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.NOW_REGION
);
const BUNDLED_DATA_DIR = path.resolve(process.cwd(), 'data');
const BUNDLED_DB_FILE = path.join(BUNDLED_DATA_DIR, 'cms-db.json');
const DATA_DIR = IS_SERVERLESS ? path.join(os.tmpdir(), 'vil-data') : BUNDLED_DATA_DIR;
const DB_FILE = path.join(DATA_DIR, 'cms-db.json');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');

function createDefaultDatabase(): DatabaseSchema {
  return {
    sessionSecret: crypto.randomBytes(32).toString('hex'),
    revokedSessionIds: [],
    adminCredential: null,
    adminUsers: [],
    settings: {
      companyName: 'Value Ingredients Limited',
      tagline: 'Quality Farm Foods',
      logoUrl: '/src/assets/vil/cropped-VALUE-INGREDIENTS-1-180x60.png',
      footerCopyright: 'Copyright © 2026 Value Ingredients Limited',
      showBlogInNav: true,
      heroKicker: 'Welcome to',
      heroTitle: 'Value Ingredients Limited',
      heroSubtitle:
        'At Value Ingredients Limited, we are driven by a passion to combat food insecurity and promote sustainable agribusiness in Nigeria and beyond. Since our incorporation in 2013, we have been at the forefront of food production, processing, and trading, offering high-quality food products and feed ingredients that meet both local and international standards.',
      heroBgImage: '/src/assets/vil/horticulture-greenhouse-hero-background.jpg',
      storyKicker: 'Our Story',
      storyHeading:
        'Nourishing Lives, Empowering Agriculture – From Farm to Table, We Deliver Quality You Can Trust',
      storyParagraph1:
        'Value Ingredients LTD was born out of a passion to solve Nigeria’s food insecurity challenges through innovation, dedication, and excellence. Founded in 2013 by Dr. Olabode Adetoyi, an accomplished agribusiness expert with over 28 years of global experience, our journey began with the importation of feed ingredients and evolved into full-scale farming, food processing, and agribusiness consulting.',
      storyParagraph2:
        'From humble beginnings, we’ve grown into a trusted name in the agro-allied industry — committed to producing nutritious foods, empowering farmers, reducing post-harvest losses, and building a healthier nation. At Value Ingredients, we don’t just process food — we create value, one product at a time.',
      storyImage: '/src/assets/vil/IMG-20250303-WA0021-1024x683.jpg',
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
      factoryAddress: 'Oodua Textile Industry Compound, Old Iyin Road, Ado-Ekiti, Ekiti State Nigeria',
      lagosAddress: 'Suite 109, All Seasons Place, Beside Road Safety Office, Ojodu Berger, Lagos State Nigeria',
      ukAddress: '22, Varna Street, Openshaw, Manchester, United Kingdom',
      nigeriaPhones: ['+234 803 322 5333', '+234 813 562 9407', '+234 707 159 8695'],
      ukPhone: '+44 794 4343980',
      primaryEmail: 'info@valueingredientsltd.ng',
      allEmails: [
        'info@valueingredientsltd.ng',
        'contact@valueingredientsltd.ng',
        'bodeadetoyi@valueingredientsltd.ng',
        'ayofalade@valueingredientsltd.ng',
        'seyialade@valueingredientsltd.ng',
      ],
      socialLinks: {
        facebook: 'https://www.facebook.com/profile.php?id=61575883785350',
        instagram: 'https://www.instagram.com/value_ingredientsltd?igsh=ZzFib2QxZGJlZmxw',
        tiktok: 'https://www.tiktok.com/@value_ingredientsltd?_t=ZM-8wVng90vCBK&_r=1',
        x: 'https://x.com/VIngredien53280',
        whatsapp: 'https://wa.me/2347071598695',
        farmVideo: 'https://www.facebook.com/share/v/1AbuDFzySs/',
      },
      bankDetails: {
        bankName: 'Zenith Bank PLC',
        accountName: 'Value Ingredients Limited',
        accountNumber: '1015382991',
        instructions:
          'Transfer the total order amount to our Zenith Bank account above, then upload your payment receipt screenshot or enter your transaction reference for instant AI verification.',
      },
    },
    products: [
      {
        id: 'prod-garri',
        name: 'Royal GARRI',
        shortTitle: 'VIL Royal Value Garri',
        category: 'Grains & Flours',
        description:
          'A widely consumed staple in Nigeria, Garri is a processed cassava product often referred to as "the common man’s food". Hygienically processed, crisp, and sand-free.',
        priceNgn: 4500,
        unitLabel: 'per 5 kg pack',
        packagingSizes: ['1 kg', '5 kg', '10 kg', 'Bulk order'],
        image: '/src/assets/vil/WhatsApp-Image-2025-05-22-at-4.55.27-PM-682x1024.jpeg',
        featuredOnHome: true,
        highlighted: true,
        inStock: true,
      },
      {
        id: 'prod-plantain-flour',
        name: 'Plantain Flour',
        shortTitle: 'VIL Royal Value Plantain Flour',
        category: 'Grains & Flours',
        description:
          '100% natural unripe plantain flour in high demand both locally and internationally. Rich in iron and dietary fiber, particularly recommended for diabetic patients.',
        priceNgn: 7500,
        unitLabel: 'per 5 kg pack',
        packagingSizes: ['1 kg', '5 kg', '10 kg', 'Bulk order'],
        image: '/src/assets/vil/WhatsApp-Image-2025-05-22-at-4.55.26-PM-2-682x1024.jpeg',
        featuredOnHome: true,
        highlighted: true,
        inStock: true,
      },
      {
        id: 'prod-poundo-yam',
        name: 'Poundo Yam',
        shortTitle: 'VIL Royal Value Poundo Yam',
        category: 'Swallow Staples',
        description:
          'Instant yam flour that provides a convenient alternative to traditional pounded yam. High in fiber and protein, yet low in fat and calories.',
        priceNgn: 9000,
        unitLabel: 'per 5 kg pack',
        packagingSizes: ['1 kg', '5 kg', '10 kg', 'Bulk order'],
        image: '/src/assets/vil/WhatsApp-Image-2025-05-22-at-4.55.26-PM-1-682x1024.jpeg',
        featuredOnHome: true,
        highlighted: true,
        inStock: true,
      },
      {
        id: 'prod-nafdac-bundle',
        name: 'Royal Value Family Variety Pack',
        shortTitle: 'VIL Royal Value NAFDAC Accredited Products',
        category: 'Swallow Staples',
        description:
          'Curated NAFDAC-accredited bundle featuring our flagship Garri, Poundo Yam, Odorless Fufu, and Unripe Plantain Flour.',
        priceNgn: 24000,
        unitLabel: 'per 4-item carton',
        packagingSizes: ['5 kg', '10 kg', 'Bulk order'],
        image: '/src/assets/vil/WhatsApp-Image-2025-05-22-at-4.55.26-PM-1024x682.jpeg',
        featuredOnHome: true,
        highlighted: false,
        inStock: true,
      },
      {
        id: 'prod-ogi',
        name: 'Dry Powdered Ogi (Maize Custard)',
        shortTitle: 'VIL Royal Value Ogi Dry Powder',
        category: 'Snacks & Pap',
        description:
          'A traditional Nigerian breakfast made from clean fermented maize, dehydrated hygienically, and especially favored by nursing mothers for babies and families.',
        priceNgn: 5000,
        unitLabel: 'per 5 kg pack',
        packagingSizes: ['1 kg', '5 kg', '10 kg', 'Bulk order'],
        image: '/src/assets/vil/WhatsApp-Image-2025-05-22-at-4.55.25-PM-1-682x1024.jpeg',
        featuredOnHome: true,
        highlighted: true,
        inStock: true,
      },
      {
        id: 'prod-fufu',
        name: 'Odorless Fufu Powder',
        shortTitle: 'VIL Royal Value Fufu Flour',
        category: 'Swallow Staples',
        description:
          'A smooth staple derived from cassava, low in cholesterol and rich in potassium, offering a cleaner, odor-free alternative to traditional fufu.',
        priceNgn: 5500,
        unitLabel: 'per 5 kg pack',
        packagingSizes: ['1 kg', '5 kg', '10 kg', 'Bulk order'],
        image: '/src/assets/vil/WhatsApp-Image-2025-05-22-at-4.55.25-PM-682x1024.jpeg',
        featuredOnHome: true,
        highlighted: true,
        inStock: true,
      },
      {
        id: 'prod-yam-flour',
        name: 'Yam Flour (Elubo)',
        shortTitle: 'Royal Value Yam Flour (Elubo)',
        category: 'Swallow Staples',
        description:
          'Used to make Amala, a traditional delicacy popular in Southwestern Nigeria. Finely milled and hygienically packaged with zero chemical preservatives.',
        priceNgn: 8000,
        unitLabel: 'per 5 kg pack',
        packagingSizes: ['1 kg', '5 kg', '10 kg', 'Bulk order'],
        image: '/src/assets/vil/Untitled-design-3.png',
        featuredOnHome: false,
        highlighted: true,
        inStock: true,
      },
      {
        id: 'prod-beans-flour',
        name: 'Beans Flour',
        shortTitle: 'Royal Value Beans Flour',
        category: 'Grains & Flours',
        description:
          'Cleaned, dehulled, and finely milled cowpea flour for quick, nutritious Moin Moin and Akara without hours of manual peeling.',
        priceNgn: 8500,
        unitLabel: 'per 5 kg pack',
        packagingSizes: ['1 kg', '5 kg', '10 kg', 'Bulk order'],
        image: '/src/assets/vil/IMG-20250303-WA0021-1024x683.jpg',
        featuredOnHome: false,
        highlighted: false,
        inStock: true,
      },
      {
        id: 'prod-sorghum-pap',
        name: 'Dry Powdered Sorghum Pap',
        shortTitle: 'Royal Value Sorghum Pap (Oka Baba)',
        category: 'Snacks & Pap',
        description:
          'Nutrient-dense red/white sorghum instant pap powder rich in antioxidants and natural minerals for wholesome family breakfasts.',
        priceNgn: 5200,
        unitLabel: 'per 5 kg pack',
        packagingSizes: ['1 kg', '5 kg', '10 kg', 'Bulk order'],
        image: '/src/assets/vil/Untitled-design-3.png',
        featuredOnHome: false,
        highlighted: false,
        inStock: true,
      },
      {
        id: 'prod-plantain-chips',
        name: 'Plantain Chips',
        shortTitle: 'Royal Value Plantain Chips',
        category: 'Snacks & Pap',
        description:
          'Crisp, golden plantain chips lightly seasoned and sealed fresh for wholesome everyday snacking.',
        priceNgn: 3500,
        unitLabel: 'per 12-pack box',
        packagingSizes: ['1 kg', '5 kg', 'Bulk order'],
        image: '/src/assets/vil/WhatsApp-Image-2025-05-22-at-4.55.26-PM-2-682x1024.jpeg',
        featuredOnHome: false,
        highlighted: false,
        inStock: true,
      },
    ],
    services: [
      {
        id: 'svc-consultancy',
        title: 'Consultancy',
        description:
          'Leveraging our deep expertise in agribusiness, we offer consultancy services for:',
        bullets: [
          'Startups and new entrants',
          'Mergers & Acquisitions',
          'Business Development',
          'Market Research',
          'Agri-Public Private Partnerships',
        ],
        image: '/src/assets/vil/WhatsApp-Image-2025-05-01-at-2.51.58-PM-1024x452.jpeg',
      },
      {
        id: 'svc-processing',
        title: 'Food Processing',
        description:
          'In response to the alarming rate of post-harvest losses, we have established processing facilities that consume over 20,000 metric tons of raw materials annually. Our processing activities focus on Cassava, Yam, Plantain, Sorghum, Cowpea, and more.',
        bullets: [
          '20,000+ metric tons annual processing capacity',
          'NAFDAC-accredited hygienic packaging',
          'Post-harvest loss reduction & value addition',
        ],
        image: '/src/assets/vil/1002421829-1024x682.jpg',
      },
      {
        id: 'svc-trading',
        title: 'Trading',
        description: 'We operate across the agribusiness value chain, including:',
        bullets: [
          'Aggregation of farm produce',
          'Importation and sales of livestock feed ingredients',
          'Distribution of finished goods',
          'Trading in agricultural products such as palm oil, maize, cashew, yam, cassava, and plantain',
        ],
        image: '/src/assets/vil/1002421827-1024x682.jpg',
      },
      {
        id: 'svc-farming',
        title: 'Farming',
        description:
          'To maintain control over the supply of raw materials for our food processing operations, we implement backward integration by farming on over 1,200 hectares of land located in the Special Agriculture Processing Zone (SAPZ) of Ekiti State, with additional clusters across Moba and Irepodun/Ifelodun LGAs.',
        bullets: ['Cassava', 'Plantain', 'Yam', 'Maize'],
        image: '/src/assets/vil/WhatsApp-Image-2025-05-01-at-1.53.09-PM-1024x737.jpeg',
      },
    ],
    testimonials: [
      {
        id: 'test-1',
        quote:
          'As a diabetic, finding quality unripe plantain flour that actually tastes good was tough—until I discovered Royal Value Foods. Now, it’s a staple in my kitchen. Fresh, natural, and so convenient!',
        author: 'James O., Abuja',
        role: 'Verified Royal Value Foods Customer',
        featuredOnHome: true,
      },
      {
        id: 'test-2',
        quote:
          'Value Ingredients has completely changed how my family eats. Their Garri and Poundo Yam taste like home, but with better packaging and no mess. I love that it’s healthy and chemical-free too!',
        author: 'Mrs. Adebayo, Lagos',
        role: 'Verified Royal Value Foods Customer',
        featuredOnHome: true,
      },
      {
        id: 'test-3',
        quote:
          'From customer service to product quality, everything is top-notch. I’ve recommended their Odorless Fufu and Beans Flour to all my clients. It’s rare to find such consistency in local products.',
        author: 'Chef Rita, Port Harcourt',
        role: 'Verified Royal Value Foods Customer',
        featuredOnHome: true,
      },
      {
        id: 'test-4',
        quote:
          'Partnering with Value Ingredients LTD has been one of my best investment decisions. Their professionalism, transparency, and consistent results have proven their credibility in the agricultural sector. I highly recommend them to anyone looking for a trusted and result-oriented agribusiness firm.',
        author: 'Akorede Daniel',
        role: 'Agribusiness Investment Partner',
        featuredOnHome: false,
      },
    ],
    gallery: [
      {
        id: 'gal-1',
        src: '/src/assets/vil/IMG-20250303-WA0021-1024x683.jpg',
        caption: 'Value Ingredients LTD — NAFDAC Accredited Royal Value Foods Lineup',
        category: 'Products',
      },
      {
        id: 'gal-2',
        src: '/src/assets/vil/WhatsApp-Image-2025-05-22-at-4.55.25-PM-682x1024.jpeg',
        caption: 'VIL Royal Value Fufu Flour (Odorless)',
        category: 'Products',
      },
      {
        id: 'gal-3',
        src: '/src/assets/vil/WhatsApp-Image-2025-05-22-at-4.55.25-PM-1-682x1024.jpeg',
        caption: 'VIL Royal Value Ogi Dry Powder (Maize Custard)',
        category: 'Products',
      },
      {
        id: 'gal-4',
        src: '/src/assets/vil/WhatsApp-Image-2025-05-22-at-4.55.26-PM-1-682x1024.jpeg',
        caption: 'VIL Royal Value Poundo Yam',
        category: 'Products',
      },
      {
        id: 'gal-5',
        src: '/src/assets/vil/1002421827-1024x682.jpg',
        caption: 'Agro-Processing & Production Operations',
        category: 'Operations',
      },
      {
        id: 'gal-6',
        src: '/src/assets/vil/WhatsApp-Image-2025-05-22-at-4.55.26-PM-2-682x1024.jpeg',
        caption: 'VIL Royal Value Unripe Plantain Flour',
        category: 'Products',
      },
      {
        id: 'gal-7',
        src: '/src/assets/vil/WhatsApp-Image-2025-05-22-at-4.55.27-PM-682x1024.jpeg',
        caption: 'VIL Royal Value Garri',
        category: 'Products',
      },
      {
        id: 'gal-8',
        src: '/src/assets/vil/Value-Ingredients-Photos-2-1024x775.jpeg',
        caption: 'Farm-to-Table Quality Inspections & Field Team',
        category: 'Farm & Field',
      },
      {
        id: 'gal-9',
        src: '/src/assets/vil/Value-Ingredients-Photos-1-1024x773.jpeg',
        caption: 'Ekiti State Special Agriculture Processing Zone Operations',
        category: 'Farm & Field',
      },
      {
        id: 'gal-10',
        src: '/src/assets/vil/Value-Ingredients-Photos-3-1024x684.jpeg',
        caption: 'Sustainable Harvest & Backward Integration Farming',
        category: 'Farm & Field',
      },
      {
        id: 'gal-11',
        src: '/src/assets/vil/Value-Ingredients-Photos-4-1024x678.jpeg',
        caption: 'Agribusiness Partnerships & Community Impact',
        category: 'Farm & Field',
      },
    ],
    pages: [
      {
        id: 'page-export',
        title: 'Export & Distribution',
        slug: 'export-distribution',
        metaDescription:
          'Partner with Value Ingredients LTD for bulk wholesale distribution and international export of NAFDAC-accredited Royal Value Foods.',
        heroSubtitle:
          'Reliable wholesale supply and export-ready Nigerian food staples across Africa, the United Kingdom, Europe, and North America.',
        heroImage: '/src/assets/vil/1002421827-1024x682.jpg',
        sections: [
          {
            id: 'sec-1',
            heading: 'Export-Ready Quality Standards',
            body: 'Every Royal Value Foods batch is processed in our Ado-Ekiti facility under strict hygienic conditions, moisture-controlled dehydration, and NAFDAC certification. With our Manchester UK office and Lagos logistics hub, we serve supermarkets, Afro-Caribbean grocers, and institutional buyers worldwide.',
            image: '/src/assets/vil/IMG-20250303-WA0021-1024x683.jpg',
          },
          {
            id: 'sec-2',
            heading: 'Become a Regional Distributor',
            body: 'We offer competitive factory-direct pricing, private-label packaging options, and consistent year-round supply backed by over 1,200 hectares of backward-integrated farmland in Ekiti State.',
          },
        ],
        ctaLabel: 'Request Wholesale Quote',
        ctaLink: '/our-products#request-form',
        showInHeader: false,
        showInFooter: true,
        status: 'published',
        updatedAt: new Date().toISOString(),
      },
    ],
    posts: [
      {
        id: 'post-plantain-flour-guide',
        title: 'Why Unripe Plantain Flour Is Nigeria’s Smartest Everyday Superfood',
        slug: 'unripe-plantain-flour-superfood',
        category: 'Recipes',
        excerpt:
          'Naturally gluten-free, rich in dietary fiber, and diabetic-friendly — discover how Royal Value Unripe Plantain Flour transforms everyday swallows and baking.',
        content:
          'Unripe plantain flour (Elubo Ogede) has grown from a traditional household favorite into a globally sought-after functional food. Processed from fresh green plantains harvested across Ekiti State, Royal Value Plantain Flour preserves resistant starch, potassium, and iron without artificial bleaching or preservatives.\n\nFor smooth, lump-free plantain swallow, bring 2 cups of clean water to a gentle boil, lower the heat, and gradually stir in Royal Value Plantain Flour with a wooden spatula until smooth. Cover on low heat for 3 minutes, turn once more, and serve hot with Efo Riro, Egusi, or Okro soup.\n\nBeyond traditional meals, families also blend unripe plantain flour into pancakes, high-fiber porridge, and healthy baked snacks for children and older adults alike.',
        coverImage: '/src/assets/vil/WhatsApp-Image-2025-05-22-at-4.55.26-PM-2-682x1024.jpeg',
        author: 'Value Ingredients Nutrition Desk',
        status: 'published',
        publishedAt: new Date(Date.now() - 86400000 * 5).toISOString(),
      },
      {
        id: 'post-backward-integration',
        title: 'Tackling Post-Harvest Losses Through 1,200 Hectares of Backward Integration',
        slug: 'backward-integration-ekiti-sapz',
        category: 'Agribusiness',
        excerpt:
          'How our farm clusters in Ekiti State connect local smallholder farmers directly to 20,000 metric tons of annual modern food processing capacity.',
        content:
          'Across West Africa, up to 40% of perishable root crops and tubers are lost before reaching consumers. At Value Ingredients Limited, our answer has been deliberate backward integration.\n\nOperating across over 1,200 hectares within Ekiti State’s Special Agriculture Processing Zone (SAPZ) as well as partner farmer clusters in Moba and Irepodun/Ifelodun LGAs, we guarantee rapid farm-to-factory turnaround for cassava, yam, plantain, and maize.\n\nThe result is twofold: local farming communities enjoy reliable off-take and steady incomes, while families in Lagos, Abuja, Port Harcourt, and the UK diaspora receive clean, sand-free, NAFDAC-accredited Royal Value Foods year-round.',
        coverImage: '/src/assets/vil/Value-Ingredients-Photos-1-1024x773.jpeg',
        author: 'Dr. Olabode Adetoyi Team',
        status: 'published',
        publishedAt: new Date(Date.now() - 86400000 * 12).toISOString(),
      },
    ],
    media: [],
    orders: [
      {
        id: 'VIL-ORD-2026-991A',
        firstName: 'Adebayo',
        lastName: 'Oluwaseun',
        email: 'adebayo@example.com',
        phone: '+234 802 111 2233',
        address: {
          line1: '14 Admiralty Way',
          line2: 'Lekki Phase 1',
          city: 'Lagos',
          state: 'Lagos',
          postalCode: '101233',
          country: 'Nigeria',
        },
        items: ['Royal GARRI', 'Plantain Flour'],
        lineItems: [
          {
            productId: 'prod-garri',
            name: 'Royal GARRI',
            quantity: 3,
            packagingSize: '5 kg',
            unitPriceNgn: 4500,
            subtotalNgn: 13500,
          },
          {
            productId: 'prod-plantain-flour',
            name: 'Plantain Flour',
            quantity: 2,
            packagingSize: '5 kg',
            unitPriceNgn: 7500,
            subtotalNgn: 15000,
          },
        ],
        totalAmountNgn: 28500,
        quantity: '5 packs',
        packagingSize: '5 kg',
        bulkOrderDetails: 'Express delivery requested for weekend event.',
        orderNotes: 'Please call before arrival.',
        deliveryMethod: 'Home Delivery',
        paymentMethod: 'Bank Transfer',
        transactionRef: 'ZEN-20261202-88421',
        paymentStatus: 'AI Verified',
        aiVerificationResult: {
          verified: true,
          confidence: 96,
          reason:
            'Transfer receipt matches Zenith Bank account 1015382991 (Value Ingredients Limited) for ₦28,500 with valid timestamp.',
          detectedBank: 'Zenith Bank PLC',
          detectedAccountNumber: '1015382991',
          detectedAmount: '₦28,500',
          detectedReference: 'ZEN-20261202-88421',
          senderName: 'ADEBAYO OLUWASEUN',
          verifiedAt: new Date(Date.now() - 3600000).toISOString(),
        },
        submittedAt: new Date(Date.now() - 3600000).toISOString(),
      },
    ],
    contacts: [
      {
        id: 'VIL-MSG-1001-TEST',
        name: 'Dr. Alade Samuel',
        email: 'alade@example.com',
        subject: 'Bulk Garri Supply Inquiry',
        message:
          'We are interested in purchasing 50 bags of Royal Value Garri for distribution in Abuja.',
        status: 'New',
        submittedAt: new Date(Date.now() - 86400000).toISOString(),
      },
    ],
    subscribers: [
      {
        id: 'VIL-SUB-301-TEST',
        email: 'newsletter.fan@example.com',
        source: 'home',
        subscribedAt: new Date(Date.now() - 172800000).toISOString(),
      },
    ],
    auditLogs: [],
    adminSessions: [],
    visitorSessions: [],
  };
}

let dbCache: DatabaseSchema | null = null;

function ensureDirs() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

export function loadDatabase(): DatabaseSchema {
  if (dbCache) return dbCache;
  ensureDirs();
  const sourceFile = fs.existsSync(DB_FILE)
    ? DB_FILE
    : IS_SERVERLESS && fs.existsSync(BUNDLED_DB_FILE)
      ? BUNDLED_DB_FILE
      : null;

  if (sourceFile) {
    try {
      const raw = fs.readFileSync(sourceFile, 'utf8');
      const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
      const defaults = createDefaultDatabase();
      dbCache = {
        ...defaults,
        ...parsed,
        sessionSecret:
          typeof parsed.sessionSecret === 'string' && parsed.sessionSecret.length >= 16
            ? parsed.sessionSecret
            : defaults.sessionSecret,
        revokedSessionIds: Array.isArray(parsed.revokedSessionIds)
          ? parsed.revokedSessionIds.slice(-500)
          : [],
        adminUsers: Array.isArray(parsed.adminUsers) ? parsed.adminUsers : defaults.adminUsers,
        settings: {
          ...defaults.settings,
          ...(parsed.settings || {}),
          socialLinks: {
            ...defaults.settings.socialLinks,
            ...(parsed.settings?.socialLinks || {}),
          },
          bankDetails: {
            ...defaults.settings.bankDetails,
            ...(parsed.settings?.bankDetails || {}),
          },
        },
        products: Array.isArray(parsed.products) ? parsed.products : defaults.products,
        services: Array.isArray(parsed.services) ? parsed.services : defaults.services,
        testimonials: Array.isArray(parsed.testimonials) ? parsed.testimonials : defaults.testimonials,
        gallery: Array.isArray(parsed.gallery) ? parsed.gallery : defaults.gallery,
        pages: Array.isArray(parsed.pages) ? parsed.pages : defaults.pages,
        posts: Array.isArray(parsed.posts) ? parsed.posts : defaults.posts,
        media: Array.isArray(parsed.media) ? parsed.media : defaults.media,
        orders: Array.isArray(parsed.orders) ? parsed.orders : defaults.orders,
        contacts: Array.isArray(parsed.contacts) ? parsed.contacts : defaults.contacts,
        subscribers: Array.isArray(parsed.subscribers) ? parsed.subscribers : defaults.subscribers,
        auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
        adminSessions: Array.isArray(parsed.adminSessions) ? parsed.adminSessions : [],
        visitorSessions: Array.isArray(parsed.visitorSessions) ? parsed.visitorSessions : [],
      };
      let needsSave = sourceFile !== DB_FILE || !parsed.sessionSecret;
      if (
        !dbCache.settings.logoUrl ||
        dbCache.settings.logoUrl.includes('Untitled-design-15-e1745668386208.png')
      ) {
        dbCache.settings.logoUrl = defaults.settings.logoUrl;
        needsSave = true;
      }
      if (needsSave) {
        saveDatabase(dbCache);
      }
      return dbCache;
    } catch (err) {
      console.error('Failed to parse cms-db.json, initializing defaults:', err);
    }
  }
  dbCache = createDefaultDatabase();
  saveDatabase(dbCache);
  return dbCache;
}

export function saveDatabase(db: DatabaseSchema): void {
  ensureDirs();
  dbCache = db;
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}

export function toPublicAdminUser(u: AdminUserRecord): AdminUserPublic {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    active: u.active,
    createdAt: u.createdAt,
    lastLoginAt: u.lastLoginAt,
    createdBy: u.createdBy,
  };
}

export function getPublicCmsPayload(db: DatabaseSchema): CmsPublicPayload {
  return {
    settings: db.settings,
    products: db.products,
    services: db.services,
    testimonials: db.testimonials,
    gallery: db.gallery,
    pages: db.pages.filter((p) => p.status === 'published'),
    posts: db.posts.filter((p) => p.status === 'published'),
  };
}

export function hashPassword(password: string, existingSalt?: string): AdminCredential {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash, updatedAt: new Date().toISOString() };
}

export function verifyPassword(password: string, cred: AdminCredential): boolean {
  const derived = crypto.scryptSync(password, cred.salt, 64);
  const stored = Buffer.from(cred.hash, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}
