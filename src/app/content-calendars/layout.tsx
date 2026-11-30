import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

// page.tsx is a client component, so its metadata lives here.
export const metadata: Metadata = {
  ...pageMetadata({
    title: "Content Calendars",
    description:
      "My monthly content calendars for Instagram Reels and Stories, organized by year and month.",
    path: "/content-calendars",
  }),
  // Password-gated personal page: keep it out of search results.
  robots: { index: false, follow: true },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
