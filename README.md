# SAJID HASSAN – FRAGRANCE & SKIN CARE
### Luxury E-Commerce Platform & Bespoke Fragrance Studio

> **"LUXURY IN EVERY DROP."**  
> **Physical Boutique:** Shop #139, 1st Floor, Ocean Mall, Clifton, Karachi, Pakistan.  
> **WhatsApp Concierge:** 0321-2378401 / +92 321 2378401  

---

## 🌟 Brand & Visual Identity System

This production e-commerce platform has been custom designed and engineered around the authentic physical store aesthetics of **SAJID HASSAN – FRAGRANCE & SKIN CARE**:
- **Black Gloss Fascia & Signboard:** `#0B0B0D` (Header, Footer, Dark Promotional Sections, Navigation)
- **Champagne Gold Lettering & Accents:** `#C8A96A` (Monogram Emblem, Accents, Hover Highlights, Buttons)
- **Warm Ivory Product Showcase:** `#F6F1E8` (Main website background, Collection Grids, Product Cards)
- **Dark Espresso Heritage majlis styling:** `#2B211B` (Oud & Bakhoor Sections)
- **Soft Beige Accents:** `#D8CFC1`

---

## 🚀 Key Features

1. **Complete 30-Page E-Commerce Architecture:**
   - Homepage with cinematic hero, brand narrative, and actual store photos
   - Master Catalog (`/products`) with real-time multi-facet filters & sorting
   - Category Collections (`/categories/[slug]`) covering French & Arabic perfumes, Bakhoor burners, Scented candles, Reed diffusers, Aroma humidifiers, Body sprays, Hair care, Skin brightening soaps, and Cosmetics
   - Advanced Product Detail Page (`/products/[slug]`) with image gallery, variant selection, stock validation, and instant WhatsApp inquiry
   - **Interactive Signature Perfume Builder** (`/custom-perfume`): 5-step customizer strictly validating 50ml vs 100ml bottles and 12ml, 24ml, and 48ml oil concentrations with automatic pricing in PKR
   - Shopping Cart (`/cart`) & Slide-Over Drawer with free delivery threshold progress
   - Secure Checkout (`/checkout`) with Cash on Delivery and Pakistan City selection
   - Order Confirmation (`/checkout/success`) with one-click **"Send Order to WhatsApp"** generator
   - Wishlist (`/wishlist`) and Live Search (`/search`)
   - Customer Portal (`/account`) & Authentication (`/auth/login`, `/auth/register`)
   - **Full Administrator Management Dashboard** (`/admin`) for products, orders, categories, and settings
   - Policy Pages: `/shipping-returns`, `/privacy-policy`, `/terms-and-conditions`, `/contact`, `/about`
   - SEO: Dynamic `/sitemap.xml` and `/robots.txt`

2. **WhatsApp Business Direct Integration:**
   - Direct click-to-chat to `923212378401` in the official international format
   - Floating pulsating button, product inquiry generator, cart inquiry, and formatted order confirmations

3. **Dual-Mode Persistence Architecture:**
   - **Production Mode:** Native Supabase PostgreSQL database schema with Row Level Security (RLS) policies (`supabase/schema.sql`)
   - **Development/Offline Mode:** Built-in client-side repository with persistent LocalStorage for products, orders, cart, and store settings, allowing instant testing and demonstration without configuration blocks.

---

## 🛠️ Technology Stack

- **Framework:** Next.js 14 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS (Custom luxury color tokens)
- **Icons:** Lucide React
- **Database & Auth:** Supabase PostgreSQL (SQL migrations included)
- **Target Deployment:** Vercel + Supabase

---

## 📦 Getting Started Locally

### 1. Prerequisites
- Node.js v18 or higher (v20+ recommended)
- npm or pnpm

### 2. Install Dependencies
```bash
npm install
```

### 3. Run Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your web browser.

### 4. Build for Production
```bash
npm run build
npm run start
```

---

## 🔑 Administrator Dashboard Guide

You can access the administrative suite at:
`http://localhost:3000/admin`

- **Default Administrator Passcode:** `admin123` or `sajid2026`
- **What You Can Do in the Admin Panel:**
  - **Overview:** View real-time gross revenue in PKR, pending orders, and active inventory count.
  - **Products:** Add new perfumes or cosmetics, upload image URLs/paths, update prices, adjust stock quantities, and toggle "Best Seller" or "New Arrival" badges.
  - **Orders:** View customer names, delivery addresses, phone numbers, custom perfume formulas, and update fulfillment status (`Pending` -> `Confirmed` -> `Processing` -> `Shipped` -> `Delivered`).
  - **Categories:** Manage category banners and descriptions.
  - **Settings:** Update store phone, Karachi shipping charges, free delivery threshold, and business hours.

---

## 🗄️ Supabase PostgreSQL Setup (Production)

1. Create a free account at [Supabase](https://supabase.com).
2. Create a new project named `sajid-hassan-fragrance`.
3. Open the **SQL Editor** tab in your Supabase dashboard.
4. Open the file `supabase/schema.sql` from this repository, copy its entire contents, paste it into the Supabase SQL Editor, and click **Run**.
5. *(Optional)* Run `supabase/seed.sql` to populate initial categories and store settings.
6. Open **Project Settings -> API** in Supabase and copy:
   - Project URL
   - `anon` `public` key
   - `service_role` secret key
7. Create a file named `.env.local` in the project root with your keys:
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

NEXT_PUBLIC_APP_URL=https://sajidhassan.pk
NEXT_PUBLIC_WHATSAPP_NUMBER=923212378401
NEXT_PUBLIC_STORE_PHONE=0321-2378401
NEXT_PUBLIC_STORE_NAME=SAJID HASSAN – FRAGRANCE & SKIN CARE
NEXT_PUBLIC_STORE_ADDRESS=Shop #139, 1st Floor, Ocean Mall, Clifton, Karachi, Pakistan
ADMIN_SECRET_KEY=sajid2026admin
```

---

## 🚢 Deploying to Production (Vercel)

1. Push your repository to GitHub.
2. Sign in to [Vercel](https://vercel.com) and click **"Add New Project"**.
3. Import your GitHub repository.
4. In the **Environment Variables** section, add the variables from `.env.example`.
5. Click **Deploy**. Vercel will automatically build the Next.js application.
6. Under **Project Settings -> Domains**, connect your custom domain (e.g. `sajidhassan.pk`).

---

## 🏪 Store Verification

- **Official Name:** SAJID HASSAN – FRAGRANCE & SKIN CARE
- **Address:** Shop #139, 1st Floor, Ocean Mall, Clifton, Karachi, Pakistan
- **Business WhatsApp:** +92 321 2378401 (0321-2378401)
- **Primary Market:** Pakistan (Currency: PKR / Rs.)
