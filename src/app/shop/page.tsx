import Link from "next/link";
import { Breadcrumbs,EditorialImage,PageIntro } from "@/components/structure";
import { Button } from "@/components/ui/button";
import { products } from "@/server/catalogue";
import { metadata as pageMetadata } from "@/lib/seo";
import { money } from "@/lib/salon";
export const metadata=pageMetadata("Shop haircare | Top Star","Shop haircare and styling essentials for collection or delivery.","/shop");
export default async function Shop({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const [all,query]=await Promise.all([products(),searchParams]);
 const categories=[...new Set(all.map(item=>item.category))].sort((a,b)=>a.localeCompare(b));
 const q=typeof query.q==="string"?query.q.slice(0,100):"";
 const category=typeof query.category==="string"?query.category:"";
 const sort=typeof query.sort==="string"?query.sort:"";
 const stock=query.stock==="yes";
 const items=all.filter(item=>(!category||item.category===category)&&(!stock||item.variants.some(variant=>variant.available>0))&&(item.name+" "+item.description).toLowerCase().includes(q.toLowerCase()));
 if(sort==="low")items.sort((a,b)=>a.price-b.price);
 if(sort==="high")items.sort((a,b)=>b.price-a.price);
 const filtersActive=Boolean(q||category||stock||sort);
 function categoryLink(value:string){const params=new URLSearchParams();if(value)params.set("category",value);if(q)params.set("q",q);if(sort)params.set("sort",sort);if(stock)params.set("stock","yes");return params.size?"/shop?"+params:"/shop";}
 return <div className="wrap py-10 sm:py-14"><Breadcrumbs items={[{name:"Shop",path:"/shop"}]}/><PageIntro title="Salon care shop" description="Haircare and styling essentials to keep your routine going between appointments."/>{categories.length>0&&<nav aria-label="Shop categories" className="mb-6 flex flex-wrap gap-2">{["",...categories].map(value=><Link key={value} href={categoryLink(value)} aria-current={category===value?"page":undefined} className={"inline-flex min-h-11 items-center rounded-full border px-4 text-sm "+(category===value?"border-ink bg-ink text-paper":"border-black/20 bg-white hover:bg-rosewater")}>{value||"All products"}</Link>)}</nav>}<form action="/shop" className="mb-6 grid items-end gap-3 rounded-card border border-black/10 bg-white p-4 sm:grid-cols-2 xl:grid-cols-[2fr_1fr_1fr_auto_auto]"><label>Search<input name="q" type="search" placeholder="Search products" defaultValue={q} maxLength={100}/></label><label>Category<select name="category" defaultValue={category}><option value="">All categories</option>{categories.map(item=><option key={item}>{item}</option>)}</select></label><label>Sort by<select name="sort" defaultValue={sort}><option value="">Featured</option><option value="low">Price low to high</option><option value="high">Price high to low</option></select></label><label className="flex items-center gap-2 pb-3"><input type="checkbox" name="stock" value="yes" defaultChecked={stock}/> In stock</label><Button>Apply filters</Button></form><div className="mb-4 flex items-center justify-between gap-3"><p>{items.length} {items.length===1?"product":"products"}</p>{filtersActive&&<Link href="/shop" className="under">Clear filters</Link>}</div><div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{items.map(item=><article className="overflow-hidden rounded-card border border-black/10 bg-white" key={item.slug}><Link href={"/shop/"+item.slug} className="block"><div className="relative aspect-[4/3]"><EditorialImage src={item.image} alt={item.name}/></div><div className="p-5"><h2 className="text-3xl">{item.name}</h2><p className="mt-2">{item.variants.length>1?"From ":""}{money(item.price)}</p>{item.variants.length>0&&<p className="mt-2 text-sm">{item.variants.some(variant=>variant.available>0)?"In stock":"Sold out"}</p>}</div></Link></article>)}</div>{!items.length&&<p className="rounded-card border border-black/10 bg-white p-5">{all.length?"No products match these filters. Try another category or clear your filters.":"No products have been listed yet."}</p>}</div>;
}
