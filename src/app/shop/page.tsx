import Link from "next/link";
import { Breadcrumbs,EditorialImage,PageIntro } from "@/components/structure";
import { Button } from "@/components/ui/button";
import { products } from "@/server/catalogue";
import { metadata as pageMetadata } from "@/lib/seo";
import { money } from "@/lib/salon";
export const metadata=pageMetadata("Shop haircare | Top Star","Shop haircare and styling essentials for collection or delivery.","/shop");
export default async function Shop({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const [all,query]=await Promise.all([products(),searchParams]);
 const q=typeof query.q==="string"?query.q.slice(0,100):"";
 const category=typeof query.category==="string"?query.category:"";
 const sort=typeof query.sort==="string"?query.sort:"";
 const stock=query.stock==="yes";
 const items=all.filter(item=>(!category||item.category===category)&&(!stock||item.variants.some(variant=>variant.available>0))&&(item.name+" "+item.description).toLowerCase().includes(q.toLowerCase()));
 if(sort==="low")items.sort((a,b)=>a.price-b.price);
 if(sort==="high")items.sort((a,b)=>b.price-a.price);
 return <div className="wrap py-14"><Breadcrumbs items={[{name:"Shop",path:"/shop"}]}/><PageIntro title="Salon care shop" description="Haircare and styling essentials to keep your routine going between appointments."/><form action="/shop" className="mb-8 flex flex-wrap items-end gap-4"><label>Search<input name="q" type="search" defaultValue={q} maxLength={100}/></label><label>Category<select name="category" defaultValue={category}><option value="">All categories</option>{[...new Set(all.map(item=>item.category))].map(item=><option key={item}>{item}</option>)}</select></label><label>Sort by<select name="sort" defaultValue={sort}><option value="">Featured</option><option value="low">Price low to high</option><option value="high">Price high to low</option></select></label><label className="flex items-center gap-2 pb-3"><input type="checkbox" name="stock" value="yes" defaultChecked={stock}/> In stock</label><Button>Apply filters</Button></form><div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{items.map(item=><article className="overflow-hidden rounded-card border border-black/10 bg-white" key={item.slug}><Link href={"/shop/"+item.slug} className="block"><div className="relative aspect-[4/3]"><EditorialImage src={item.image} alt="Illustrative haircare products"/></div><div className="p-5"><h2 className="text-3xl">{item.name}</h2><p className="mt-2">{money(item.price)}</p></div></Link></article>)}</div>{!items.length&&<p>No products match these filters.</p>}</div>;
}
