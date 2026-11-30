import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

// page.tsx is a client component, so its metadata lives here.
export const metadata: Metadata = {
  ...pageMetadata({
    title: "Bicep Push: 4-Week Arm Program",
    description:
      "A 4-week arm program to grow from 16.5\" to 17.5\": gym sessions Tuesday and Thursday plus home workouts with incline curls, cables, 21s and slow eccentrics.",
    path: "/bicep-comeback",
  }),
  // Password-gated personal page: keep it out of search results.
  robots: { index: false, follow: true },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
