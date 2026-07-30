import { Timestamp } from 'firebase/firestore';

/**
 * YIPN Firestore Document Types
 * DO NOT alter any Firestore collection schema, field names, or document structure.
 * These types reflect the existing Firestore documents.
 */

// ─── Shared ──────────────────────────────────────────────────────────────────

export type EntityStatus =
  | 'Draft'
  | 'Published'
  | 'Active'
  | 'Done'
  | 'Completed'
  | 'Pending'
  | 'Failed';

export type TransactionCategory = 'Merch' | 'Tickets' | 'Classes';

export type PaymentStatus = 'Completed' | 'Pending' | 'Failed' | 'success' | 'pending_verification' | 'confirmed' | 'pending';

// ─── Blog ────────────────────────────────────────────────────────────────────

export interface BlogPost {
  id: string;
  title: string;
  excerpt?: string | null;
  content: string;
  image?: string | null;
  imageUrl?: string | null;
  author?: string;
  category?: string;
  tags?: string[];
  isPublished: boolean;
  slug: string;
  readTime: number;
  publishDate: string | null;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  // SEO fields
  metaDescription?: string;
  ogImage?: string | null;
  canonicalUrl?: string | null;
}

/** Keep old alias for backward compatibility */
export type BlogItem = BlogPost;

export interface BlogCategory {
  id: string;
  name: string;
  slug: string;
  postCount?: number;
  createdAt: Timestamp;
}

// ─── Gallery ─────────────────────────────────────────────────────────────────

