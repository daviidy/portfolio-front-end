import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

// page.tsx is a client component, so its metadata lives here.
export const metadata: Metadata = {
  ...pageMetadata({
    title: "Right Quad Comeback: 8-Week Home Strength Program",
    description:
      "An 8-week, phase-by-phase home program to rebuild right quad strength after patellar tendon repair, from wall sits to single-leg box squats, with session and strength-check tracking.",
    path: "/quad-comeback",
  }),
  // Password-gated personal page: keep it out of search results.
  robots: { index: false, follow: true },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
