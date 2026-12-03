export type PageRoute = '/' | '/about-us' | '/our-products' | '/gallery' | '/contact-us';

export const ASSETS = {
  logo: '/src/assets/vil/cropped-VALUE-INGREDIENTS-1.png',
  logoSmall: '/src/assets/vil/cropped-VALUE-INGREDIENTS-1-180x60.png',
  heroHomeBg: '/src/assets/vil/horticulture-greenhouse-hero-background.jpg',
  videoThumbnail: '/src/assets/vil/horticulture-greenhouse-video-thumbnail.jpg',
  subscribeBg: '/src/assets/vil/1002421827.jpg',
  aboutHeroBg: '/src/assets/vil/1002421829.jpg',
  galleryHeroBg: '/src/assets/vil/download.jpg',
  contactHeroBg: '/src/assets/vil/Value-Ingredients-Photos-1.jpeg',
  storyImage: '/src/assets/vil/IMG-20250303-WA0021-1024x683.jpg',
  aboutGoalImage: '/src/assets/vil/WhatsApp-Image-2025-05-01-at-1.53.09-PM.jpeg',
  ceoPortrait: '/src/assets/vil/Ezekiel-Olabode-Adetoyi-CEO-Value-Ingredients-LTD-687x1024.jpeg',
  ceoSignature: '/src/assets/vil/signature-3.png',
  ceoResumePdf: '/src/assets/vil/ADETOYI-EZEKIEL-OLABODE.pdf',
  consultancyImg: '/src/assets/vil/WhatsApp-Image-2025-05-01-at-2.51.58-PM-1024x452.jpeg',
  foodProcessingImg: '/src/assets/vil/1002421829-1024x682.jpg',
  farmingImg: '/src/assets/vil/WhatsApp-Image-2025-05-01-at-1.53.09-PM-1024x737.jpeg',
  productsComposite: '/src/assets/vil/Untitled-design-3.png',
  // Product showcase photos
  prodGarri: '/src/assets/vil/WhatsApp-Image-2025-05-22-at-4.55.27-PM-682x1024.jpeg',
  prodPlantain: '/src/assets/vil/WhatsApp-Image-2025-05-22-at-4.55.26-PM-2-682x1024.jpeg',
  prodPoundo: '/src/assets/vil/WhatsApp-Image-2025-05-22-at-4.55.26-PM-1-682x1024.jpeg',
  prodNafdac: '/src/assets/vil/WhatsApp-Image-2025-05-22-at-4.55.26-PM-1024x682.jpeg',
  prodOgi: '/src/assets/vil/WhatsApp-Image-2025-05-22-at-4.55.25-PM-1-682x1024.jpeg',
  prodFufu: '/src/assets/vil/WhatsApp-Image-2025-05-22-at-4.55.25-PM-682x1024.jpeg',
  // Farm & company carousel / gallery photos
  photo1: '/src/assets/vil/Value-Ingredients-Photos-1.jpeg',
  photo2: '/src/assets/vil/Value-Ingredients-Photos-2.jpeg',
  photo3: '/src/assets/vil/Value-Ingredients-Photos-3.jpeg',
  photo4: '/src/assets/vil/Value-Ingredients-Photos-4.jpeg',
  photo5: '/src/assets/vil/Value-Ingredients-Photos-5.jpeg',
  photo1Lg: '/src/assets/vil/Value-Ingredients-Photos-1-1024x773.jpeg',
  photo2Lg: '/src/assets/vil/Value-Ingredients-Photos-2-1024x775.jpeg',
  photo3Lg: '/src/assets/vil/Value-Ingredients-Photos-3-1024x684.jpeg',
  photo4Lg: '/src/assets/vil/Value-Ingredients-Photos-4-1024x678.jpeg',
  factoryWide: '/src/assets/vil/1002421827-1024x682.jpg',
};

export const SOCIAL_LINKS = {
  facebook: 'https://www.facebook.com/profile.php?id=61575883785350',
  instagram: 'https://www.instagram.com/value_ingredientsltd?igsh=ZzFib2QxZGJlZmxw',
  tiktok: 'https://www.tiktok.com/@value_ingredientsltd?_t=ZM-8wVng90vCBK&_r=1',
  x: 'https://x.com/VIngredien53280',
  whatsapp: 'https://wa.me/2347071598695',
  farmVideo: 'https://www.facebook.com/share/v/1AbuDFzySs/',
};

export const CONTACT_INFO = {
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
  mapEmbedUrl:
    'https://maps.google.com/maps?q=Oodua%20Textile%20Industry%20Compund%2C%20Old%20Iyin%20Road%2C%20Ado-Ekiti%2C%20Ekiti%20State%20Nigeria&t=m&z=14&output=embed&iwloc=near',
};

