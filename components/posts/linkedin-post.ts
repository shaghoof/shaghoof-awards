export type LinkedInPostFields = {
  name: string;
  handle: string;
  title: string;
  description: string;
  category: string | string[];
  url: string;
  visual?: string;
  avatarData?: string;
  postText?: string;
  imageData?: string;
};

export type PostSubmission = {
  title: string;
  url: string;
  description: string;
  categories: string[];
  avatarData: string;
  postText: string;
  imageData: string;
};

const LINKEDIN_HOST = /(^|\.)linkedin\.com$/i;

export function normalizeLinkedInUrl(value: string): string | null {
  try {
    const url = new URL(value.trim());
    const isLinkedInDomain = LINKEDIN_HOST.test(url.hostname);
    const isLinkedInShortLink = url.hostname.toLowerCase() === "lnkd.in";
    const isPostPath = /^\/(?:posts|feed\/update|embed\/feed\/update)\//i.test(url.pathname);

    if (url.protocol !== "https:" || (!isLinkedInDomain && !isLinkedInShortLink)) {
      return null;
    }
    if (isLinkedInDomain && !isPostPath) return null;
    if (isLinkedInShortLink && url.pathname === "/") return null;

    return url.toString();
  } catch {
    return null;
  }
}

export function getLinkedInEmbedUrl(value: string): string | null {
  const normalizedUrl = normalizeLinkedInUrl(value);
  if (!normalizedUrl) return null;

  const path = new URL(normalizedUrl).pathname;
  const urnMatch = path.match(/urn:li:(activity|share|ugcPost):(\d+)/i);
  const postMatch = path.match(/(?:activity|share|ugcPost)[-_:](\d+)/i);
  const id = urnMatch?.[2] ?? postMatch?.[1];
  const type = urnMatch?.[1] ?? "activity";

  if (!id) return null;

  return `https://www.linkedin.com/embed/feed/update/urn:li:${type}:${id}`;
}
