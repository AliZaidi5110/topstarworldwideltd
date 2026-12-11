import { cache } from "react";
import { connection } from "next/server";
import { z } from "zod";
import { salon } from "@/lib/salon";
import { db,preview } from "./db";
const optionalText=z.string().trim().max(300).optional();
const link=z.url().max(600).refine(value=>{const url=new URL(value);return url.protocol==="https:"&&!url.username&&!url.password;}).optional();
export const businessSchema=z.object({
 address:optionalText,city:optionalText,phone:z.string().regex(/^\+?[0-9 ()-]{6,35}$/).optional(),whatsapp:z.string().regex(/^\+?[0-9 ()-]{6,35}$/).optional(),email:z.email().max(254).optional(),hours:optionalText,map:link,googleBusiness:link,
});
export const bookingPolicySchema=z.object({cancellationHours:z.number().int().min(0).max(168),deposit:z.number().int().min(0).max(100000)});
export const seoDefaultsSchema=z.object({title:z.string().trim().min(3).max(100),description:z.string().trim().min(10).max(180)});
export const emailTemplatesSchema=z.object({bookingConfirmation:z.string().min(5).max(2000).optional(),bookingReminder:z.string().min(5).max(2000).optional()});
export const storeSettings=cache(async()=>{
 const defaults={business:{address:salon.address,city:salon.city,phone:salon.phone,whatsapp:salon.whatsapp,email:salon.email,hours:salon.hours,map:salon.map,googleBusiness:process.env.SALON_GOOGLE_BUSINESS},policy:{cancellationHours:salon.cancellationHours,deposit:salon.deposit},seo:undefined as z.infer<typeof seoDefaultsSchema>|undefined,emails:undefined as z.infer<typeof emailTemplatesSchema>|undefined,banner:""};
 if(preview())return defaults;
 await connection();
 const rows=await db().setting.findMany({where:{key:{in:["business","bookingPolicy","seoDefaults","emailTemplates","banner"]}}});
 const settings=new Map(rows.map(row=>[row.key,row.value]));
 const business=businessSchema.safeParse(settings.get("business"));
 const policy=bookingPolicySchema.safeParse(settings.get("bookingPolicy"));
 const seo=seoDefaultsSchema.safeParse(settings.get("seoDefaults"));
 const emails=emailTemplatesSchema.safeParse(settings.get("emailTemplates"));
 const banner=settings.get("banner");
 return {business:{...defaults.business,...business.data},policy:policy.data??defaults.policy,seo:seo.data,emails:emails.data,banner:typeof banner==="string"?banner:""};
});
