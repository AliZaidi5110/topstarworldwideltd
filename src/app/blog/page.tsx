import Link from "next/link";
import { Breadcrumbs, PageIntro } from "@/components/structure";
import { metadata as pageMetadata } from "@/lib/seo";
import { posts } from "@/server/catalogue";
export const metadata=pageMetadata("Salon journal","Haircare advice, appointment preparation and news from Top Star.","/blog");
export default async function Journal(){
 const items=await posts();
 return <div className="wrap py-14"><Breadcrumbs items={[{name:"Journal",path:"/blog"}]}/><PageIntro title="The salon journal" description="Useful advice for your next appointment and the days in between."/><div className="grid gap-6 md:grid-cols-2">{items.map(item=><article className="rounded-card bg-white p-6" key={item.slug}><h2 className="text-3xl"><Link className="under" href={"/blog/"+item.slug}>{item.title}</Link></h2><p className="mt-4">{item.body.split(". ")[0]}.</p></article>)}</div>{items.length===0&&<p>New articles will appear here.</p>}</div>;
}
