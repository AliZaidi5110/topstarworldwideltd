import type { Metadata } from "next";
import { salon } from "./salon";
export const absolute = (path: string) => new URL(path, salon.url).toString();
export function metadata(title: string, description: string, path: string, privatePage = false): Metadata {
  const image = absolute("/og?title=" + encodeURIComponent(title.slice(0, 70)));
  return { title, description, alternates: { canonical: absolute(path) },
    robots: privatePage || process.env.SITE_INDEXING !== "true" ? { index: false, follow: !privatePage } : undefined,
    openGraph: { title, description, url: absolute(path), siteName: salon.name, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}
