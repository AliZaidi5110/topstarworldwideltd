import type { MetadataRoute } from "next";
import { absolute } from "@/lib/seo";
export default function robots():MetadataRoute.Robots {
 return process.env.SITE_INDEXING==="true"?{rules:{userAgent:"*",allow:"/",disallow:["/admin","/api","/account","/cart","/checkout","/activate","/book/confirmation"]},sitemap:absolute("/sitemap.xml")}:{rules:{userAgent:"*",disallow:"/"}};
}
