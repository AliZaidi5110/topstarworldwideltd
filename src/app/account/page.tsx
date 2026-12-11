import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser,signOut } from "@/auth";
import { CancelBooking } from "@/components/account-forms";
import { PageIntro } from "@/components/structure";
import { Button } from "@/components/ui/button";
import { metadata as pageMetadata } from "@/lib/seo";
import { money,salon } from "@/lib/salon";
import { db } from "@/server/db";
import { storeSettings } from "@/server/settings";
export const metadata=pageMetadata("My account | Top Star","View and manage your salon appointments and orders.","/account",true);
export default async function Account(){
 const user=await currentUser();if(!user)redirect("/sign-in");
 const {policy}=await storeSettings();
 const profile=user.customer?await db().customer.findUnique({where:{id:user.customer.id},include:{appointments:{orderBy:{startsAt:"desc"},include:{staff:true,services:true}},orders:{orderBy:{createdAt:"desc"},include:{items:true}}}}):null;
 const format=new Intl.DateTimeFormat("en-GB",{dateStyle:"full",timeStyle:"short",timeZone:salon.timezone});
 return <div className="wrap py-14"><PageIntro title="My account" description={user.email}/><div className="mb-8 flex flex-wrap gap-3"><form action={async()=>{"use server";await signOut({redirectTo:"/"});}}><Button variant="outline">Sign out</Button></form>{user.role!=="CUSTOMER"&&<Button asChild><Link href="/admin">Staff dashboard</Link></Button>}{profile?.consentAt&&<form action={async()=>{"use server";const active=await currentUser();if(!active?.customer)redirect("/sign-in");await db().$transaction([db().customer.update({where:{id:active.customer.id},data:{consentAt:null}}),db().activity.create({data:{customerId:active.customer.id,kind:"MARKETING_OPT_OUT"}})]);redirect("/account");}}><Button variant="outline">Unsubscribe from marketing</Button></form>}</div><div className="grid gap-10 md:grid-cols-2"><section id="appointments"><h2 className="mb-5">Appointments</h2>{!profile?.appointments.length&&<p>No appointments yet. <Link className="under" href="/book">Book a visit</Link></p>}<div className="stack">{profile?.appointments.map(item=>{
 const manageable=item.status==="CONFIRMED"&&item.startsAt.getTime()-Date.now()>=policy.cancellationHours*3600000;
 return <article key={item.id} className="stack rounded-card bg-white p-5"><h3 className="text-2xl">{item.services.map(service=>service.name).join(", ")}</h3><p>{format.format(item.startsAt)} · {item.staff.name}</p><p className="capitalize">{item.status.toLowerCase()}</p>{manageable&&<><Link className="under" href={"/account/reschedule/"+item.id}>Reschedule</Link><CancelBooking id={item.id}/></>}</article>;
 })}</div></section><section id="orders"><h2 className="mb-5">Orders</h2>{!profile?.orders.length&&<p>No orders yet. <Link className="under" href="/shop">Browse the shop</Link></p>}<div className="stack">{profile?.orders.map(item=><article key={item.id} className="rounded-card bg-white p-5"><h3 className="text-2xl">{format.format(item.createdAt)}</h3><p className="capitalize">{item.status.toLowerCase()} · {money(item.total)}</p><ul>{item.items.map(product=><li key={product.variantId}>{product.quantity} × {product.name}</li>)}</ul></article>)}</div></section></div></div>;
}
