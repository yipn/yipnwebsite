# Yoga in the Park Nairobi (YIPN) — Complete Technical Documentation

> **Official System & Codebase Architecture Reference**  
> *Last Updated: September 2026*

---

## Table of Contents

1. [Executive Summary & Core Tech Stack](#1-executive-summary--core-tech-stack)
2. [Design System & Color Palette](#2-design-system--color-palette)
3. [Typography & Fonts](#3-typography--fonts)
4. [Public Website Pages & File Structure](#4-public-website-pages--file-structure)
5. [UI/UX Architecture & User Experience](#5-uiux-architecture--user-experience)
6. [Admin Dashboard Architecture & Operations](#6-admin-dashboard-architecture--operations)
7. [Database Architecture & Data Persistence](#7-database-architecture--data-persistence)
8. [Media Storage & Image Pipeline](#8-media-storage--image-pipeline)
9. [Payment Gateway & Backend Systems](#9-payment-gateway--backend-systems)
10. [Dev Server Performance & RAM Optimization](#10-dev-server-performance--ram-optimization)

---

## 1. Executive Summary & Core Tech Stack

The **Yoga in the Park Nairobi (YIPN)** web platform is a modern, high-performance web application designed to manage community wellness gatherings, outdoor yoga classes, ticketing, e-commerce merchandise, editorial content, and community newsletters in Nairobi's urban green spaces (such as Karura Forest, Nairobi Arboretum, and Uhuru Gardens).

### Languages & Runtime
- **TypeScript (v5.x)**: Used strictly throughout the entire codebase (`.ts` and `.tsx`). All data models, component props, server actions, and API payloads are strictly typed.
- **Node.js (v20+ / v25+)**: Server-side runtime executing App Router Server Components, Next.js Route Handlers, and Admin actions.
- **HTML5 & Modern CSS**: Semantic HTML markup with modern CSS variables, CSS grid/flexbox, backdrop filters, and CSS keyframe animations.

### Frameworks & Libraries
- **Framework**: **Next.js 16 (App Router)** with **Turbopack** as the default bundler and development compiler.
- **Frontend Library**: **React 19** (`react`, `react-dom`) leveraging Server Components (RSC) and Client Components (`"use client"`).
- **Styling**: **Tailwind CSS v4** (`@tailwindcss/postcss`) imported directly via `@import "tailwindcss";` in `app/globals.css`, alongside native CSS design tokens.
- **Animation & Motion**: **Framer Motion** (`framer-motion`) and custom hardware-accelerated CSS animations (`@keyframes`).
- **Icons**: **Lucide React** (`lucide-react`) and **React Icons** (`react-icons`).
- **Rich Text Editor**: **Tiptap 3** (`@tiptap/react`, `@tiptap/starter-kit`, `@tiptap/extension-image`, `@tiptap/extension-link`, etc.) powering the CMS blog editor.
- **Forms & Validation**: **React Hook Form** (`react-hook-form`) with **Zod** (`zod`) schemas and `@hookform/resolvers`.
- **Database & Auth**: **Firebase** client SDK (`firebase`) and **Firebase Admin SDK** (`firebase-admin`).
- **Payments**: **Safaricom Daraja M-Pesa API** (STK Push Express & C2B/B2C callbacks).
- **Email Delivery**: **Resend** and **Nodemailer** for transactional emails, ticket delivery, and subscriber broadcasts.
- **PDF & QR Codes**: **jsPDF** (`jspdf`) for vector receipts and printable tickets; **QRCode** (`qrcode`) for QR generation; **html5-qrcode** for in-browser camera scanning at the event gate.

---

## 2. Design System & Color Palette

The visual identity of YIPN is rooted in nature, mindfulness, and organic warmth. The palette avoids artificial, harsh primary colors in favor of rich earth tones, soft cream canvases, forest greens, and warm clay tans.

### Core Design Tokens (`app/globals.css`)

| Token Variable | Hex Code | Color Role & Description |
| :--- | :--- | :--- |
| `--color-cream` | `#F7F1E1` | **Primary Canvas / Background**: Soft warm off-white used across all public and admin pages. Prevents eye strain and creates an organic paper-like feel. |
| `--color-dark` | `#66371B` | **Deep Earth Brown**: Primary brand color for headings, primary text, brand badges, and dominant CTA buttons. Represents tree bark and rich soil. |
| `--color-tan` | `#8A6240` | **Warm Tan / Clay**: Secondary brand accent for button hover states, category pills, subtle borders, and section highlights. |
| `--color-accent` | `#7ACC7A` | **Nature Sage / Leaf Green**: Energetic action color. Used for ticket booking triggers, live countdown pulses, active states, and success notifications. |
| `--color-light-cream` | `#F0E8D8` | **Soft Sand / Panel Background**: Container fill for cards, bento blocks, quote boxes, and input fields. |
| `--color-muted` | `#9B7A5C` | **Muted Warm Taupe**: Secondary copy, metadata timestamps, captions, disabled states, and subtle borders. |
| `--color-pale` | `#E8DCC8` | **Pale Sand Border**: Card borders, divider rules, dashed receipt perforations, and inactive tab lines. |
| `--color-alert` | `#DC2626` | **Alert Crimson**: System errors, sold-out badges, destructive admin actions, and failed transactions. |
| `--color-white` | `#FFFFFF` | **Pure Crisp White**: Card panels, printable PDF ticket strips, modal dialogs, and table surfaces. |

### Border Radius Hierarchy
- `--radius-xs`: `2px` (badges, micro tags)
- `--radius-sm`: `4px` (subtle tooltips)
- `--radius-md`: `8px` (form inputs, admin cards)
- `--radius-lg`: `12px` (standard cards, modals)
- `--radius-xl`: `16px` (featured blocks)
- `--radius-2xl`: `24px` (bento grid containers, event cards)
- `--radius-3xl`: `32px` (hero image frames)
- `--radius-full`: `9999px` (pill buttons, category filters, circular avatars)

---

## 3. Typography & Fonts

Typography is configured globally in `app/layout.tsx` using `next/font/google`. Font files are automatically optimized and served with zero layout shift (CLS).

### 1. Heading Font — **Lora**
- **Family**: `Lora`, Google Fonts (`subsets: ["latin"]`).
- **CSS Variable**: `--font-heading`.
- **CSS Fallbacks**: `Georgia, Cambria, "Times New Roman", serif`.
- **Usage**: Applied to all `<h1>`, `<h2>`, `<h3>`, `<h4>`, `<h5>`, `<h6>`, editorial serif callouts, and quote headers.
- **Personality**: Elegant, literary, contemporary serif with brushed curves that evokes mindfulness, natural calm, and timeless editorial luxury.

### 2. Body & UI Font — **Plus Jakarta Sans**
- **Family**: `Plus Jakarta Sans`, Google Fonts (`subsets: ["latin"]`).
- **CSS Variable**: `--font-body`.
- **CSS Fallbacks**: `ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`.
- **Usage**: Applied to all body paragraphs, navigation bars, buttons, form inputs, ticket tables, checkout details, and admin data tables.
- **Personality**: Clean, geometric, highly legible sans-serif with wide apertures that ensures effortless readability across all screen sizes and mobile devices.

---

## 4. Public Website Pages & File Structure

The public website consists of 26 dedicated routes. Every page is structured inside the Next.js `app/` folder.

```
app/
├── layout.tsx                     # Global Root Layout (Navbar, ToastProvider, Footer, Fonts)
├── page.tsx                       # Homepage (/)
├── not-found.tsx                  # Custom 404 Not Found Page
├── error.tsx                      # Global Error Boundary Page
│
├── about/
│   └── page.tsx                   # The Story & Mission (/about)
├── instructors/
│   └── page.tsx                   # Certified Yoga Instructors Directory (/instructors)
├── community/
│   └── page.tsx                   # Community Hub & Spotify Flow Playlists (/community)
├── meditations/
│   └── page.tsx                   # Guided Meditations & Breathwork (/meditations)
├── testimonials/
│   └── page.tsx                   # Testimonial Wall & Review Submission (/testimonials)
│
├── events/
│   ├── page.tsx                   # Events Directory & Past Editions (/events)
│   └── [slug]/
│       └── page.tsx               # Dynamic Event Detail & Ticket Selector (/events/[slug])
│
├── classes/
│   ├── page.tsx                   # Yoga Class Schedule & Pricing (/classes)
│   ├── [slug]/
│   │   └── page.tsx               # Individual Class Description & Details (/classes/[slug])
│   └── reserve/
│       └── page.tsx               # Class Slot Reservation Flow (/classes/reserve)
│
├── checkout/
│   ├── events/
│   │   └── page.tsx               # Event Ticket Checkout & M-Pesa STK (/checkout/events)
│   ├── classes/
│   │   └── page.tsx               # Class Pass Checkout (/checkout/classes)
│   └── products/
│       └── page.tsx               # Shop Cart Checkout (/checkout/products)
│
├── shop/
│   ├── page.tsx                   # Merchandise Store Catalog (/shop)
│   └── [slug]/
│       └── page.tsx               # Product Detail & Variant Selector (/shop/[slug])
│
├── gallery/
│   ├── page.tsx                   # Event Editions Album Grid (/gallery)
│   └── [slug]/
│       └── page.tsx               # Edition Photo Gallery & Lightbox (/gallery/[slug])
│
├── blog/
│   ├── page.tsx                   # Wellness & Mindfulness Articles (/blog)
│   └── [slug]/
│       └── page.tsx               # Full Blog Post Reader (/blog/[slug])
│
├── faq/
│   └── page.tsx                   # Frequently Asked Questions Accordion (/faq)
├── contact/
│   └── page.tsx                   # Contact Inquiries & Venue Map (/contact)
├── privacy/
│   └── page.tsx                   # Privacy Policy (/privacy)
├── terms/
│   └── page.tsx                   # Terms of Service (/terms)
├── cookies/
│   └── page.tsx                   # Cookie Policy (/cookies)
└── unsubscribe/
    └── page.tsx                   # 1-Click Email Campaign Opt-out (/unsubscribe)
```

### Page Walkthrough & Navigation Flow

1. **Homepage (`/`)**:
   - **Hero Section**: High-resolution park imagery, animated title, dynamic call-to-action buttons ("Book Your Mat", "Explore Classes"), and an animated floating rating badge.
   - **Sponsor Marquee**: Continuous infinite-scrolling horizontal ticker showcasing wellness partners and sponsors.
   - **Bento Feature Grid**: Interactive cards displaying Karura Forest nature immersion, community vibe, and sound bath sessions.
   - **Featured Event Spotlight**: Displays the next major event with live ticket counter and real-time countdown timer (`CountdownTimer.tsx`).
   - **Community Testimonials**: Auto-rotating carousel with reviewer portraits, star ratings, and review submission triggers.
   - **Spotify Flow Audio Player**: Integrated ambient sound player letting visitors sample yoga playlist tracks directly in the page.
   - **7-Day Free Starter Kit**: Email capture box enrolling participants into an automated daily mindfulness drip course.
   - **FAQ Accordion & Footer**: Quick collapsible answers to common first-time attendee questions.

2. **Events Directory (`/events`) & Event Detail (`/events/[slug]`)**:
   - Filter pills (All, Upcoming, Past, Workshops).
   - Event cards with venue badges, dates, ticket pricing, and attendee counters.
   - Clicking an event navigates to `/events/[slug]` showing the complete itinerary, instructor bios, location directions, and pricing tiers (e.g. *Early Bird*, *Regular*, *VIP*).
   - Clicking "Get Tickets" takes the user directly to `/checkout/events?id=[id]`.

3. **Classes (`/classes`), Class Details (`/classes/[slug]`) & Reserve (`/classes/reserve`)**:
   - Catalog of recurring weekly sessions (Vinyasa Flow, Sunset Yin, Gentle Hatha, Morning Breathwork).
   - Filterable by difficulty/intensity and park location.
   - Direct booking button routes to `/checkout/classes?id=[id]` or `/classes/reserve`.

4. **Shop (`/shop`) & Product Detail (`/shop/[slug]`)**:
   - E-commerce showcase of sustainable yoga gear (cork mats, branded water bottles, organic cotton tote bags, yoga straps).
   - Slide-out Cart Drawer (`components/CartDrawer.tsx`) accessible from any page via the navigation bar cart icon.
   - Individual product pages allow selecting sizes, colors, and inspecting high-resolution image galleries before checkout.

5. **Gallery (`/gallery`) & Edition Viewer (`/gallery/[slug]`)**:
   - Chronological grid of YIPN Editions (e.g., Edition 1 through Edition 5).
   - Displays attendee counts, photo highlights, and date.
   - Clicking an edition opens `/gallery/[slug]` featuring an interactive image gallery with full-screen lightbox preview.

6. **Blog (`/blog`) & Article Reader (`/blog/[slug]`)**:
   - Clean editorial layout featuring category filters (Mindfulness, Yoga Guides, Nutrition, Community Stories).
   - Article reader displays rich HTML content, estimated read time, publish dates, and social share links.

7. **Checkout Pages**:
   - `/checkout/events`: Collects attendee names, phone numbers, and emails; calculates ticket quantities; initiates M-Pesa STK Push.
   - `/checkout/classes`: Books specific recurring class dates or multi-session passes.
   - `/checkout/products`: Collects Nairobi delivery or event pickup information and executes M-Pesa payment.

8. **Community & Informational Pages**:
   - `/about`: Founding mission, history, and community ethics.
   - `/instructors`: Instructor bios, certifications, and teaching philosophies.
   - `/community`: Community photos, curated Spotify playlists, and social channels.
   - `/meditations`: Guided audio breathwork and relaxation timers.
   - `/testimonials`: Dedicated wall of verified community reviews with a submission modal (`TestimonialForm.tsx`).
   - `/faq`: Searchable accordion categorized by Tickets, Venue, What to Bring, and Weather.
   - `/contact`: Direct contact form saving inquiries to the admin backend.
   - `/privacy`, `/terms`, `/cookies`: Comprehensive legal policies.
   - `/unsubscribe`: One-click email unsubscribe handler for marketing lists and the 7-day course.

---

## 5. UI/UX Architecture & User Experience

### 1. Visual Style & Atmosphere
- **Organic Earthiness**: The combination of `#F7F1E1` (Cream) and `#66371B` (Dark Bark) establishes a warm, grounded visual tone that distinguishes YIPN from generic white-and-blue corporate platforms.
- **Glassmorphism**: Subtle translucent white panels (`rgba(255, 255, 255, 0.7)` with `backdrop-filter: blur(12px)`) provide modern depth over nature images without sacrificing contrast.
- **Topographic Drift**: Animated SVG background contour lines (`.topo-1`, `.topo-2`) float gently in the background, subtly reminding visitors of outdoor terrain and parks.

### 2. Micro-Interactions & Animation System
- **Scroll-Reveal System**: Elements tagged with `data-reveal` and `data-delay="200"` smoothly fade up into position as the visitor scrolls down the page.
- **Card Hover Elevation**: Bento cards, event cards, and shop items lift vertically (`translateY(-5px)`) while expanding subtle shadows (`box-shadow: 0 28px 64px rgba(98, 63, 37, 0.18)`), with internal images gently zooming (`scale(1.065)`).
- **Pulse Indicators**: Action buttons and live badges use gentle pulsing animations (`@keyframes badge-pulse`, `@keyframes pulseGreen`) to draw focus to ticket availability and the countdown timer.
- **Infinite Marquee**: The partner marquee glides continuously at 30 seconds per loop and pauses cleanly when hovered.
- **Button Tactility**: All primary buttons scale down slightly on tap (`:active { transform: scale(0.97); }`) giving immediate physical tactile feedback.

### 3. Responsive Navigation & Drawers
- **Sticky Navbar (`components/Navbar.tsx`)**:
  - Automatically turns from transparent to a frosted glass background (`backdrop-blur-md bg-cream/90`) on scroll.
  - Desktop menu with active route indicators and quick "Book Your Mat" button.
  - Mobile hamburger toggle opening an animated full-screen drawer with quick links, social icons, and an instant cart button.
- **Slide-out Cart Drawer (`components/CartDrawer.tsx`)**:
  - Accessible globally from any page.
  - Real-time cart state, item increment/decrement, subtotal calculation, free shipping indicators, and direct link to checkout.

### 4. Accessibility (A11y) & Performance
- **Skip Link**: A `.skip-link` element is placed at the top of every page, remaining invisible until keyboard Tab is pressed, allowing screen reader and keyboard users to bypass navigation and jump directly to `#main-content`.
- **Focus Rings**: Universal `:focus-visible` styles apply a sharp 2px outline in `--color-tan` with an offset.
- **Reduced Motion**: All continuous animations (marquee, topo drift, floating icons, card zooms) are disabled for users who have configured `prefers-reduced-motion: reduce` in their OS settings.

---

## 6. Admin Dashboard Architecture & Operations

The YIPN Admin Dashboard is a full-featured Content Management System (CMS), event management portal, and financial dashboard located under `/admin`.

### Admin Routes Structure
```
app/admin/
├── (auth)/
│   └── page.tsx                   # Admin Login Portal (/admin)
└── (protected)/
    ├── layout.tsx                 # Protected Admin Shell Layout (Sidebar & Header)
    ├── dashboard/
    │   └── page.tsx               # Analytics, Revenue & KPI Overview (/admin/dashboard)
    ├── events/
    │   ├── page.tsx               # Events Table & Statuses (/admin/events)
    │   ├── new/
    │   │   └── page.tsx           # Create Event Wizard (/admin/events/new)
    │   └── [slug]/
    │       ├── page.tsx           # Event Manifest, Attendee List & CSV Export (/admin/events/[slug])
    │       ├── edit/
    │       │   └── page.tsx       # Edit Event Details (/admin/events/[slug]/edit)
    │       └── scan/
    │           └── page.tsx       # Live Gate Camera QR Code Scanner (/admin/events/[slug]/scan)
    ├── classes/
    │   └── page.tsx               # Class Schedules & Instructors Manager (/admin/classes)
    ├── payments/
    │   ├── page.tsx               # Unified Transactions Ledger (/admin/payments)
    │   ├── tickets/
    │   │   └── page.tsx           # Event Ticket Transactions (/admin/payments/tickets)
    │   ├── classes/
    │   │   └── page.tsx           # Class Subscription Transactions (/admin/payments/classes)
    │   └── merchandise/
    │       └── page.tsx           # Shop Orders & Delivery Status (/admin/payments/merchandise)
    ├── shop/
    │   └── page.tsx               # Products & Inventory Management (/admin/shop)
    ├── gallery/
    │   └── page.tsx               # Editions & Batch Photo Upload (/admin/gallery)
    ├── media/
    │   └── page.tsx               # Global Media Library Asset Manager (/admin/media)
    ├── blog/
    │   └── page.tsx               # Blog Post CMS with Tiptap Editor (/admin/blog)
    ├── newsletter/
    │   └── page.tsx               # Subscribers List & Broadcast Composer (/admin/newsletter)
    ├── faq/
    │   └── page.tsx               # FAQ Reordering & Management (/admin/faq)
    └── contacted/
        └── page.tsx               # Contact Inquiries & Lead Management (/admin/contacted)
```

### 1. Authentication & Security
- **Authentication Gateway (`app/admin/(auth)/page.tsx`)**:
  - Requires admin email and password.
  - Validates credentials against Firebase Authentication.
  - Server-side verification confirms the email exists in the Firestore `admins` whitelist collection.
  - Issues a cryptographically signed, secure HTTP-only cookie (`ADMIN_SESSION_COOKIE = 'yipn_admin_session'`).
- **Edge Middleware (`middleware.ts`)**:
  - Intercepts all requests starting with `/admin`.
  - Redirects unauthenticated users to `/admin` login.
  - Prevents logged-in admins from being redirected back to the login screen.
- **Server Route Verification (`lib/admin/auth.ts`)**:
  - Every admin API route (`/api/admin/*`) extracts the session cookie or authorization header and verifies permissions before performing Firestore operations.

### 2. Admin Modules & Functionality
- **Dashboard Overview (`/admin/dashboard`)**:
  - Displays real-time financial stats: Total Gross Revenue, Event Ticket Sales, Merchandise Volume, Class Registrations, and Total Active Subscribers.
  - Quick action shortcuts (Create Event, Write Article, Upload Media).
  - Recent live transactions table with instant status badges (*Confirmed*, *Pending*, *Failed*).
- **Events & Gate QR Scanner (`/admin/events`)**:
  - Create and edit upcoming events with multiple ticket tiers (e.g., Early Bird KSh 1,500, Regular KSh 2,000).
  - View registered attendees, ticket numbers, and M-Pesa receipt references.
  - **Live Gate Camera QR Scanner (`/admin/events/[slug]/scan`)**:
    - Uses `html5-qrcode` to activate the device camera.
    - Scans attendee PDF ticket QR codes at the gate.
    - Validates ticket authenticity against Firestore, prevents duplicate entries, and marks `isCheckedIn: true` with a timestamp.
- **Classes Management (`/admin/classes`)**:
  - Add, edit, or archive weekly yoga sessions.
  - Set instructor names, capacity, intensity level, and pricing.
- **Payments & Revenue Ledger (`/admin/payments`)**:
  - Comprehensive financial ledger broken down into Tickets, Classes, and Merchandise.
  - Filterable by M-Pesa receipt number, customer phone, date range, or transaction status.
  - **Manual Confirmation**: Allows admins to manually verify and reconcile payments if a customer pays directly to a Paybill without the automated STK prompt.
- **Shop & Inventory (`/admin/shop`)**:
  - Manage products, prices, stock levels, categories, and product images.
- **Gallery & Media CMS (`/admin/gallery`, `/admin/media`)**:
  - Create past editions and batch-upload high-resolution event photographs.
  - Media library allows browsing all assets, copying public URLs, and inspecting file sizes.
- **Blog CMS (`/admin/blog`)**:
  - Rich WYSIWYG article editor powered by **Tiptap**.
  - Supports headings, bold/italic, lists, blockquotes, inline images, links, color text, and text alignment.
  - Slug generation, publish/draft toggles, and SEO meta descriptions.
- **Newsletter Broadcast (`/admin/newsletter`)**:
  - View active subscribers and export email lists to CSV.
  - Newsletter composer: write HTML broadcast emails and send them to all active subscribers via Resend/Nodemailer with delivery rate tracking.
- **FAQ Management (`/admin/faq`)**:
  - Add questions, detailed answers, and adjust the display order using numbered sequences.

---

## 7. Database Architecture & Data Persistence

The application uses **Google Cloud Firestore (Firebase)** as its primary database.

### Client SDK vs. Admin SDK Architecture
1. **Client SDK (`lib/firebase/client.ts`)**:
   - Initialized via `initializeApp()` using public environment variables (`NEXT_PUBLIC_FIREBASE_API_KEY`, etc.).
   - Used in the browser for authentication state (`clientAuth`).
2. **Admin SDK (`lib/firebase/admin.ts`)**:
   - Initialized via `firebase-admin/app` using private service account credentials (`FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`).
   - Runs exclusively in server environments (API routes, Server Actions).
   - Bypasses client security rules and safely executes database operations, transaction commits, and file uploads.

### Complete Firestore Collections & Data Models (`types/firestore.ts`)

| Collection Name | Purpose | Key Document Fields |
| :--- | :--- | :--- |
| `events` | Wellness events and gatherings | `id`, `title`, `slug`, `date`, `time`, `location`, `ticketPrice`, `totalTickets`, `ticketsSold`, `pricingOptions` (tiers), `images`, `status` (`Active` \| `Draft` \| `Done`) |
| `tickets` | Purchased event tickets | `id`, `eventId`, `eventTitle`, `attendeeName`, `buyerEmail`, `buyerPhone`, `mpesaReceipt`, `amount`, `tickets`, `isCheckedIn`, `createdAt` |
| `classes` | Recurring yoga classes | `id`, `name`, `slug`, `schedule`, `price`, `image`, `isActive`, `createdAt` |
| `class_registrations`| Booked class passes | `id`, `classId`, `className`, `customerName`, `customerEmail`, `customerPhone`, `status`, `mpesaReceipt`, `amount` |
| `products` | E-commerce shop merchandise | `id`, `name`, `slug`, `price`, `comparePrice`, `description`, `images`, `variants` (size, color, stock), `stock`, `isPublished` |
| `transactions` | Unified financial audit log | `id`, `customerEmail`, `customerName`, `customerPhone`, `amount`, `category` (`Tickets` \| `Classes` \| `Merch`), `mpesaReceipt`, `paymentStatus`, `items`, `timestamp` |
| `blog_posts` | Editorial CMS articles | `id`, `title`, `slug`, `excerpt`, `content` (HTML), `imageUrl`, `author`, `category`, `tags`, `readTime`, `isPublished`, `createdAt` |
| `galleryEditions` | Event edition photo albums | `id`, `title`, `slug`, `description`, `coverUrl`, `date`, `isPublished`, `createdAt` |
| `galleryEditions/{id}/images` | Subcollection of photos | `id`, `url`, `caption`, `alt`, `order`, `createdAt` |
| `subscribers` | Community newsletter list | `id`, `email`, `status` (`active` \| `unsubscribed`), `currentDay` (drip course), `courseStatus`, `dateJoined` |
| `newsletter_history` | Broadcast log of sent emails | `id`, `subject`, `fromName`, `recipientCount`, `successRate`, `sentAt`, `body` |
| `newsletter_drafts` | Unfinished newsletter drafts | `id`, `subject`, `content`, `updatedAt` |
| `faqs` | Frequently asked questions | `id`, `question`, `answer`, `category`, `order` |
| `siteSettings` | Global site configuration | `key: 'home'`, `key: 'announcement'`, `hero` (title, subtitle, bgImage), `bentoSlots`, `countdown` |
| `admins` | Authorized admin whitelist | `email`, `role`, `displayName`, `createdAt` |
| `testimonials` | User reviews and feedback | `id`, `name`, `role`, `content`, `rating`, `avatarUrl`, `isApproved`, `createdAt` |
| `contacts` | Submitted contact inquiries | `id`, `name`, `email`, `subject`, `message`, `status` (`unread` \| `responded`), `createdAt` |

---

## 8. Media Storage & Image Pipeline

All user-generated, event, and product media is stored in **Google Cloud Storage (Firebase Storage)**.

### 1. Browser-Side Pre-Upload Image Compression (`lib/media.ts`)
To minimize bandwidth, avoid upload timeouts, and keep mobile page loads instantaneous:
- The browser uses the HTML5 `<canvas>` API via `compressImage(file, maxWidth = 1600, quality = 0.82)`:
  - Rescales photos exceeding 1600px width.
  - Converts JPEG/PNG images directly into lightweight **modern WebP format**.
  - Reduces raw smartphone photos (typically 5MB - 12MB) down to ~150KB - 300KB before network transmission.

### 2. Server Upload Handler (`app/api/admin/upload/route.ts`)
- Accepts multipart `FormData` on the secure Node.js endpoint.
- Sanitizes file names (`Date.now() - sanitizedFilename.webp`).
- Streams the buffer to Firebase Storage using `adminStorage.bucket().file()`.
- Generates a persistent download token (`firebaseStorageDownloadTokens: crypto.randomUUID()`).
- Returns the public CDN URL format:
  ```
  https://firebasestorage.googleapis.com/v0/b/[BUCKET]/o/[PATH]?alt=media&token=[TOKEN]
  ```

### 3. URL Normalization Engine (`lib/media.ts`)
- Normalizes diverse URL patterns (legacy `gs://` URIs, Google Cloud Storage paths, Unsplash links, and local static paths).
- Automatically ensures the `?alt=media` query parameter is preserved so images display inline rather than forcing file downloads.

---

## 9. Payment Gateway & Backend Systems

### 1. Safaricom Daraja M-Pesa STK Push (`lib/daraja.ts`)
Kenya's primary mobile money system is integrated directly into the checkout flows:
1. **OAuth Token Generation**: Authenticates with Safaricom Daraja using consumer key and secret with automatic in-memory token caching.
2. **Phone Number Formatting**: Normalizes Kenyan inputs (e.g. `0712345678`, `+254...`) into the Safaricom standard `254XXXXXXXXX`.
3. **STK Push Request (`/api/payments/stk`)**: Dispatches a CustomerPayBillOnline prompt to the customer's phone, requesting their M-Pesa PIN.
4. **Instant Polling & Callback (`/api/payments/callback`, `/api/payments/status`)**:
   - Safaricom delivers the transaction confirmation (`ResultCode: 0`, `MpesaReceiptNumber`).
   - The status endpoint polls and returns success to the user interface.
   - The transaction record is committed to Firestore `transactions`.

### 2. Automated PDF Ticket & Receipt Generator (`lib/pdf.ts`)
- Uses **jsPDF** to generate elegant, brand-aligned A4 PDF documents:
  - **Event Ticket**: Generates a high-contrast receipt strip with the YIPN black logo, event venue, attendee name, and high-resolution **QR Code** containing `{ ticketId, eventId }`.
  - **Merchandise Receipt**: Itemized receipt detailing ordered goods, item quantities, unit prices, subtotal, and M-Pesa receipt ID.

### 3. Transactional Email Engine (`lib/email.ts`)
- Powered by **Resend** (with **Nodemailer** SMTP fallback).
- Sends automated, beautifully formatted HTML emails:
  - **Ticket Confirmation**: Includes event details, venue guidelines, and attaches the downloadable PDF ticket with QR code.
  - **Merchandise Order Confirmation**: Itemized purchase summary and delivery instructions.
  - **Class Booking Confirmation**: Class schedule, instructor notes, and what to bring.

### 4. 7-Day Mindful Starter Kit (Drip Campaign)
- Located at `app/api/course/` and `app/api/cron/drip-sequence/route.ts`.
- When visitors sign up on the homepage, they are enrolled in a 7-day email drip sequence.
- A scheduled cron triggers the route to send daily lessons (breathwork tips, outdoor meditation guides, morning stretches) and advances `currentDay`.

---

## 10. Dev Server Performance & RAM Optimization

To prevent high RAM consumption (previously spiking to 4GB+) and CPU overheating on development machines:

1. **Removed `--max-old-space-size=4096`**:
   - Explicitly passing 4096MB instructed Node's V8 engine to delay garbage collection until heap approached 4GB.
   - Restored clean `next dev` script which operates within standard lightweight memory bounds (~250MB - 600MB).
   - Added `npm run dev:low-mem` (`NODE_OPTIONS='--max-old-space-size=1536'`) for memory-constrained environments.
2. **Configured `onDemandEntries` in `next.config.ts`**:
   - `maxInactiveAge: 30000` (disposes inactive compiled pages from memory after 30 seconds).
   - `pagesBufferLength: 2` (limits the in-memory page buffer to 2 active routes instead of buffering all visited pages).
3. **Capped Turbopack Memory**:
   - Added `experimental.turbopackMemoryLimit: 512 * 1024 * 1024` (512MB limit) to prevent Turbopack's module cache from accumulating memory endlessly.
4. **Excluded `.next` in `tsconfig.json`**:
   - Excluded `.next` from TypeScript directory scanning, stopping the background `tsserver` language server from recursively indexing gigabytes of cache files and consuming CPU.
5. **Added Cache Clean Script**:
   - `npm run clean` (`rm -rf .next`) allows flushing stale Turbopack caches with a single command.
