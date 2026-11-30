import { canonical } from "@/lib/seo";
import BlurFade from "@/components/magicui/blur-fade";
import { getBlogPosts } from "@/data/blog";
import Link from "next/link";
import { POPULAR_POSTS, START_HERE } from "@/data/featured";

export const metadata = {
  alternates: canonical("/blog"),
  title: "Blog",
  description: "My thoughts on software development, life, and more.",
};

const BLUR_FADE_DELAY = 0.04;

export default async function BlogPage() {
  const posts = await getBlogPosts();

  return (
    <section>
      <BlurFade delay={BLUR_FADE_DELAY}>
        <h1 className="font-medium text-2xl mb-8 tracking-tighter">blog</h1>
      </BlurFade>
      <BlurFade delay={BLUR_FADE_DELAY * 1.5}>
        <div className="mb-10 space-y-6">
          <div>
            <h2 className="text-sm font-medium text-muted-foreground mb-3">popular posts</h2>
            {POPULAR_POSTS.map((p) => (
              <Link key={p.href} href={p.href} className="block mb-2 tracking-tight hover:underline underline-offset-4">
                {p.title}
              </Link>
            ))}
          </div>
          <div>
            <h2 className="text-sm font-medium text-muted-foreground mb-3">start here</h2>
            {START_HERE.map((r) => (
              <Link key={r.href} href={r.href} className="block mb-2 tracking-tight hover:underline underline-offset-4">
                {r.title}
                <span className="text-xs text-muted-foreground"> · {r.kicker.toLowerCase()}</span>
              </Link>
            ))}
          </div>
          <h2 className="text-sm font-medium text-muted-foreground">all posts</h2>
        </div>
      </BlurFade>
      {posts
        .sort((a, b) => {
          if (
            new Date(a.metadata.publishedAt) > new Date(b.metadata.publishedAt)
          ) {
            return -1;
          }
          return 1;
        })
        .map((post, id) => (
          <BlurFade delay={BLUR_FADE_DELAY * 2 + id * 0.05} key={post.slug}>
            <Link
              className="flex flex-col space-y-1 mb-4"
              href={`/blog/${post.slug}`}
            >
              <div className="w-full flex flex-col">
                <p className="tracking-tight">{post.metadata.title}</p>
                <p className="h-6 text-xs text-muted-foreground">
                  {post.metadata.publishedAt}
                </p>
              </div>
            </Link>
          </BlurFade>
        ))}
    </section>
  );
}
