import { createHash,randomBytes } from "node:crypto";
import { z } from "zod";
import { absolute } from "@/lib/seo";
import { db } from "./db";
import { HttpError } from "./http";
import { deliverEmail } from "./notifications";
import { hashPassword } from "./password";
export const registerInput=z.object({email:z.email().max(254)});
export const activateInput=z.object({token:z.string().regex(/^[a-f0-9]{64}$/),name:z.string().trim().min(2).max(100),password:z.string().min(10).max(128)});
const digest=(value:string)=>createHash("sha256").update(value).digest("hex");
export async function requestRegistration(address:string){
 const email=address.toLowerCase();
 if(await db().user.findUnique({where:{email}}))return;
 const token=randomBytes(32).toString("hex");
 const id=digest(token);
 await db().setting.create({data:{key:"registration:"+id,value:{email,expires:Date.now()+30*60000}}});
 await deliverEmail({key:"register:"+id,recipient:email,subject:"Confirm your Top Star account",body:"Open this link within 30 minutes to create your account: "+absolute("/activate?token="+token)});
}
export async function activate(input:z.infer<typeof activateInput>){
 const key="registration:"+digest(input.token);
 const hash=hashPassword(input.password);
 await db().$transaction(async tx=>{
  const row=await tx.setting.findUnique({where:{key}});
  const value=z.object({email:z.email(),expires:z.number()}).safeParse(row?.value);
  if(!value.success||value.data.expires<Date.now())throw new HttpError(422,"This link expired. Request a new one.");
  await tx.setting.delete({where:{key}});
  const {email}=value.data;
  if(await tx.user.findUnique({where:{email}}))throw new HttpError(409,"An account already exists.");
  const user=await tx.user.create({data:{email,name:input.name,passwordHash:hash}});
  await tx.customer.upsert({where:{email},create:{email,name:input.name,userId:user.id},update:{userId:user.id,name:input.name}});
 });
}
