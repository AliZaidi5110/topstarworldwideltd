import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs, PageIntro, Structured } from "@/components/structure";
import { absolute, metadata as pageMetadata } from "@/lib/seo";
import { salon } from "@/lib/salon";
import { posts } from "@/server/catalogue";
type Props={params:Promise<{slug:string}>};
async function lookup(params:Props["params"]){const {slug}=await params;return (await posts()).find(item=>item.slug===slug);}
export async function generateMetadata({params}:Props){const item=await lookup(params);return item?pageMetadata(item.title+" | Top Star",item.body.slice(0,155),"/blog/"+item.slug):{};}
export default async function Article({params}:Props){
 const item=await lookup(params);if(!item)notFound();
 const path="/blog/"+item.slug;
 return <article className="wrap py-14"><Breadcrumbs items={[{name:"Journal",path:"/blog"},{name:item.title,path}]}/><PageIntro title={item.title} description="Top Star salon journal"/><div className="max-w-2xl whitespace-pre-line">{item.body}</div><Link className="under mt-6 inline-block" href="/services">Explore salon services</Link><Structured data={{"@context":"https://schema.org","@type":"Article",headline:item.title,articleBody:item.body,datePublished:item.publishedAt?.toISOString(),dateModified:item.updatedAt?.toISOString(),author:{"@type":"Organization",name:salon.name,url:absolute("/")},mainEntityOfPage:absolute(path)}}/></article>;
}
