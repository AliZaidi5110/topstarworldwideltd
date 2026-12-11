import Link from "next/link";
import { Button } from "@/components/ui/button";
import { DateTime } from "luxon";
import { redirect } from "next/navigation";
import { PageIntro } from "@/components/structure";
import { money,salon } from "@/lib/salon";
import { currentUser } from "@/auth";
import { db } from "@/server/db";
export default async function Dashboard(){
 const user=await currentUser();
 if(!user||user.role==="CUSTOMER")redirect("/account");
 const today=DateTime.now().setZone(salon.timezone).startOf("day");
 const range={gte:today.toJSDate(),lt:today.plus({days:1}).toJSDate()};
 const appointments=await db().appointment.findMany({where:{startsAt:range,staffId:user.role==="STAFF"?user.staff?.id:undefined,status:{in:["CONFIRMED","COMPLETED","BLOCKED"]}},include:{staff:true,services:true},orderBy:{startsAt:"asc"}});
 const full=user.role==="ADMIN";
 const [payment,orders,low,top]=full?await Promise.all([
  db().payment.aggregate({where:{createdAt:range,currency:salon.currency},_sum:{amount:true}}),
  db().order.count({where:{createdAt:range,status:{in:["PAID","PROCESSING"]}}}),
  db().$queryRaw<{sku:string;available:number}[]>`SELECT "sku","stock"-"reserved" AS available FROM "Variant" WHERE "active" AND "stock"-"reserved"<="lowStock" ORDER BY available LIMIT 30`,
  db().appointmentService.groupBy({by:["name"],where:{appointment:{status:{in:["CONFIRMED","COMPLETED"]}}},_count:{name:true},orderBy:{_count:{name:"desc"}},take:5}),
 ]):[null,null,[],[]] as const;
 return <><PageIntro title={full?"Admin overview":"Staff dashboard"} description={today.toFormat("cccc d LLLL yyyy")}/>{full&&<div className="mb-6 flex flex-wrap gap-3"><Button asChild><Link href="/admin/products">Manage products &amp; categories</Link></Button><Button asChild variant="outline"><Link href="/admin/orders">Manage orders</Link></Button></div>}<div className="mb-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[["Today’s appointments",appointments.filter(item=>item.status!=="BLOCKED").length],...(full?[["Payments today",money(payment?._sum.amount??0)],["New orders",orders],["Low-stock options",low.length]]:[])].map(([label,value])=><div key={label} className="rounded-card bg-white p-5"><p>{label}</p><p className="text-3xl font-semibold">{value}</p></div>)}</div><div className="grid gap-8 md:grid-cols-2"><section><h2 className="mb-5 text-3xl">Today’s calendar</h2><ul className="stack">{appointments.map(item=><li key={item.id} className="rounded-card bg-white p-4">{DateTime.fromJSDate(item.startsAt,{zone:salon.timezone}).toFormat("HH:mm")} · {item.staff.name} · {item.services.map(service=>service.name).join(", ")||"Blocked"}</li>)}</ul>{!appointments.length&&<p>No appointments today.</p>}</section>{full&&<section><h2 className="mb-4 text-3xl">Low stock</h2>{low.length?<ul>{low.map(item=><li key={item.sku}>{item.sku} · {item.available} available</li>)}</ul>:<p>No stock alerts.</p>}<h2 className="my-4 text-3xl">Top services</h2><ul>{top.map(item=><li key={item.name}>{item.name} · {item._count.name}</li>)}</ul></section>}</div></>;
}
