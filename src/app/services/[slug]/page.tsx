import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs, EditorialImage, PageIntro, Structured } from "@/components/structure";
import { Button } from "@/components/ui/button";
import { services } from "@/server/catalogue";
import { absolute, metadata as pageMetadata } from "@/lib/seo";
import { money, salon } from "@/lib/salon";
import { storeSettings } from "@/server/settings";
type Props={params:Promise<{slug:string}>};
async function lookup(params:Props["params"]) {const {slug}=await params;return (await services()).find(item=>item.slug===slug);}
export async function generateMetadata({params}:Props){const item=await lookup(params);return item?pageMetadata(item.name+" | Top Star",item.description,"/services/"+item.slug):{};}
export default async function Service({params}:Props){
 const item=await lookup(params);if(!item)notFound();
 const {policy}=await storeSettings();
 const path="/services/"+item.slug;
 const faq=[{q:"How long is this appointment?",a:`Allow about ${item.duration} minutes for this service.`},{q:"Can I change my appointment?",a:`Online changes are available up to ${policy.cancellationHours} hours before your appointment.`}];
 return <div className="wrap py-14"><Breadcrumbs items={[{name:"Services",path:"/services"},{name:item.name,path}]}/><div className="grid items-center gap-8 md:grid-cols-2"><div><PageIntro title={item.name} description={item.description}/><p className="mb-5 font-semibold">{item.duration} min · {money(item.price)}</p><Button asChild><Link href={"/book?service="+item.slug}>Book this service</Link></Button></div><div className="relative min-h-80 overflow-hidden rounded-card"><EditorialImage src={item.image} alt={item.name+" inspiration"} /></div></div><section className="mt-12"><h2>Appointment questions</h2>{faq.map(({q,a})=><details key={q} className="mt-4"><summary className="cursor-pointer font-semibold">{q}</summary><p>{a}</p></details>)}</section><Structured data={{"@context":"https://schema.org","@type":"Service",name:item.name,description:item.description,url:absolute(path),provider:{"@type":"HairSalon",name:salon.name},offers:{"@type":"Offer",price:item.price/100,priceCurrency:salon.currency}}}/><Structured data={{"@context":"https://schema.org","@type":"FAQPage",mainEntity:faq.map(({q,a})=>({"@type":"Question",name:q,acceptedAnswer:{"@type":"Answer",text:a}}))}}/></div>;
}
