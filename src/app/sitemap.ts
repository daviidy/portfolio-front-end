import fs from "fs";
import matter from "gray-matter";
import type { MetadataRoute } from "next";
import path from "path";
import { getDevToPosts } from "@/data/devto";
import { absoluteUrl } from "@/lib/seo";

// URLs here must match each page's canonical exactly (see src/lib/seo.ts).
// Not listed (noindex): /roadmap/guide, the password-gated personal pages
// (/dreams, /fitness, /bicep-comeback, /quad-comeback, /content-calendars)
// and old /blog/devto-<id> redirect pages.
const STATIC_ROUTES = [
  "/",
  "/about",
  "/blog",
  "/ebook",
  "/resources",
  "/resources/retirement-tax-calculator",
  "/roadmap",
  "/workshop",
  "/workshop/call",
];

function getLocalPostSlugs(): { slug: string; lastModified: Date }[] {
  const contentDir = path.join(process.cwd(), "content");
  if (!fs.existsSync(contentDir)) return [];
  return fs
    .readdirSync(contentDir)
    .filter((file) => path.extname(file) === ".mdx")
    .map((file) => {
      const slug = path.basename(file, path.extname(file));
      const source = fs.readFileSync(path.join(contentDir, file), "utf-8");
      const { data } = matter(source);
      return {
        slug,
        lastModified: data.publishedAt ? new Date(data.publishedAt) : new Date(),
      };
    });
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = getLocalPostSlugs();
  const devToPosts = await getDevToPosts();
  return [
    ...STATIC_ROUTES.map((route) => ({
      url: absoluteUrl(route),
      lastModified: new Date(),
    })),
    ...posts.map((post) => ({
      url: absoluteUrl(`/blog/${post.slug}`),
      lastModified: post.lastModified,
    })),
    ...devToPosts.map((post) => ({
      url: absoluteUrl(`/blog/${post.slug}`),
      lastModified: new Date(post.metadata.publishedAt),
    })),
  ];
}
