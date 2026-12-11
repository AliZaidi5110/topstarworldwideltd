import type { MetadataRoute } from "next";
import { absolute } from "@/lib/seo";
import { posts,products,services } from "@/server/catalogue";
export default async function sitemap():Promise<MetadataRoute.Sitemap>{
 if(process.env.SITE_INDEXING!=="true")return [];
 const [menu,shop,blog]=await Promise.all([services(),products(),posts()]);
 return [...["/","/about","/services","/shop","/gallery","/contact","/blog","/book","/privacy","/terms","/cancellations","/cookies"].map(path=>({url:absolute(path)})),...menu.map(item=>({url:absolute("/services/"+item.slug)})),...shop.map(item=>({url:absolute("/shop/"+item.slug)})),...blog.map(item=>({url:absolute("/blog/"+item.slug),lastModified:item.updatedAt??undefined}))];
}
