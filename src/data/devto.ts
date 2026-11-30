import fs from 'fs';
import path from 'path';

interface DevToArticle {
  id: number;
  title: string;
  description: string;
  published_at: string;
  slug: string;
  body_markdown: string;
  url: string;
  cover_image: string | null;
  comments_count: number;
}

interface DevToComment {
  id: number;
  created_at: string;
  body_html: string;
  user: {
    name: string;
    username: string;
    profile_image: string;
  };
  children: DevToComment[];
}

const DEV_TO_API = 'https://dev.to/api';
const DEV_TO_API_KEY = process.env.DEV_TO_API_KEY ?? '';

// Hand-picked short slugs for posts whose DEV.to slug is very long.
// Keyed by DEV.to article id so they never change if a title is edited.
const SLUG_OVERRIDES: Record<number, string> = {
  1656028: 'aws-cognito-authentication-authorization-spring-boot',
  3348038: '3-ways-to-stop-feeling-like-an-imposter-in-tech',
};

// Old URL format, kept as redirect pages: /blog/devto-<id>
export const LEGACY_PREFIX = 'devto-';

export function isLegacyDevToSlug(slug: string) {
  return /^devto-\d+$/.test(slug);
}

// DEV.to slugs end in a random suffix ("...-spring-boot-4713", "...-ai-cl3").
// Drop that last segment when it is short and contains a digit.
export function blogSlugFor(article: { id: number; slug: string }) {
  if (SLUG_OVERRIDES[article.id]) return SLUG_OVERRIDES[article.id];
  const parts = article.slug.split('-');
  const last = parts[parts.length - 1];
  if (parts.length > 1 && last.length >= 2 && last.length <= 5 && /\d/.test(last)) {
    parts.pop();
  }
  return parts.join('-') || `post-${article.id}`;
}

function toPost(article: DevToArticle, slug: string, source = '') {
  return {
    slug,
    devToId: article.id,
    metadata: {
      title: article.title,
      publishedAt: article.published_at,
      summary: article.description,
      image: article.cover_image,
      devToUrl: article.url,
      commentsCount: article.comments_count,
    },
    source,
  };
}

const DEV_TO_USERNAME = 'daviidy';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// DEV.to rate-limits bursts (HTTP 429 "Retry later") during static builds.
// Retry with backoff so a build never ships a post as a 404.
async function devToFetch(url: string, init: RequestInit & { next?: { revalidate?: number } } = {}) {
  let response: Response | null = null;
  for (let attempt = 0; attempt < 6; attempt++) {
    // Retries use a distinct URL so a cached 429 is not replayed from the
    // Next.js data cache (no-store is not allowed in a static export).
    const target = attempt === 0 ? url : `${url}${url.includes('?') ? '&' : '?'}_retry=${attempt}`;
    response = await fetch(target, init);
    if (response.status !== 429 && response.status < 500) return response;
    const retryAfter = Number(response.headers.get('retry-after'));
    await sleep((retryAfter > 0 ? retryAfter * 1000 : 1000 * 2 ** attempt) + Math.random() * 500);
  }
  return response!;
}

async function fetchMyArticles(): Promise<DevToArticle[]> {
  if (DEV_TO_API_KEY) {
    const response = await devToFetch(`${DEV_TO_API}/articles/me?per_page=1000`, {
      headers: {
        'api-key': DEV_TO_API_KEY
      },
      next: { revalidate: 3600 }
    });
    if (response.ok) return response.json();
    console.error('Failed to fetch dev.to posts:', await response.text());
  }
  // Fallback: public list of published articles (no key needed).
  const response = await devToFetch(
    `${DEV_TO_API}/articles?username=${DEV_TO_USERNAME}&per_page=1000`,
    { next: { revalidate: 3600 } }
  );
  if (!response.ok) {
    console.error('Failed to fetch public dev.to posts:', await response.text());
    return [];
  }
  return response.json();
}

// Assigns each article a unique, stable blog slug (id appended on collision).
function assignSlugs(articles: DevToArticle[], reserved: Set<string> = new Set()) {
  const used = new Set(reserved);
  const sorted = [...articles].sort((a, b) => a.id - b.id);
  const map = new Map<number, string>();
  for (const a of sorted) {
    let slug = blogSlugFor(a);
    if (used.has(slug) || isLegacyDevToSlug(slug)) slug = `${slug}-${a.id}`;
    used.add(slug);
    map.set(a.id, slug);
  }
  return map;
}

