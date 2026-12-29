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
- Vote confirmation and one-vote-per-category behavior in the current browser session.
- Submitted LinkedIn posts use LinkedIn's official embed URL when a post identifier is present. If not, submitters must add the post text or an image manually; the original LinkedIn URL is retained.
- Submitted posts, including manual image data, are stored in the submitting browser's local storage and are not shared with other users.
- Shaghoof logo asset included in `public/shaghoof-logo.webp`.

## Before production

Voting is currently frontend-only demo behavior. It is not secure and votes are not persisted. Connect Supabase and implement server-side vote validation, rate limiting / voter verification, and admin authentication before public launch. Replace sample nominees and placeholder LinkedIn URLs with approved submissions.

The app does not fetch or scrape LinkedIn post content. Official embeds may be restricted by LinkedIn or browser settings; manual post content is the fallback. Browser local storage is prototype-only and has limited capacity, especially for images.
