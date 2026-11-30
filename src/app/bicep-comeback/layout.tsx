import type { Metadata } from "next";
import { canonical } from "@/lib/seo";

// page.tsx is a client component, so its canonical lives here.
export const metadata: Metadata = {
  alternates: canonical("/bicep-comeback"),
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
