import { after } from "next/server";
import { deliverDueEmail } from "./notifications";
import { DateTime } from "luxon";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { salon } from "@/lib/salon";
import { db } from "./db";
import { HttpError } from "./http";
import { availableSlots } from "./slots-core";
import { customerFor } from "./customer";
import { storeSettings } from "./settings";
export const dateInput=z.iso.date();
const servicesInput=z.array(z.string().min(1).max(100)).min(1).max(4).refine(items=>new Set(items).size===items.length);
export const slotInput=z.object({date:dateInput,services:servicesInput,staffId:z.string().max(100).optional()});
export const bookingInput=slotInput.extend({start:z.iso.datetime(),name:z.string().trim().min(2).max(100),email:z.email().max(254),phone:z.string().trim().min(6).max(36),notes:z.string().trim().max(500).optional(),consent:z.boolean().optional()});
type SlotInput=z.infer<typeof slotInput>;
type Tx=Prisma.TransactionClient;
const minute=60_000;
export async function availability(tx:Tx,input:SlotInput,ignoreId?:string,manual=false) {
 const today=DateTime.now().setZone(salon.timezone).startOf("day");
 const day=DateTime.fromISO(input.date,{zone:salon.timezone}).startOf("day");
 if(!day.isValid||(!manual&&day<today)||day>today.plus({days:90})) throw new HttpError(422,"Choose a date within the next 90 days.");
 const next=day.plus({days:1});
 const items=await tx.service.findMany({where:{slug:{in:input.services},active:true}});
 if(items.length!==input.services.length) throw new HttpError(422,"A selected service is unavailable.");
 const now=new Date();
 const hoursRange={startsAt:{lt:next.toJSDate()},endsAt:{gt:day.toJSDate()}};
 const staff=await tx.staff.findMany({
   where:{id:input.staffId,active:true,AND:items.map(item=>({services:{some:{serviceId:item.id}}}))},
   include:{hours:{where:{weekday:day.weekday}},exceptions:{where:hoursRange},appointments:{where:{...hoursRange,id:ignoreId?{not:ignoreId}:undefined,status:{in:["HELD","CONFIRMED","COMPLETED","BLOCKED"]}}}},orderBy:{id:"asc"},
 });
 const duration=items.reduce((sum,item)=>sum+item.duration,0);
 const wallTime=(m:number)=>day.plus({days:Math.floor(m/1440)}).set({hour:Math.floor((m%1440)/60),minute:m%60}).toMillis();
 const slots=staff.flatMap(member=>{
   const windows=member.hours.map(row=>({start:wallTime(row.startMinute),end:wallTime(row.endMinute)}));
   const busy=[...member.exceptions,...member.appointments].map(row=>({start:row.startsAt.getTime(),end:row.endsAt.getTime()}));
   return availableSlots(windows,busy,duration*minute,15*minute,manual?0:now.getTime()+30*minute).map(start=>({start:new Date(start).toISOString(),staffId:member.id,staffName:member.name}));
 });
 slots.sort((a,b)=>a.start.localeCompare(b.start));
 return {slots,items,duration};
}
export async function lockStaff(tx:Tx,staffId:string) {
 await tx.$queryRaw`SELECT "id" FROM "Staff" WHERE "id"=${staffId} FOR UPDATE`;
}
export async function queueConfirmation(tx:Tx,appointment:{id:string;startsAt:Date;customer:{email:string}|null},key="confirmed") {
 if(!appointment.customer) return;
 const when=DateTime.fromJSDate(appointment.startsAt,{zone:salon.timezone}).toFormat("cccc d LLLL, HH:mm ZZZZ");
 const preferences=await tx.setting.findUnique({where:{key:"emailTemplates"}});
 const templates=z.object({bookingConfirmation:z.string().optional(),bookingReminder:z.string().optional()}).safeParse(preferences?.value).data;
 const render=(template:string|undefined,fallback:string)=>(template||fallback).replaceAll("{when}",when).replaceAll("{reference}",appointment.id);
 const messages=[
   {key:`booking:${appointment.id}:${key}`,subject:key==="confirmed"?"Your Top Star appointment":"Your Top Star appointment has changed",body:render(templates?.bookingConfirmation,"Your appointment at Top Star is scheduled for {when}. Reference {reference}."),sendAt:new Date()},
   {key:`booking:${appointment.id}:reminder:${appointment.startsAt.toISOString()}`,subject:"Top Star appointment reminder",body:render(templates?.bookingReminder,"We look forward to seeing you on {when}. Reference {reference}."),sendAt:new Date(appointment.startsAt.getTime()-24*60*minute)},
 ];
 for(const message of messages) {
   if(message.key.includes(":reminder:")&&message.sendAt<=new Date()) continue;
   await tx.emailJob.upsert({where:{key:message.key},create:{recipient:appointment.customer.email,...message},update:{cancelledAt:null}});
 }
}
export async function createBooking(input:z.infer<typeof bookingInput>,options:{manual?:boolean}={}) {
 if(!input.staffId) throw new HttpError(422,"Choose an appointment slot.");
 const deposit=options.manual?0:(await storeSettings()).policy.deposit;
 if(deposit>0&&!process.env.STRIPE_SECRET_KEY)throw new HttpError(503,"Online deposits are currently unavailable.");
 const appointment=await db().$transaction(async tx=>{
   await lockStaff(tx,input.staffId!);
   const {items,duration,slots}=await availability(tx,input,undefined,options.manual);
   if(!slots.some(slot=>slot.start===input.start&&slot.staffId===input.staffId)) throw new HttpError(409,"That slot is no longer available.");
   const startsAt=new Date(input.start);
   const endsAt=new Date(startsAt.getTime()+duration*minute);
   const total=items.reduce((sum,item)=>sum+item.price,0);
   const amount=Math.min(total,deposit);
   const customer=await customerFor(tx,input);
   const appointment=await tx.appointment.create({data:{customerId:customer.id,staffId:input.staffId!,startsAt,endsAt,total,currency:salon.currency,notes:input.notes,deposit:amount,status:amount?"HELD":"CONFIRMED",holdUntil:amount?new Date(Date.now()+45*minute):null,services:{create:items.map(item=>({serviceId:item.id,name:item.name,duration:item.duration,price:item.price}))}},include:{customer:true}});
   await tx.activity.create({data:{customerId:customer.id,kind:amount?"BOOKING_HELD":"BOOKING_CONFIRMED",detail:appointment.id}});
   if(!amount) await queueConfirmation(tx,appointment);
   const when=DateTime.fromJSDate(startsAt,{zone:salon.timezone}).toFormat("cccc d LLLL yyyy, HH:mm ZZZZ");
   await tx.emailJob.create({data:{
     key:`booking:${appointment.id}:studio`,
     recipient:"topstarworldwide01@gmail.com",
     subject:amount?"New Top Star booking request":"New Top Star booking",
     body:[
       `Reference: ${appointment.id}`,
       `Status: ${amount?"Awaiting deposit":"Confirmed"}`,
       `Appointment: ${when}`,
       `Services: ${items.map(item=>item.name).join(", ")}`,
       `Customer: ${input.name}`,
       `Email: ${input.email}`,
       `Phone: ${input.phone}`,
     ].join("\n"),
   }});
   return appointment;
 });
 after(async()=>{
   try{
     await deliverDueEmail(`booking:${appointment.id}:studio`);
   }catch{
     console.error("Unable to process the queued studio booking email");
   }
 });
 return appointment;
}
export async function changeBooking(id:string,actor:{role:string;customer?:{id:string}|null;staff?:{id:string}|null},change:{action:"cancel"|"reschedule";date?:string;start?:string;staffId?:string}) {
 const {policy}=await storeSettings();
 return db().$transaction(async tx=>{
   const appointment=await tx.appointment.findUnique({where:{id},include:{services:{include:{service:true}},customer:true}});
   const allowed=actor.role==="ADMIN"||(actor.role==="STAFF"&&actor.staff?.id===appointment?.staffId)||Boolean(actor.customer&&actor.customer.id===appointment?.customerId);
   if(!appointment||!allowed) throw new HttpError(404,"Appointment not found.");
   if(actor.role==="CUSTOMER"&&appointment.startsAt.getTime()-Date.now()<policy.cancellationHours*60*minute) throw new HttpError(422,"Contact the salon to change this appointment.");
   if(appointment.status!=="CONFIRMED"&&!(appointment.status==="BLOCKED"&&actor.role!=="CUSTOMER"&&change.action==="cancel")) throw new HttpError(422,"This appointment cannot be changed online.");
   await tx.$queryRaw`SELECT "id" FROM "Appointment" WHERE "id"=${id} FOR UPDATE`;
   const current=await tx.appointment.findUniqueOrThrow({where:{id}});
   if(current.status!==appointment.status||current.startsAt.getTime()!==appointment.startsAt.getTime()||current.staffId!==appointment.staffId) throw new HttpError(409,"This appointment changed. Refresh and try again.");
   await tx.emailJob.updateMany({where:{key:{startsWith:`booking:${id}:reminder:`},sentAt:null},data:{cancelledAt:new Date()}});
   if(change.action==="cancel") {
     await tx.appointment.update({where:{id},data:{status:"CANCELLED"}});
     if(appointment.customer) await tx.emailJob.create({data:{key:`booking:${id}:cancelled`,recipient:appointment.customer.email,subject:"Top Star appointment cancelled",body:`Your appointment ${id} has been cancelled. Contact the salon about any deposit refund.`}});
   } else {
     if(!change.date||!change.start||!change.staffId) throw new HttpError(422,"Choose a new slot.");
     if(actor.role==="STAFF"&&actor.staff?.id!==change.staffId) throw new HttpError(403,"Choose a slot on your own calendar.");
     await lockStaff(tx,change.staffId);
     const {slots,duration}=await availability(tx,{date:change.date,staffId:change.staffId,services:appointment.services.map(item=>item.service.slug)},id,actor.role!=="CUSTOMER");
     if(duration*minute!==appointment.endsAt.getTime()-appointment.startsAt.getTime()) throw new HttpError(422,"Contact the salon to move this appointment because the service duration changed.");
     if(!slots.some(slot=>slot.start===change.start)) throw new HttpError(409,"That time is unavailable.");
     const startsAt=new Date(change.start);
     const moved=await tx.appointment.update({where:{id},data:{startsAt,endsAt:new Date(startsAt.getTime()+duration*minute),staffId:change.staffId},include:{customer:true}});
     await queueConfirmation(tx,moved,"moved:"+startsAt.toISOString());
   }
   if(appointment.customerId) await tx.activity.create({data:{customerId:appointment.customerId,kind:change.action==="cancel"?"BOOKING_CANCELLED":"BOOKING_RESCHEDULED",detail:id}});
 });
}
