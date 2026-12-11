import { Cormorant_Garamond, DM_Sans } from "next/font/google";
import type { ReactNode } from "react";
import { Footer, Header } from "@/components/structure";
import { salon } from "@/lib/salon";
import { storeSettings } from "@/server/settings";
import { Consent } from "@/components/consent";
import { StorefrontChrome } from "@/components/storefront-chrome";
import "./globals.css";
const heading = Cormorant_Garamond({ subsets:["latin"],weight:["500","600"],variable:"--font-heading",display:"swap" });
const body = DM_Sans({ subsets:["latin"],variable:"--font-body",display:"swap" });
export const metadata = { metadataBase:new URL(salon.url), verification:{google:process.env.GOOGLE_SITE_VERIFICATION} };
export default async function Layout({children}: {children:ReactNode}) {
  const {business}=await storeSettings();
  const quickContact = business.whatsapp ? "https://wa.me/"+business.whatsapp.replace(/[^0-9]/g,"") : business.phone ? "tel:"+business.phone : undefined;
  return <html lang="en-GB"><body className={heading.variable+" "+body.variable}><a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-4">Skip to content</a><StorefrontChrome><Header/></StorefrontChrome><main id="main">{children}</main><StorefrontChrome><Footer/>{quickContact && <a className="fixed right-4 bottom-4 z-20 rounded-full bg-moss px-5 py-3 font-semibold text-white shadow-card" href={quickContact}>{business.whatsapp?"WhatsApp":"Call salon"}</a>}<Consent banner analyticsId={process.env.NEXT_PUBLIC_GA_ID} metaPixel={process.env.NEXT_PUBLIC_META_PIXEL_ID}/></StorefrontChrome></body></html>;
}
