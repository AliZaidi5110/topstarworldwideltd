import type { NextConfig } from "next";
const config: NextConfig = {
  images: { formats: ["image/avif", "image/webp"], remotePatterns: [
    { protocol: "https", hostname: "*.public.blob.vercel-storage.com", pathname: "/product-images/**" },
    { protocol: "https", hostname: "images.unsplash.com", pathname: "/photo-*" },
    ...(process.env.SALON_IMAGE_HOST ? [{protocol:"https" as const,hostname:process.env.SALON_IMAGE_HOST,pathname:"/**"}] : []),
  ] },
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      { key: "Strict-Transport-Security", value: "max-age=31536000" },
    ] }];
  },
};
export default config;
