# SB Ultra — Production Launch Checklist (Vercel + `sbultra.com`)

Follow this checklist step by step to take **SB Ultra** from local development to live production on **Vercel** with **Supabase** and `https://sbultra.com/`.

---

## 1. Set Up Supabase (Database, Storage, Auth & RLS)

1. Create a new project in [Supabase](https://supabase.com/).
2. **Disable public signups:**
   - Go to **Authentication → Providers → Email**.
   - Keep **Email** enabled.
   - Turn **OFF** "Allow new users to sign up" (prevents strangers from registering).
3. **Create your single owner account:**
   - Go to **Authentication → Users → Add user → Create new user**.
   - Enter your owner email and a strong password (check **Auto Confirm User**).
4. **Run the schema & RLS script:**
   - Open [`supabase/schema.sql`](supabase/schema.sql).
   - Replace `YOUR_ADMIN_EMAIL@EXAMPLE.COM` inside `public.is_sb_ultra_admin()` with your **exact** owner email.
   - Paste and execute the entire script in **Supabase → SQL Editor**.
   - Verify in **Database → Tables** that `public.devices` exists with **RLS enabled**.
   - Verify in **Storage → Buckets** that `device-images` exists (public read, 5 MB max, `jpeg`/`png`/`webp`/`avif`).
5. **Copy your project keys** from **Project Settings → API**:
   - **Project URL** (`NEXT_PUBLIC_SUPABASE_URL`)
   - **anon public key** (`NEXT_PUBLIC_SUPABASE_ANON_KEY`)
   - *(Do NOT expose `service_role` key in browser code or `NEXT_PUBLIC_*` vars.)*

---

## 2. Test Locally with `.env.local`

1. Copy `.env.example` to `.env.local`:
   ```powershell
   Copy-Item .env.example .env.local
   ```
2. Fill in the required values in `.env.local`:
   ```env
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key
   ADMIN_EMAIL=you@yourdomain.com
   ```
   *(Make sure `ADMIN_EMAIL` matches both your Supabase Auth user and `supabase/schema.sql`.)*
3. Start the dev server and verify:
   ```powershell
   npm.cmd run dev
   ```
   - Public site: `http://localhost:3000` (shows your live Supabase devices, or falls back to `data/devices.json` when Supabase vars are blank).
   - Admin login: `http://localhost:3000/admin/login` — verify you can sign in, see `Supabase Live` badge, create/edit/delete a device, and upload a spec-card image to `device-images`.
   - Confirm visiting `/admin` while signed out redirects to `/admin/login`.
   - Run `npm.cmd run typecheck` and `npm.cmd run build` before pushing.

---

## 3. Push to GitHub Safely

1. Verify `.gitignore` excludes secrets (already configured to ignore `.env`, `.env.local`, and `.env.*.local`).
2. Confirm `.env.local` is **not** staged before committing:
   ```powershell
   git init
   git status
   ```
   Double-check `.env.local` does **not** appear in `git status`!
3. Commit and push to a private GitHub repository:
   ```powershell
   git add .
   git commit -m "Initial SB Ultra production build"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/sb-ultra-frontend.git
   git push -u origin main
   ```

---

## 4. Deploy to Vercel

1. Sign in to [Vercel](https://vercel.com/) → **Add New → Project** and import your GitHub repository.
2. Confirm Framework Preset is **Next.js** (build command: `next build`, install command: `npm install`).
3. Add the **Environment Variables** in **Project Settings → Environment Variables** (select **Production** and **Preview**):
   - `NEXT_PUBLIC_SUPABASE_URL` — your Supabase Project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` — your Supabase anon public key
   - `ADMIN_EMAIL` — your owner email (**never** prefix with `NEXT_PUBLIC_`)
   - `NEXT_PUBLIC_SITE_URL` — `https://sbultra.com` *(recommended so canonical URLs, Open Graph, `robots.txt`, and `sitemap.xml` all point to `https://sbultra.com`)*
4. Click **Deploy** and wait for the green build.

---

## 5. Connect Custom Domain (`sbultra.com`)

1. In Vercel → **Project Settings → Domains**, add:
   - `sbultra.com` (primary)
   - `www.sbultra.com` (set to **Redirect to `sbultra.com`**)
2. Update your DNS records at your domain registrar using the exact values Vercel displays (typically an `A` record for `@` pointing to `76.76.21.21` and a `CNAME` record for `www` pointing to `cname.vercel-dns.com`).
3. Wait for DNS propagation and verify HTTPS/SSL certificate shows **Valid**.
4. In **Supabase → Authentication → URL Configuration**, update:
   - **Site URL:** `https://sbultra.com`
   - **Redirect URLs:** `https://sbultra.com/**`
5. Final live verification checklist:
   - [ ] `https://sbultra.com/` loads cleanly with the **"SB ULTRA"** wordmark and light-editorial theme
   - [ ] `https://sbultra.com/sitemap.xml` lists `/`, `/about`, `/contact`, `/privacy-policy`, `/terms`, and all `/device/[slug]` pages
   - [ ] `https://sbultra.com/robots.txt` disallows `/admin` and points to `https://sbultra.com/sitemap.xml`
   - [ ] `https://sbultra.com/admin` redirects signed-out visitors to `/admin/login`
   - [ ] Signing in as `ADMIN_EMAIL` works and publishing a new device updates the live site immediately
   - [ ] Spec-card images uploaded via `/admin` load cleanly from `*.supabase.co`
   - [ ] Submit `https://sbultra.com/sitemap.xml` in **Google Search Console**
