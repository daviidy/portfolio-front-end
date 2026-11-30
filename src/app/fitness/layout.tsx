import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

// page.tsx is a client component, so its metadata lives here.
export const metadata: Metadata = {
  ...pageMetadata({
    title: "Fitness Trackers",
    description:
      "My personal training trackers: an 8-week Right Quad Comeback program for patellar tendon recovery and a 4-week Bicep Push arm program, with every session logged.",
    path: "/fitness",
  }),
  // Password-gated personal page: keep it out of search results.
  robots: { index: false, follow: true },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
