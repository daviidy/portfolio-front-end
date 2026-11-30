import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

// page.tsx is a client component, so its metadata lives here.
export const metadata: Metadata = {
  ...pageMetadata({
    title: "My Dreams",
    description:
      "My personal dream board: the goals I'm working toward and the ones I've already achieved.",
    path: "/dreams",
  }),
  // Password-gated personal page: keep it out of search results.
  robots: { index: false, follow: true },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
