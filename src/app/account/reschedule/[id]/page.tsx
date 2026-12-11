import { DateTime } from "luxon";
import { notFound,redirect } from "next/navigation";
import { currentUser } from "@/auth";
import { BookingForm } from "@/components/booking-form";
import { PageIntro } from "@/components/structure";
import { money,salon } from "@/lib/salon";
import { metadata as pageMetadata } from "@/lib/seo";
import { stylists } from "@/server/catalogue";
import { db } from "@/server/db";
export const metadata=pageMetadata("Reschedule appointment | Top Star","Choose another time for your appointment.","/account/reschedule",true);
export default async function Reschedule({params}:{params:Promise<{id:string}>}){
 const user=await currentUser();if(!user)redirect("/sign-in");
 const {id}=await params;
 const item=user.customer?await db().appointment.findFirst({where:{id,customerId:user.customer.id,status:"CONFIRMED"},include:{services:{include:{service:true}}}}):null;
 if(!item)notFound();
 return <div className="wrap py-14"><PageIntro title="Reschedule appointment" description="Choose another time for the same services."/><BookingForm appointmentId={id} timezone={salon.timezone} today={DateTime.now().setZone(salon.timezone).toISODate()!} services={item.services.map(row=>({slug:row.service.slug,name:row.name,duration:row.duration,priceLabel:money(row.price)}))} staff={await stylists()}/></div>;
}
