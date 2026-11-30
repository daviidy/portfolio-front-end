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

// Title, description, canonical, Open Graph and Twitter for a simple page.
// The root layout's title template adds " | <name>" to `title`.
export function pageMetadata({
  title,
  description,
  path,
}: {
  title: string;
  description: string;
  path: string;
}) {
  const url = absoluteUrl(path);
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName: "Nda David Yao",
      locale: "en_US",
      type: "website" as const,
    },
    twitter: {
      card: "summary_large_image" as const,
      title,
      description,
    },
  };
}
