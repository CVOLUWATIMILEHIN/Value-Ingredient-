export type CorePageRoute =
  | '/'
  | '/about-us'
  | '/our-products'
  | '/gallery'
  | '/blog'
  | '/contact-us'
  | '/admin';

// Supports core routes plus dynamic CMS pages (/my-page) and blog posts (/blog/my-post)
export type PageRoute = CorePageRoute | `/${string}`;

export type AdminRole = 'super_admin' | 'admin' | 'content_editor' | 'finance_manager';

export interface AdminUserPublic {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  active: boolean;
  createdAt: string;
  lastLoginAt?: string;
  createdBy?: string;
}

export type AuditActionCategory = 'auth' | 'content' | 'orders' | 'users' | 'deletion' | 'navigation';

export interface AuditLogEntry {
  id: string;
  sessionId: string;
  actorId: string;
  actorName: string;
  actorEmail: string;
  actorRole: AdminRole;
  category: AuditActionCategory;
  action: string;
  resource: string;
  details: string;
  ipAddress: string;
  timestamp: string;
}

export interface AdminSessionRecord {
  id: string;
  actorId: string;
  actorName: string;
  actorEmail: string;
  actorRole: AdminRole;
  ipAddress: string;
  device: string;
  enteredAt: string;
  lastActiveAt: string;
  leftAt?: string;
  leaveReason?: string;
  durationSeconds?: number;
  actionsCount: number;
}

export interface VisitorActivityStep {
  path: string;
  action: string;
  timestamp: string;
}

export interface VisitorSessionRecord {
  id: string;
  visitorLabel: string;
  ipAddress: string;
  device: string;
  entryPage: string;
  lastPage: string;
  enteredAt: string;
  lastActiveAt: string;
  leftAt?: string;
  durationSeconds?: number;
  activities: VisitorActivityStep[];
}

export interface CmsPageSection {
  id: string;
  heading: string;
  body: string;
  image?: string;
}

export interface CmsCustomPage {
  id: string;
  title: string;
  slug: string;
  metaDescription: string;
  heroSubtitle: string;
  heroImage: string;
  sections: CmsPageSection[];
  ctaLabel?: string;
  ctaLink?: string;
  showInHeader: boolean;
  showInFooter: boolean;
  status: 'published' | 'draft';
  updatedAt: string;
}

export interface CmsBlogPost {
  id: string;
  title: string;
  slug: string;
  category: 'News' | 'Recipes' | 'Agribusiness' | 'Company Updates';
  excerpt: string;
  content: string;
  coverImage: string;
  author: string;
  status: 'published' | 'draft';
  publishedAt: string;
}

export interface CmsMediaItem {
  id: string;
  url: string;
  name: string;
  uploadedAt: string;
  uploadedBy?: string;
}

export interface CmsProduct {
  id: string;
  name: string;
  shortTitle: string;
  category: 'Grains & Flours' | 'Swallow Staples' | 'Snacks & Pap' | 'Agribusiness Service';
  description: string;
  priceNgn: number;
  unitLabel: string;
  packagingSizes: string[];
  image: string;
  featuredOnHome: boolean;
  highlighted: boolean;
  inStock: boolean;
}

export interface CmsService {
  id: string;
  title: string;
  description: string;
  bullets: string[];
  image: string;
}

export interface CmsTestimonial {
  id: string;
  quote: string;
  author: string;
  role: string;
  featuredOnHome: boolean;
}

export interface CmsGalleryItem {
  id: string;
  src: string;
  caption: string;
  category: 'Products' | 'Operations' | 'Farm & Field';
}

export interface CmsSiteSettings {
  companyName: string;
  tagline: string;
  logoUrl: string;
  footerCopyright: string;
  showBlogInNav: boolean;
  heroKicker: string;
  heroTitle: string;
  heroSubtitle: string;
  heroBgImage: string;
  storyKicker: string;
  storyHeading: string;
  storyParagraph1: string;
  storyParagraph2: string;
  storyImage: string;
  aboutIntro: string;
  aboutGoalHeading: string;
  aboutGoalBody1: string;
  aboutGoalBody2: string;
  ceoName: string;
  ceoTitle: string;
  ceoBio1: string;
  ceoBio2: string;
  subscribeTitle: string;
  subscribeDescription: string;
  factoryAddress: string;
  lagosAddress: string;
  ukAddress: string;
  nigeriaPhones: string[];
  ukPhone: string;
  primaryEmail: string;
  allEmails: string[];
  socialLinks: {
    facebook: string;
    instagram: string;
    tiktok: string;
    x: string;
    whatsapp: string;
    farmVideo: string;
  };
  bankDetails: {
    bankName: string;
    accountName: string;
    accountNumber: string;
    instructions: string;
  };
}

export interface CmsPublicPayload {
  settings: CmsSiteSettings;
  products: CmsProduct[];
  services: CmsService[];
  testimonials: CmsTestimonial[];
  gallery: CmsGalleryItem[];
  pages: CmsCustomPage[];
  posts: CmsBlogPost[];
}

export type PaymentStatus = 'Pending Verification' | 'AI Verified' | 'Confirmed' | 'Rejected';

export interface AiVerificationResult {
  verified: boolean;
  confidence: number;
  reason: string;
  detectedBank?: string;
  detectedAccountNumber?: string;
  detectedAmount?: string;
  detectedReference?: string;
  senderName?: string;
  verifiedAt: string;
}

export interface OrderLineItem {
  productId: string;
  name: string;
  quantity: number;
  packagingSize: string;
  unitPriceNgn: number;
  subtotalNgn: number;
}

export interface OrderRecord {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: {
    line1: string;
    line2: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  items: string[];
  lineItems: OrderLineItem[];
  totalAmountNgn: number;
  quantity: string;
  packagingSize: string;
  bulkOrderDetails: string;
  orderNotes: string;
  deliveryMethod: string;
  paymentMethod: string;
  transactionRef?: string;
  paymentStatus: PaymentStatus;
  aiVerificationResult?: AiVerificationResult;
  paymentReceiptImage?: string;
  adminNote?: string;
  submittedAt: string;
}

export interface ContactRecord {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'New' | 'Replied' | 'Archived';
  submittedAt: string;
}

export interface SubscriberRecord {
  id: string;
  email: string;
  source: string;
  subscribedAt: string;
}
