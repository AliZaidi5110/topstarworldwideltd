import { notFound } from "next/navigation";
import { AddToCart } from "@/components/cart";
import { Breadcrumbs,EditorialImage,PageIntro,Structured } from "@/components/structure";
import { products } from "@/server/catalogue";
import { absolute,metadata as pageMetadata } from "@/lib/seo";
import { money,salon } from "@/lib/salon";
type Props={params:Promise<{slug:string}>};
async function lookup(params:Props["params"]){const {slug}=await params;return (await products()).find(item=>item.slug===slug);}
export async function generateMetadata({params}:Props){const item=await lookup(params);return item?pageMetadata(item.name+" | Top Star",item.description,"/shop/"+item.slug):{};}
export default async function Product({params}:Props){
 const item=await lookup(params);if(!item)notFound();
 const path="/shop/"+item.slug;
 return <div className="wrap py-14"><Breadcrumbs items={[{name:"Shop",path:"/shop"},{name:item.name,path}]}/><div className="grid gap-8 md:grid-cols-2"><div className="stack">{item.images.map((src,index)=><div className="relative aspect-square overflow-hidden rounded-card" key={src+index}><EditorialImage src={src} alt={"Product view "+(index+1)+" for "+item.name}/></div>)}</div><div><PageIntro title={item.name} description={item.description}/><p className="mb-5 text-xl font-semibold">{money(item.price)}</p><AddToCart variants={item.variants} name={item.name} currency={salon.currency}/></div></div><Structured data={{"@context":"https://schema.org","@type":"Product",name:item.name,description:item.description,image:item.images,offers:item.variants.map(variant=>({"@type":"Offer",name:variant.name,url:absolute(path),price:variant.price/100,priceCurrency:salon.currency,availability:"https://schema.org/"+(variant.available>0?"InStock":"OutOfStock")}))}}/></div>;
}
