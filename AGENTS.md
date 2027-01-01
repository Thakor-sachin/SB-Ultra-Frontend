# SB Ultra — Project Guidelines & Architecture Rules

These rules define the brand identity, design system, content philosophy, technical architecture, and security standards for **SB Ultra** (`https://sbultra.com/`). Preserve these standards in every design, code, and content change.

## 1. Brand Identity & Finalized Logo

- **Brand Name:** SB Ultra
- **Domain:** `https://sbultra.com/`
- **Final Logo:** A flat, minimalist full-name wordmark reading **"SB ULTRA"** in bold geometric sans-serif typography, slate charcoal (`#0f172a`) letters with a cobalt blue (`#2563eb`) accent. **No icons, symbols, or emblems.**
- **Tone & Content Philosophy:** "No-fluff," visual-first, pure hardware specifications. Keep descriptions crisp, objective, and globally relevant.
- **Core Spec Categories (6):**
  1. Display
  2. Chipset & RAM
  3. Camera
  4. Battery
  5. OS & Storage
  6. Connectivity
- **Global Units:** Always use globally readable metric/standard units: `mm`, `g`, `mAh`, `Wh`, `inches`, `W`, `MP`, `Hz`, `nits`, `GB`/`TB`.

## 2. Design System (Light-Editorial, Newspaper-Clean)

- **Canvas Background:** `#f8fafc` (off-white)
- **Cards / Surfaces:** `#ffffff` (pure white) with subtle hairline borders (`#e2e8f0`)
- **Primary Text:** `#0f172a` (slate charcoal) and secondary `#475569` / muted `#64748b`
- **Primary Accent:** Cobalt Blue (`#2563eb`, hover `#1d4ed8`)
- **Typography:**
  - Headings / Wordmark: `Plus Jakarta Sans`
  - Body / UI / Tabular specs: `Inter` (`tabular-nums` for spec values and measurements)
- **Category Icons:** Soft pastel-tinted circular icons for the 6 core spec categories (e.g. subtle blue, indigo, rose, emerald, amber, cyan tints). Keep icons strictly inside spec categories — never add an icon/emblem to the "SB ULTRA" wordmark.
- **Layout Principles:**
  - Responsive, mobile-first design.
  - Studio-grade spec-card hero with interactive clickable spec rows that scroll smoothly to and briefly highlight the matching section in the detailed 2-column specification grid below.
  - Live search and category filters (`All`, `Smartphones`, `Laptops`).
  - Thumb-friendly mobile bottom navigation bar (hidden on desktop breakpoints).
  - Clean, accessible trust/legal footer linking to `/about`, `/contact`, `/privacy-policy`, and `/terms` (AdSense-ready).

## 3. Technical Architecture & Data Layer

- **Stack:** Next.js (App Router + TypeScript) + Tailwind CSS + Supabase (PostgreSQL, Auth, Storage).
- **Rendering & Hosting:** Use static generation / pre-rendered pages (`generateStaticParams` + ISR / `revalidatePath`) for SEO performance and heavy global traffic spikes (Vercel or Cloudflare Pages ready).
- **Data Layer Boundary:**
  - Access layer: `src/lib/devices.ts`
  - Reads from **Supabase** when `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are configured in `.env.local`; seamlessly falls back to `data/devices.json` during local frontend testing.
  - UI components and pages MUST only read device data through `src/lib/devices.ts` (never import `data/devices.json` or query Supabase directly in UI components).
- **Types:** Keep shared device schemas strictly typed in `src/types/device.ts` (and re-exported from `src/lib/devices.ts`).
- **Database Schema:** Maintained in `supabase/schema.sql` (`public.devices` table + `device-images` Storage bucket + RLS policies).

## 4. Security Rules & Private Admin Panel

- **Secrets:** NEVER expose secret keys, service-role keys, `ADMIN_EMAIL`, or private tokens in client code or `NEXT_PUBLIC_*` variables. Store secrets exclusively in `.env.local` (gitignored).
- **Owner-Only Admin Routes:** `/admin/login` (no public signup link), `/admin`, `/admin/new`, `/admin/edit/[id]`.
- **Defense-in-Depth Auth:**
  - Validate Supabase Auth sessions via `supabase.auth.getUser()` (never trust `getSession()` alone) and compare email against server-side `ADMIN_EMAIL` in `src/middleware.ts`, every `/admin` Server Component, and every Server Action.
  - Fail closed: if unauthenticated, email does not match `ADMIN_EMAIL`, or Supabase is unconfigured, block access to `/admin`, `/admin/new`, and `/admin/edit/[id]`.
- **Row Level Security (RLS):**
  - `public.devices`: Public `SELECT` (read-only); `INSERT`/`UPDATE`/`DELETE` restricted strictly to the authenticated owner email via `public.is_sb_ultra_admin()`.
  - `storage.objects` (`device-images` bucket): Public `SELECT`; `INSERT`/`UPDATE`/`DELETE` restricted strictly to the authenticated owner email.
- **Image Uploads & Inputs:** Validate all admin mutations with `zod` on the server. Restrict uploaded images to safe MIME types (`jpeg`, `png`, `webp`, `avif`), max 5 MB, with UUID filenames.
- **External Links & Indexing:** Affiliate links must use `rel="noopener noreferrer nofollow sponsored"`. Keep `/admin` disallowed in `robots.txt` and tagged `noindex, nofollow`.

## 5. Monetization & SEO Guidelines

- **Google AdSense Eligibility:** Maintain original, helpful editorial overviews alongside hardware spec tables on every device page to avoid "thin content" rejections. Keep ad slots clearly separated from navigation and interactive spec rows.
- **Affiliate Links:** Support clean, labeled affiliate CTAs (e.g. Amazon, Flipkart) per device without cluttering the spec-first experience.
- **SEO Basics:** Provide unique `<title>` and `<meta name="description">`, Open Graph metadata, canonical URLs targeting `https://sbultra.com`, semantic HTML headings (`<h1>` once per page), and JSON-LD `Product` structured data on device pages.