let slugMapPromise: Promise<{ articles: DevToArticle[]; map: Map<number, string> }> | null = null;
function getSlugMap(reserved?: Set<string>) {
  if (!slugMapPromise) {
    slugMapPromise = fetchMyArticles()
      .then((articles) => ({ articles, map: assignSlugs(articles, reserved) }))
      .catch((error) => {
        console.error('Error fetching dev.to posts:', error);
        slugMapPromise = null;
        return { articles: [] as DevToArticle[], map: new Map<number, string>() };
      });
  }
  return slugMapPromise;
}

// Local MDX slugs are reserved so a DEV.to slug never shadows a local post.
function localMdxSlugs() {
  const dir = path.join(process.cwd(), 'content');
  if (!fs.existsSync(dir)) return new Set<string>();
  return new Set(
    fs.readdirSync(dir)
      .filter((f) => path.extname(f) === '.mdx')
      .map((f) => path.basename(f, '.mdx'))
  );
}
const reservedSlugs = localMdxSlugs();

export async function getDevToSlugMap() {
  const { articles, map } = await getSlugMap(reservedSlugs);
  return articles.map((a) => ({ id: a.id, slug: map.get(a.id)!, legacySlug: `${LEGACY_PREFIX}${a.id}` }));
}

export async function getDevToIdForSlug(slug: string): Promise<number | null> {
  const entries = await getDevToSlugMap();
  return entries.find((e) => e.slug === slug)?.id ?? null;
}

export async function getNewSlugForLegacy(legacySlug: string): Promise<string | null> {
  const id = Number(legacySlug.replace(LEGACY_PREFIX, ''));
  const entries = await getDevToSlugMap();
  return entries.find((e) => e.id === id)?.slug ?? null;
}

export async function getDevToPosts() {
  try {
    const { articles, map } = await getSlugMap(reservedSlugs);
    return articles.map((article) => toPost(article, map.get(article.id)!));
  } catch (error) {
    console.error('Error fetching dev.to posts:', error);
    return [];
  }
}

// Accepts a blog slug, or a DEV.to article id (number or "devto-<id>").
export async function getDevToPost(slugOrId: string | number) {
  try {
    let articleId: number | null = null;
    if (typeof slugOrId === 'number') articleId = slugOrId;
    else if (isLegacyDevToSlug(slugOrId)) articleId = Number(slugOrId.replace(LEGACY_PREFIX, ''));
    else articleId = await getDevToIdForSlug(slugOrId);
    if (!articleId) return null;

    const response = await devToFetch(`${DEV_TO_API}/articles/${articleId}`, {
      headers: DEV_TO_API_KEY ? { 'api-key': DEV_TO_API_KEY } : {},
      next: { revalidate: 3600 }
    });

    if (!response.ok) {
      console.error('Failed to fetch dev.to post:', await response.text());
      return null;
    }

    const article: DevToArticle = await response.json();
    const { map } = await getSlugMap(reservedSlugs);
    const slug = map.get(article.id) ?? blogSlugFor(article);
    return toPost(article, slug, article.body_markdown);
  } catch (error) {
    console.error('Error fetching dev.to post:', error);
    return null;
  }
}

export async function getDevToComments(articleId: string | number) {
  try {
    const id = String(articleId).replace(LEGACY_PREFIX, '');
    const response = await devToFetch(`${DEV_TO_API}/comments?a_id=${id}`, {
      next: { revalidate: 3600 }
    });

    if (!response.ok) {
      console.error('Failed to fetch dev.to comments:', await response.text());
      return [];
    }

    const text = await response.text();
    if (!text) {
      return [];
    }

    try {
      const comments: DevToComment[] = JSON.parse(text);
      return comments;
    } catch (parseError) {
      console.error('Error parsing comments JSON:', parseError, 'Response text:', text);
      return [];
    }
  } catch (error) {
    console.error('Error fetching dev.to comments:', error);
    return [];
  }
}