export const NAV_ITEMS: { label: string; path: PageRoute }[] = [
  { label: 'Home', path: '/' },
  { label: 'About Us', path: '/about-us' },
  { label: 'Our Products', path: '/our-products' },
  { label: 'Contact Us', path: '/contact-us' },
  { label: 'Gallery', path: '/gallery' },
];

export const FOOTER_SERVICES = [
  'Agribusiness Consultancy',
  'Farming Services',
  'Food Processing',
  'Feed Ingredient Supply',
  'Agricultural Produce Trading',
];

export const HOME_PRODUCT_CARDS = [
  {
    title: 'VIL Royal Value Garri',
    image: ASSETS.prodGarri,
    aspect: 'portrait' as const,
  },
  {
    title: 'VIL Royal Value Plantain Flour',
    image: ASSETS.prodPlantain,
    aspect: 'portrait' as const,
  },
  {
    title: 'VIL Royal Value Poundo Yam',
    image: ASSETS.prodPoundo,
    aspect: 'portrait' as const,
  },
  {
    title: 'VIL Royal Value NAFDAC Accredited Products',
    image: ASSETS.prodNafdac,
    aspect: 'landscape' as const,
  },
  {
    title: 'VIL Royal Value Ogi Dry Powder',
    image: ASSETS.prodOgi,
    aspect: 'portrait' as const,
  },
  {
    title: 'VIL Royal Value Fufu Flour',
    image: ASSETS.prodFufu,
    aspect: 'portrait' as const,
  },
];

export const HOME_QUALITY_PILLARS = [
  {
    title: 'Chemical-Free',
    description:
      'Our products are free from harmful additives and chemicals — naturally processed to preserve purity, taste, and nutritional value. Safe for the whole family.',
    icon: 'shield',
  },
  {
    title: 'Fresh & Healthy',
    description:
      'We source directly from our farms and trusted local growers, ensuring every product is fresh, wholesome, and packed with essential nutrients for a healthy lifestyle.',
    icon: 'sprout',
  },
  {
    title: '100% Organic',
    description:
      'Grown with care, our products are 100% organic — free from synthetic fertilizers or pesticides, and crafted to support your wellness and the environment.',
    icon: 'leaf',
  },
];

export const HOME_PRODUCT_LIST_LEFT = [
  'Royal GARRI',
  'Plantain Flour',
  'Yam Flour (Elubo)',
  'Odorless Fufu Powder',
  'Plantain Chips',
];

export const HOME_PRODUCT_LIST_RIGHT = [
  'Poundo Yam',
  'Beans Flour',
  'Dry Powdered Ogi (Maize Custard)',
  'Dry Powdered Sorghum Pap',
];

export const HOME_TESTIMONIALS = [
  {
    quote:
      'As a diabetic, finding quality unripe plantain flour that actually tastes good was tough—until I discovered Royal Value Foods. Now, it’s a staple in my kitchen. Fresh, natural, and so convenient!',
    author: 'James O., Abuja',
  },
  {
    quote:
      'Value Ingredients has completely changed how my family eats. Their Garri and Poundo Yam taste like home, but with better packaging and no mess. I love that it’s healthy and chemical-free too!',
    author: 'Mrs. Adebayo, Lagos',
  },
  {
    quote:
      'From customer service to product quality, everything is top-notch. I’ve recommended their Odorless Fufu and Beans Flour to all my clients. It’s rare to find such consistency in local products.',
    author: 'Chef Rita, Port Harcourt',
  },
];

export const ABOUT_CORE_VALUES = [
  'Competence',
  'Teamwork',
  'Service Excellence',
  'Integrity',
  'Creativity',
  'Respect',
  'Accountability',
];

export const ABOUT_WHY_CHOOSE_US = [
  {
    title: 'Premium Quality Products',
    description:
      'We deliver clean, nutritious, and well-packaged food products made from the finest locally sourced ingredients.',
    icon: 'award',
  },
  {
    title: '100% Natural & Chemical-Free',
    description:
      'Our products are free from artificial additives — just pure, wholesome goodness for you and your family.',
    icon: 'leaf',
  },
  {
    title: 'Expertise You Can Trust',
    description:
      'Led by a seasoned CEO with over 28 years in agribusiness, we bring experience, professionalism, and passion to everything we do.',
    icon: 'briefcase',
  },
  {
    title: 'Sustainable & Locally Sourced',
    description:
      'We support local farmers and reduce post-harvest losses by sourcing raw materials directly from our farms and partner growers.',
    icon: 'sprout',
  },
  {
    title: 'Innovation & Value Addition',
    description:
      'From farming to processing, we embrace modern methods to ensure food safety, reduce waste, and promote healthy living.',
    icon: 'sparkles',
  },
  {
    title: 'Commitment to Food Security',
    description:
      'Our mission is rooted in making nutritious food available, accessible, and affordable — contributing to a healthier nation.',
    icon: 'heart',
  },
];

