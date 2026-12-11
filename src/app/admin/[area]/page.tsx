import Link from "next/link";
import { notFound,redirect } from "next/navigation";
import { DateTime } from "luxon";
import { ProductCategories, ProductEditor } from "@/components/product-editor";
import { db } from "@/server/db";
import { AdminEditor } from "@/components/admin-editor";
import { Button } from "@/components/ui/button";
import { PageIntro } from "@/components/structure";
import { photos,salon } from "@/lib/salon";
import { metadata as pageMetadata } from "@/lib/seo";
import { adminQuery,adminRows,areas,requireAdmin,type Area,type Row } from "@/server/admin";
import { HttpError } from "@/server/http";
const templates:Partial<Record<Area,Record<string,unknown>>>={
 services:{slug:"",name:"",description:"",image:photos.hair,category:"Hair",duration:60,price:4500,active:true,staffIds:[]},
 staff:{slug:"",name:"",bio:"",active:true,hours:[{weekday:1,startMinute:540,endMinute:1020}],exceptions:[]},
 settings:{key:"headline",value:"Great hair. Good company."},
};
const filters:Record<Area,string[]>={appointments:["CONFIRMED","HELD","BLOCKED","COMPLETED","CANCELLED"],orders:["PENDING","PAID","PROCESSING","SHIPPED","READY","COMPLETED","CANCELLED","REFUNDED"],products:["active","archived"],services:["active","archived"],staff:["active","archived"],customers:["consented"],content:["post","testimonial","gallery"],settings:[]};
type Props={params:Promise<{area:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>};
export async function generateMetadata({params}:Props){const {area}=await params;return pageMetadata(area.replace(/^./,c=>c.toUpperCase())+" | Salon dashboard","Salon dashboard records.","/admin/"+area,true);}
export default async function AdminArea({params,searchParams}:Props){
 const [{area:raw},values]=await Promise.all([params,searchParams]);
 if(!areas.includes(raw as Area))notFound();
 const area=raw as Area;
 const user=await requireAdmin(area).catch(error=>{if(error instanceof HttpError)redirect("/admin");throw error;});
 const query=new URLSearchParams(Object.entries(values).flatMap(([key,value])=>typeof value==="string"?[[key,value]]:[]));
 const input=adminQuery(query);
 if(area==="appointments"&&input.view&&input.view!=="list"&&!input.date)input.date=DateTime.now().setZone(salon.timezone).toISODate()!;
 const rows:Row[]=await adminRows(area,user,input);
 const categories=area==="products"
  ? (await db().productCategory.findMany({orderBy:{name:"asc"},include:{_count:{select:{products:true}}}})).map(({id,name,_count})=>({id,name,count:_count.products}))
  : [];
 const path="/admin/"+area;
 function link(page:number){const copy=new URLSearchParams(query);copy.set("page",String(page));return path+"?"+copy;}
 const title=area[0].toUpperCase()+area.slice(1);
 const calendar=area==="appointments"&&(input.view==="day"||input.view==="week");
 const grouped=Object.entries(rows.slice(0,20).reduce<Record<string,Row[]>>((acc,row)=>{const date=String(row.record?.date??"");(acc[date]??=[]).push(row);return acc;},{}));
 return <><PageIntro title={title} description="Search records, apply filters and make authorised updates."/><form action={path} className="mb-6 flex flex-wrap items-end gap-3"><label>Search<input name="q" type="search" maxLength={100} defaultValue={input.q}/></label>{filters[area].length>0&&<label>Filter<select name="status" defaultValue={input.status}><option value="">All</option>{filters[area].map(value=><option key={value}>{value}</option>)}</select></label>}{area==="appointments"&&<><label>View<select name="view" defaultValue={input.view??"list"}><option value="list">List</option><option value="day">Day</option><option value="week">Week</option></select></label><label>Date<input name="date" type="date" defaultValue={input.date}/></label></>}{area==="customers"&&<label>Segment<select name="segment" defaultValue={input.segment}><option value="">All customers</option><option value="inactive">No visit in 60 days</option><option value="top">Top shop spenders</option></select></label>}<Button>Apply</Button><Link className="under py-2" href={"/api/admin/"+area+"?"+query}>Export CSV</Link></form>
 <div className="mb-6 stack">{area==="products"&&<><ProductCategories categories={categories}/><ProductEditor categories={categories}/></>}{templates[area]&&<AdminEditor area={area} label={area==="settings"?"Set value":"Add "+title.toLowerCase().replace(/s$/,"")} initial={templates[area]}/>}
 {area==="content"&&<><AdminEditor area={area} label="Add journal post" initial={{kind:"post",slug:"",title:"",body:"",published:false}}/><AdminEditor area={area} label="Add testimonial" initial={{kind:"testimonial",name:"",quote:"",published:false}}/><AdminEditor area={area} label="Add gallery image" initial={{kind:"gallery",image:photos.hair,alt:"",published:false}}/></>}
 {area==="appointments"&&<><AdminEditor area={area} action="manual" label="Create manual booking" initial={{staffId:user.staff?.id??"",date:"",start:"",services:[],name:"",email:"",phone:""}}/><AdminEditor area={area} action="block" label="Block time" initial={{staffId:user.staff?.id??"",startsAt:"",endsAt:"",reason:""}}/></>}</div>
 {calendar&&<section className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="Appointment calendar">{grouped.map(([date,entries])=><article key={date} className="rounded-card bg-white p-4"><h2 className="mb-3 text-2xl">{date}</h2><ul className="stack">{entries?.map(row=><li key={row.id}>{DateTime.fromISO(String(row.record?.start),{zone:salon.timezone}).toFormat("HH:mm")} · {row.title} · {row.status}</li>)}</ul></article>)}</section>}
 <div className="overflow-x-auto rounded-card border border-black/15 bg-white"><table className="w-full text-left text-sm"><caption className="sr-only">{title} records</caption><thead><tr className="bg-rosewater"><th scope="col" className="p-3">Name</th><th scope="col" className="p-3">Details</th><th scope="col" className="p-3">Status</th><th scope="col" className="p-3">Actions</th></tr></thead><tbody>{rows.slice(0,20).map(row=><tr key={row.id} className="border-t border-black/10 align-top"><th scope="row" className="p-3">{row.link?<Link className="under" href={row.link}>{row.title}</Link>:row.title}<span className="block break-all text-xs font-normal">{row.id}</span></th><td className="p-3">{row.detail}</td><td className="p-3">{row.status}</td><td className="min-w-40 p-3"><div className="stack">{row.record&&area==="products"&&<ProductEditor categories={categories} recordId={row.id} initial={row.record}/>} {row.record&&area!=="appointments"&&area!=="products"&&<AdminEditor area={area} compact recordId={row.id} initial={row.record} label="Edit"/>}{["services","staff","products","content"].includes(area)&&<AdminEditor area={area} compact recordId={row.id} action="archive" initial={row.record} label="Archive"/>}{area==="appointments"&&row.status==="CONFIRMED"&&<><AdminEditor area={area} compact recordId={row.id} action="reschedule" initial={row.record} label="Reschedule"/><AdminEditor area={area} compact recordId={row.id} action="complete" label="Complete"/></>}{area==="appointments"&&["CONFIRMED","BLOCKED"].includes(row.status)&&<AdminEditor area={area} compact recordId={row.id} action="cancel" label="Cancel"/>}</div></td></tr>)}</tbody></table>{!rows.length&&<p className="p-4">No matching records.</p>}</div><nav className="mt-5 flex gap-5" aria-label="Record pages">{input.page>1&&<Link className="under" href={link(input.page-1)}>Previous page</Link>}{rows.length>20&&<Link className="under" href={link(input.page+1)}>Next page</Link>}</nav></>;
}
