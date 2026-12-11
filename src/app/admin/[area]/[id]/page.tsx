import Link from "next/link";
import { notFound,redirect } from "next/navigation";
import { AdminEditor } from "@/components/admin-editor";
import { PageIntro } from "@/components/structure";
import { money,salon } from "@/lib/salon";
import { metadata as pageMetadata } from "@/lib/seo";
import { db } from "@/server/db";
import { requireAdmin } from "@/server/admin";
type Props={params:Promise<{area:string;id:string}>};
export async function generateMetadata({params}:Props){const {area,id}=await params;return pageMetadata("Record | Salon dashboard","Protected salon record.","/admin/"+area+"/"+id,true);}
export default async function Detail({params}:Props){
 const {area,id}=await params;if(area!=="orders"&&area!=="customers")return notFound();
 await requireAdmin(area).catch(()=>redirect("/admin"));
 const date=new Intl.DateTimeFormat("en-GB",{dateStyle:"medium",timeStyle:"short",timeZone:salon.timezone});
 if(area==="orders"){
  const order=await db().order.findUnique({where:{id},include:{customer:true,payments:true,items:true}});if(!order)notFound();
  return <><PageIntro title="Order details" description={id}/><div className="stack max-w-2xl"><p>{order.customer.email} · {order.status} · {order.fulfilment}</p><p>Payment: {order.payments.length?"Received":"Awaiting payment"} · {money(order.total)}</p>{order.shippingAddress&&<p>{Object.values(order.shippingAddress).filter(Boolean).join(", ")}</p>}{order.notes&&<p>Order notes: {order.notes}</p>}{order.refundNote&&<p>Refund record: {order.refundNote}</p>}<ul>{order.items.map(item=><li key={item.variantId}>{item.quantity} × {item.name}</li>)}</ul><AdminEditor area="orders" recordId={id} initial={{status:"PROCESSING",refundNote:""}} label="Update order status"/><Link className="under" href="/admin/orders">Back to orders</Link></div></>;
 }
 const customer=await db().customer.findUnique({where:{id},include:{tags:true,orders:{orderBy:{createdAt:"desc"},take:50},appointments:{orderBy:{startsAt:"desc"},include:{services:true},take:50},notes:{orderBy:{createdAt:"desc"},take:50},activities:{orderBy:{createdAt:"desc"},take:50},leads:{orderBy:{createdAt:"desc"},take:30}}});if(!customer)notFound();
 const spend=await db().order.aggregate({where:{customerId:id,status:{in:["PAID","PROCESSING","SHIPPED","READY","COMPLETED"]},currency:salon.currency},_sum:{total:true}});
 const visit=await db().appointment.findFirst({where:{customerId:id,status:"COMPLETED"},orderBy:{startsAt:"desc"}});
 return <><PageIntro title={customer.name??"Customer profile"} description={customer.email}/><div className="stack max-w-3xl"><p>{customer.phone} · {customer.source} · Shop spend {money(spend._sum.total??0)}</p><p>Last visit: {visit?date.format(visit.startsAt):"No completed appointments"} · Marketing: {customer.consentAt?"Consented":"No consent"}</p><p>Tags: {customer.tags.map(tag=>tag.name).join(", ")||"None"}</p><AdminEditor area="customers" recordId={id} action="note" initial={{body:""}} label="Add internal note"/><h2 className="text-3xl">Notes & enquiries</h2><ul>{customer.notes.map(note=><li key={note.id}>{date.format(note.createdAt)} · {note.body}</li>)}{customer.leads.map(lead=><li key={lead.id}>{date.format(lead.createdAt)} · {lead.kind} · {lead.message}</li>)}</ul><h2 className="text-3xl">Booking and order history</h2><ul>{customer.appointments.map(appointment=><li key={appointment.id}>{date.format(appointment.startsAt)} · {appointment.services.map(service=>service.name).join(", ")} · {appointment.status}</li>)}{customer.orders.map(order=><li key={order.id}><Link className="under" href={"/admin/orders/"+order.id}>{date.format(order.createdAt)} · {order.status} · {money(order.total)}</Link></li>)}</ul><h2 className="text-3xl">Activity timeline</h2><ul>{customer.activities.map(event=><li key={event.id}>{date.format(event.createdAt)} · {event.kind}</li>)}</ul><Link className="under" href="/admin/customers">Back to customers</Link></div></>;
}
