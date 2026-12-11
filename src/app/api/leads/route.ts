import { z } from "zod";
import { db } from "@/server/db";
import { storeSettings } from "@/server/settings";
import { customerFor } from "@/server/customer";
import { assertOrigin,failure,json,rateLimit } from "@/server/http";
const schema=z.object({kind:z.enum(["CONTACT","NEWSLETTER","BOOKING_DROPOFF"]),name:z.string().trim().min(2).max(100).optional(),email:z.email().max(254),message:z.string().trim().max(2000).optional(),consent:z.boolean().default(false)}).refine(input=>input.kind==="CONTACT"?Boolean(input.name&&input.message):input.consent);
export async function POST(request:Request){
 try{
  assertOrigin(request);await rateLimit(request,"lead",10);
  const input=schema.parse(await json(request));
  const {business}=await storeSettings();
  await db().$transaction(async tx=>{
   const customer=await customerFor(tx,{...input,consent:input.kind!=="BOOKING_DROPOFF"&&input.consent});
   await tx.lead.create({data:{customerId:customer.id,kind:input.kind,message:input.message}});
   await tx.activity.create({data:{customerId:customer.id,kind:input.kind}});
   if(input.kind==="CONTACT"&&business.email)await tx.emailJob.create({data:{key:"contact:"+crypto.randomUUID(),recipient:business.email,subject:"New Top Star website enquiry",body:`${input.name} (${input.email})\n\n${input.message}`}});
   if(input.kind==="BOOKING_DROPOFF"&&business.email)await tx.emailJob.create({data:{key:"booking-help:"+crypto.randomUUID(),recipient:business.email,subject:"Top Star booking follow-up request",body:`${input.email} asked to be contacted about completing a booking.`}});
  });
  return Response.json({ok:true});
 }catch(error){return failure(error);}
}
