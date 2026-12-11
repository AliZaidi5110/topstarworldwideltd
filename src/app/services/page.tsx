import Link from "next/link";
import { Breadcrumbs, EditorialImage, PageIntro } from "@/components/structure";
import { services } from "@/server/catalogue";
import { metadata as pageMetadata } from "@/lib/seo";
import { money } from "@/lib/salon";
export const metadata=pageMetadata("Salon services","Browse cuts, colour, styling and beauty services with appointment lengths and prices.","/services");
export default async function Services() {
 const items=await services();
 return <div className="wrap py-14"><Breadcrumbs items={[{name:"Services",path:"/services"}]}/><PageIntro title="The salon menu" description="Explore appointment lengths and prices, then book a time that suits you."/>
 {[...new Set(items.map(item=>item.category))].map(category=><section className="mb-10" key={category}><h2 className="mb-5">{category}</h2><div className="grid gap-5 md:grid-cols-2">{items.filter(item=>item.category===category).map(item=><article key={item.slug} className="grid overflow-hidden rounded-card border border-black/10 bg-white sm:grid-cols-[9rem_1fr]"><div className="relative min-h-36"><EditorialImage src={item.image} alt={item.name+" inspiration"}/></div><div className="p-5"><h3 className="text-3xl"><Link className="under" href={"/services/"+item.slug}>{item.name}</Link></h3><p className="mt-2">{item.description}</p><p className="mt-3 font-semibold">{item.duration} min · {money(item.price)}</p></div></article>)}</div></section>)}{items.length===0&&<p>Appointments will appear when services are published.</p>}</div>;
}