export interface GalleryEdition {
  id: string;
  title: string;
  slug: string;
  description?: string;
  date?: string | null;
  coverUrl?: string | null;
  isPublished: boolean;
  images?: GalleryImage[];
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface GalleryImage {
  id: string;
  url: string;
  caption?: string;
  alt?: string;
  order: number;
  createdAt: Timestamp;
}

// ─── Products / Shop ─────────────────────────────────────────────────────────

export interface ProductVariant {
  size?: string;
  color?: string;
  customText?: string;
  label?: string;
  values?: string[];
  stock: number;
}

export interface Product {
  id: string;
  name: string;
  price: number;
  comparePrice?: number | null;
  description: string;
  sku: string;
  category: string;
  tags: string[];
  images: string[];
  variants: ProductVariant[];
  stock: number | null;
  isPublished: boolean;
  slug: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// ─── Events ──────────────────────────────────────────────────────────────────

export type EventStatus = 'Active' | 'Draft' | 'Done';
export type EventType = 'class' | 'festival' | 'workshop';

export interface YIPNEvent {
  id: string;
  title: string;
  slug: string;
  subtitle?: string;
  description: string;
  date: string;
  endDate?: string;
  time: string;
  location: string;
  locationDetail?: string;
  type: string;
  images: string[];
  status: EventStatus;
  isActive: boolean;
  featured?: boolean;
  isFeatured?: boolean; // Legacy alias
  externalUrl?: string;
  externalLink?: string; // Legacy alias
  useExternalLink?: boolean;
  ticketPrice: number;
  totalTickets: number;
  ticketsSold: number;
  prices?: PricingTier[]; // Legacy alias
  pricingOptions?: PricingTier[];
  tags?: string[];
  includes?: string[];
  instructor?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface PricingTier {
  label: string;
  amount: number;
  capacity?: number;
}

// ─── Tickets / Attendees ─────────────────────────────────────────────────────

export interface Ticket {
  id: string;
  eventId: string;
  eventTitle?: string;
  customerName?: string;
  attendeeName?: string;
  buyerName?: string;
  customerEmail?: string;
  buyerEmail?: string;
  customerPhone?: string;
  buyerPhone?: string;
  mpesaReceipt?: string;
  amount?: number;
  totalAmount?: number;
  tickets: number;
  type?: string;
  status: string;
  isCheckedIn: boolean;
  transactionId?: string;
  createdAt: Timestamp;
  updatedAt?: Timestamp;
}

export interface Attendee {
  id: string;
  eventId: string;
  name: string;
  email: string;
  phone?: string;
  mpesaReceipt: string;
  tickets: number;
  isCheckedIn: boolean;
  checkedInAt?: Timestamp | null;
  timestamp: Timestamp;
}

// ─── Classes / Pricing ───────────────────────────────────────────────────────

export interface YogaClass {
  id: string;
  name: string;
  slug: string;
  description?: string;
  schedule?: string;
  price: number;
  image?: string | null;
  isActive: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface PricingPlan {
  id: string;
  name: string;
  price: number;
  period: string;
  features: string[];
  isHighlighted: boolean;
  order?: number;
  createdAt: Timestamp;
  updatedAt?: Timestamp;
}

// ─── Transactions / Payments ─────────────────────────────────────────────────

export interface Transaction {
  id: string;
  customerEmail: string;
  customerName?: string;
  customerPhone?: string;
  amount: number;
  totalAmount?: number;
  category: TransactionCategory;
  type?: string;
  mpesaReceipt: string;
  mpesaReceiptId?: string;
  date: string;
  timestamp: Timestamp;
  status: string;
  paymentStatus?: string;
  items: TransactionItem[];
  meta?: Record<string, unknown>;
  eventId?: string;
  eventTitle?: string;
  productId?: string;
  productName?: string;
  classId?: string;
  classTitle?: string;
  itemName?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface TransactionItem {
  name: string;
  quantity: number;
  price: number;
  variant?: string;
}

// ─── Newsletter ──────────────────────────────────────────────────────────────

export interface Subscriber {
  id: string;
  email: string;
  status: 'active' | 'unsubscribed' | 'completed';
  currentDay: number;
  lastEmailSent: Timestamp;
  courseStatus: 'active' | 'unsubscribed' | 'completed';
  dateJoined: string;
  subscribedAt?: Timestamp;
  timestamp: Timestamp;
}

export interface CourseTemplate {
  id: string;
  day: number;
  subject: string;
  htmlContent: string;
  links?: { label: string; url: string }[];
}

export interface NewsletterHistory {
  id: string;
  subject: string;
  fromName: string;
  recipientCount: number;
  successRate: number;
  sentAt: Timestamp;
  body: string;
  recipients: NewsletterRecipient[];
}

export interface NewsletterRecipient {
  email: string;
  status: 'Sent' | 'Failed';
}

export interface NewsletterDraft {
  id: string;
  subject: string;
  content: string;
  attachments?: string[];
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// ─── Notifications ───────────────────────────────────────────────────────────

export interface Notification {
  id: string;
  type: 'Transaction' | 'Subscriber';
  title: string;
  message: string;
  amount?: number;
  email?: string;
  isRead: boolean;
  timestamp: Timestamp;
}

// ─── Site Settings ───────────────────────────────────────────────────────────

export interface HeroSection {
  title: string;
  subtitle: string;
  ctaText: string;
  ctaUrl: string;
  bgImage: string;
}

export interface BentoSlot {
  id: string;
  image: string;
  url: string;
  text: string;
  position: number;
}

export interface HomeSettings {
  hero: HeroSection;
  bentoSlots: BentoSlot[];
  hasUnsavedChanges?: boolean;
}

export interface AnnouncementBar {
  isVisible: boolean;
  text: string;
  buttonLabel: string;
  buttonUrl: string;
}

export interface CountdownSettings {
  isEnabled: boolean;
  targetDate: Timestamp | null;
}

export interface MediaSettings {
  announcement: AnnouncementBar;
  countdown: CountdownSettings;
}

export interface ClassesPageAsset {
  id: string;
  url: string;
  alt?: string;
  position: 'left' | 'right';
}

// ─── Admin Settings ──────────────────────────────────────────────────────────

export interface AdminSettings {
  id: string;
  displayName: string;
  email: string;
  avatarUrl?: string;
  notifyOnTransaction: boolean;
  transactionThreshold?: number;
  notifyOnSubscriber: boolean;
  updatedAt: Timestamp;
}

// ─── Action Result Type ──────────────────────────────────────────────────────

export interface ActionResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  id?: string;
}

// ─── Serialized types (for client components — Timestamps as strings/numbers)

export type Serialized<T> = {
  [K in keyof T]: T[K] extends Timestamp
    ? string
    : T[K] extends Timestamp | null
      ? string | null
      : T[K] extends Timestamp | undefined
        ? string | undefined
        : T[K] extends Array<infer U>
          ? Array<Serialized<U>>
          : T[K] extends Record<string, unknown>
            ? Serialized<T[K]>
            : T[K];
};
