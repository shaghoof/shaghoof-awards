# shaghoof-awards
Shaghoof Awards – A community platform for passionate people to connect, share, and vote for excellence.

A frontend MVP for the Shaghoof community awards and public voting experience.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Current prototype behavior

- Arabic RTL landing page and introduction slideshow.
- Award category navigation.
- Responsive portrait nominee cards with expandable post content and multi-category submissions.
- Verified email login for members and guests; one vote per category in the database.
- Submitted LinkedIn posts use LinkedIn's official embed URL when a post identifier is present. If not, submitters must add the post text or an image manually; the original LinkedIn URL is retained.
- Submitted posts and media are stored through Supabase after email verification.
- Shaghoof logo asset included in `public/shaghoof-logo.webp`.

## Supabase setup

1. Create or open the Supabase project.
2. Copy `.env.example` to `.env.local` and set:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
3. Apply `supabase/migrations/202612290001_initial_platform.sql` from the Supabase SQL Editor or by the Supabase CLI.
4. In Supabase Authentication > URL Configuration, add the site URL and callback URL:
   - Local: `http://localhost:3000/auth/callback`
   - Production: `https://YOUR-DOMAIN/auth/callback`
5. Add an SMTP provider for production email OTP/magic links.
6. The current Super Admin email is `zein531246@gmail.com`; it is stored in `app_settings.super_admin_email`.

The platform uses:

- Supabase Auth with verified email magic links.
- PostgreSQL tables for profiles, whitelisted members, categories, posts, post categories, and votes.
- A unique constraint on `(user_id, category_key)` and an atomic `cast_vote` RPC.
- RLS policies plus admin-only RPCs for vote statistics and member management.
- Category keys stored in PostgreSQL; category Arabic names can be edited by Super Admin.
- Supabase Storage bucket `shaghoof-posts` for submitted post images.

The app does not fetch or scrape LinkedIn post content. Official embeds may be restricted by LinkedIn or browser settings; manual post content is the fallback.