export const ABOUT_CAROUSEL_IMAGES = [
  { src: ASSETS.photo1, alt: 'Value Ingredients LTD agribusiness operations and farm team' },
  { src: ASSETS.photo2, alt: 'Value Ingredients LTD processing and produce showcase' },
  { src: ASSETS.photo3, alt: 'Value Ingredients LTD farm harvest and quality inspection' },
  { src: ASSETS.photo4, alt: 'Value Ingredients LTD agricultural development outreach' },
  { src: ASSETS.photo5, alt: 'Value Ingredients LTD Royal Value Foods exhibition' },
];

export const HIGHLIGHTED_PRODUCTS = [
  {
    number: '1',
    name: 'Royal GARRI',
    description:
      'A widely consumed staple in Nigeria, Garri is a processed cassava product often referred to as "the common man’s food". Over 80% of cassava in Africa is processed into Garri, making it a reliable indicator of cassava demand. Despite Nigeria producing about 68 million metric tons of cassava annually, the industrial processing gap remains significant.',
  },
  {
    number: '2',
    name: 'Plantain Flour',
    description:
      'In high demand both locally and internationally, with Nigeria’s potential annual demand estimated at 300,000 tons. The current supply level is probably less than 20% of the estimated demand with only few companies producing on mechanized and commercial scale. Unripe plantain flour is particularly recommended for diabetic patients.',
  },
  {
    number: '3',
    name: 'Yam Flour (Elubo)',
    description:
      'Used to make Amala, a traditional delicacy popular in Southwestern Nigeria. Our flour is finely milled and hygienically packaged.',
  },
  {
    number: '4',
    name: 'Odorless Fufu Powder',
    description:
      'A staple derived from cassava, low in cholesterol and rich in potassium, offering a healthier alternative to traditional fufu.',
  },
  {
    number: '5',
    name: 'Poundo Yam',
    description:
      'Instant yam flour that provides a convenient alternative to the traditional pounded yam. High in fiber and protein, yet low in fat and calories.',
  },
  {
    number: '6',
    name: 'Dry Powdered Ogi (Maize Custard)',
    description:
      'A traditional Nigerian breakfast made from maize, especially favored by nursing mothers for babies.',
  },
];

export const ORDER_PRODUCT_OPTIONS = [
  'Garri',
  'Plantain Flour',
  'Odorless Fufu',
  'Poundo Yam',
  'Dry Powdered Ogi (Maize Custard)',
  'Dry Powdered Sorghum Pap',
  'Agribusiness Consultancy',
  'Farming Services',
  'Food Processing',
  'Feed Ingredient Supply',
  'Agricultural Produce Trading',
  'Bulk Order (Custom Request)',
];

export const GALLERY_PHOTOS = [
  {
    src: ASSETS.storyImage,
    caption: 'Value Ingredients LTD — NAFDAC Accredited Royal Value Foods Lineup',
    category: 'Products',
  },
  {
    src: ASSETS.prodFufu,
    caption: 'VIL Royal Value Fufu Flour (Odorless)',
    category: 'Products',
  },
  {
    src: ASSETS.prodOgi,
    caption: 'VIL Royal Value Ogi Dry Powder (Maize Custard)',
    category: 'Products',
  },
  {
    src: ASSETS.prodPoundo,
    caption: 'VIL Royal Value Poundo Yam',
    category: 'Products',
  },
  {
    src: ASSETS.factoryWide,
    caption: 'Agro-Processing & Production Operations',
    category: 'Operations',
  },
  {
    src: ASSETS.prodPlantain,
    caption: 'VIL Royal Value Unripe Plantain Flour',
    category: 'Products',
  },
  {
    src: ASSETS.prodGarri,
    caption: 'VIL Royal Value Garri',
    category: 'Products',
  },
  {
    src: ASSETS.photo2Lg,
    caption: 'Farm-to-Table Quality Inspections & Field Team',
    category: 'Farm & Field',
  },
  {
    src: ASSETS.photo1Lg,
    caption: 'Ekiti State Special Agriculture Processing Zone Operations',
    category: 'Farm & Field',
  },
  {
    src: ASSETS.photo3Lg,
    caption: 'Sustainable Harvest & Backward Integration Farming',
    category: 'Farm & Field',
  },
  {
    src: ASSETS.photo4Lg,
    caption: 'Agribusiness Partnerships & Community Impact',
    category: 'Farm & Field',
  },
];

export const COUNTRIES = [
  'Nigeria',
  'United Kingdom',
  'United States of America',
  'Canada',
  'Ghana',
  'South Africa',
  'Kenya',
  'Germany',
  'France',
  'Netherlands',
  'Ireland',
  'United Arab Emirates',
  'Australia',
  'Benin',
  'Cameroon',
  'Côte d’Ivoire',
  'Egypt',
  'Ethiopia',
  'India',
  'Italy',
  'Morocco',
  'Senegal',
  'Sierra Leone',
  'Spain',
  'Switzerland',
  'Tanzania',
  'Togo',
  'Uganda',
  'Other',
];
