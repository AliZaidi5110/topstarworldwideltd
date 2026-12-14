import { Resend } from "resend";
import { db } from "./db";
export async function deliverEmail(input:{key:string;recipient:string;subject:string;body:string}){
 if(!process.env.RESEND_API_KEY||!process.env.EMAIL_FROM)throw new Error("Email provider is unavailable");
 const client=new Resend(process.env.RESEND_API_KEY);
 const result=await client.emails.send({from:process.env.EMAIL_FROM,to:input.recipient,subject:input.subject,text:input.body},{idempotencyKey:input.key});
 if(result.error)throw new Error("Email provider rejected the message");
}
export async function deliverDueEmail(key?:string){
 if(!process.env.RESEND_API_KEY||!process.env.EMAIL_FROM)return 0;
 const now=new Date();
 const jobs=await db().emailJob.findMany({where:{key,sentAt:null,cancelledAt:null,sendAt:{lte:now},attempts:{lt:12},OR:[{lockedUntil:null},{lockedUntil:{lt:now}}]},orderBy:{sendAt:"asc"},take:40});
 let sent=0;
 for(const job of jobs){
  const lock=new Date(Date.now()+120000);
  const claimed=await db().emailJob.updateMany({where:{id:job.id,sentAt:null,cancelledAt:null,lockedUntil:job.lockedUntil},data:{lockedUntil:lock,attempts:{increment:1}}});
  if(!claimed.count)continue;
  try{
   const active=await db().emailJob.findUnique({where:{id:job.id},select:{cancelledAt:true}});
   if(!active||active.cancelledAt)continue;
   await deliverEmail(job);
   await db().emailJob.updateMany({where:{id:job.id,lockedUntil:lock},data:{sentAt:new Date(),lockedUntil:null}});
   sent++;
  }catch{
   const delay=Math.min(60,2**job.attempts)*60000;
   await db().emailJob.updateMany({where:{id:job.id,lockedUntil:lock},data:{lockedUntil:new Date(Date.now()+delay)}});
  }
 }
 return sent;
}
