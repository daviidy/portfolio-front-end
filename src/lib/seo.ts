// Canonical URL rules for david-yao.com (GitHub Pages static export).
// - Always https, apex domain (no www).
// - No trailing slash: GitHub Pages serves /blog from blog.html and 404s on /blog/.
// - Homepage is the bare origin (matches how Next.js renders "/" canonicals).
export const SITE_URL = "https://david-yao.com";

export function absoluteUrl(path: string = "/"): string {
  if (!path || path === "/") return SITE_URL;
  const clean = `/${path.replace(/^\/+/, "").replace(/\/+$/, "")}`;
  return `${SITE_URL}${clean}`;
}

export function canonical(path: string) {
  return { canonical: absoluteUrl(path) };
}
