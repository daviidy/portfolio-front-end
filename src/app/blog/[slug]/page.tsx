import { getBlogPosts, getPost } from "@/data/blog";
import {
  getDevToComments,
  getDevToSlugMap,
  getNewSlugForLegacy,
  isLegacyDevToSlug,
} from "@/data/devto";
import { absoluteUrl } from "@/lib/seo";
import { DATA } from "@/data/resume";
import { formatDate } from "@/lib/utils";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import { Comments } from "@/components/comments";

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

export async function generateStaticParams() {
  try {
    const [posts, devTo] = await Promise.all([getBlogPosts(), getDevToSlugMap()]);
    // Readable URLs, plus the old /blog/devto-<id> URLs as redirect pages.
    return [
      ...posts.map((post) => ({ slug: post.slug })),
      ...devTo.map((entry) => ({ slug: entry.legacySlug })),
    ];
  } catch (error) {
    console.error('Error generating static params:', error);
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: {
    slug: string;
  };
}): Promise<Metadata | undefined> {
  try {
    if (isLegacyDevToSlug(params.slug)) {
      const newSlug = await getNewSlugForLegacy(params.slug);
      if (!newSlug) return undefined;
      const target = absoluteUrl(`/blog/${newSlug}`);
      return {
        title: "Redirecting…",
        alternates: { canonical: target },
        robots: { index: false, follow: true },
      };
    }

    let post = await getPost(params.slug);
    if (!post) return undefined;

    let {
      title,
      publishedAt: publishedTime,
      summary: description,
      image,
    } = post.metadata;
    const url = absoluteUrl(`/blog/${post.slug}`);
    let ogImage = image ? image : `${DATA.url}/dave.png`;

    return {
      title,
      description,
      alternates: { canonical: url },
      openGraph: {
        title,
        description,
        type: "article",
        publishedTime,
        url,
        siteName: DATA.name,
        authors: [DATA.name],
        images: [
          {
            url: ogImage,
            alt: title,
          },
        ],
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: [ogImage],
      },
    };
  } catch (error) {
    console.error('Error generating metadata:', error);
    return {
      title: 'Blog Post',
      description: 'Loading...',
    };
  }
}

export default async function Blog({
  params,
}: {
  params: {
    slug: string;
  };
}) {
  if (isLegacyDevToSlug(params.slug)) {
    const newSlug = await getNewSlugForLegacy(params.slug);
    if (!newSlug) notFound();
    const target = `/blog/${newSlug}`;
    // Static export on GitHub Pages has no server redirects: instant meta
    // refresh + JS fallback + visible link. Canonical/noindex are in metadata.
    return (
      <section>
        <meta httpEquiv="refresh" content={`0; url=${target}`} />
        <script
          dangerouslySetInnerHTML={{
            __html: `window.location.replace(${JSON.stringify(target)});`,
          }}
        />
        <p className="text-sm text-muted-foreground">
          This post has moved to <Link href={target}>{absoluteUrl(target)}</Link>.
        </p>
      </section>
    );
  }

  let post = await getPost(params.slug);

  if (!post) {
    // A known post that failed to load (e.g. DEV.to rate limit) must fail the
    // build instead of shipping a 404 at its URL.
    const known = (await getDevToSlugMap()).some((e) => e.slug === params.slug);
    if (known) throw new Error(`Could not load blog post "${params.slug}"`);
    notFound();
  }

  // Fetch comments if it's a dev.to post
  let comments: DevToComment[] = [];
  if (post.metadata.devToUrl && post.devToId) {
    try {
      comments = await getDevToComments(post.devToId);
    } catch (error) {
      console.error('Error fetching comments:', error);
      // Continue rendering the page even if comments fail to load
    }
  }

  return (
    <section id="blog">
      <script
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BlogPosting",
            headline: post.metadata.title,
            datePublished: post.metadata.publishedAt,
            dateModified: post.metadata.publishedAt,
            description: post.metadata.summary,
            image: post.metadata.image
              ? post.metadata.image
              : `${DATA.url}/dave.png`,
            url: absoluteUrl(`/blog/${post.slug}`),
            mainEntityOfPage: absoluteUrl(`/blog/${post.slug}`),
            author: {
              "@type": "Person",
              name: DATA.name,
            },
          }),
        }}
      />
      <h1 className="title font-medium text-2xl tracking-tighter max-w-[650px]">
        {post.metadata.title}
      </h1>
      <div className="flex justify-between items-center mt-2 mb-8 text-sm max-w-[650px]">
        <Suspense fallback={<p className="h-5" />}>
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            {formatDate(post.metadata.publishedAt)}
          </p>
        </Suspense>
        {post.metadata.devToUrl && (
          <Link
            href={post.metadata.devToUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-neutral-600 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200"
          >
            Read on Dev.to →
          </Link>
        )}
      </div>
      <article
        className="prose dark:prose-invert max-w-none
          prose-pre:bg-neutral-100 dark:prose-pre:bg-neutral-900
          prose-pre:border prose-pre:border-neutral-200 dark:prose-pre:border-neutral-800
          prose-pre:rounded-lg
          prose-code:before:content-none prose-code:after:content-none
          prose-code:font-normal
          prose-code:bg-neutral-100 dark:prose-code:bg-neutral-900
          prose-code:rounded
          prose-code:px-1
          prose-code:py-0.5
          prose-code:text-neutral-800 dark:prose-code:text-neutral-200
          prose-a:text-blue-500 hover:prose-a:text-blue-400
          prose-headings:font-medium
          prose-h2:text-xl prose-h2:tracking-tight
          prose-p:leading-7
          prose-li:leading-7"
        dangerouslySetInnerHTML={{ __html: post.source }}
      ></article>

      {post.metadata.devToUrl && (
        <Comments 
          comments={comments} 
          articleUrl={post.metadata.devToUrl}
          commentsCount={post.metadata.commentsCount || 0}
        />
      )}
    </section>
  );
}
