import { z } from "zod";
import { DateTime } from "luxon";
import { Prisma } from "@prisma/client";
import { currentUser } from "@/auth";
import { salon } from "@/lib/salon";
import { db } from "./db";
import { HttpError } from "./http";
import { bookingInput,changeBooking,createBooking,lockStaff } from "./booking";
import { hashPassword } from "./password";
import { bookingPolicySchema,businessSchema,emailTemplatesSchema,seoDefaultsSchema } from "./settings";
export const areas=["appointments","orders","products","services","staff","customers","content","settings"] as const;
export type Area=(typeof areas)[number];
export async function requireAdmin(area:Area|"overview"){
 const user=await currentUser();
 if(!user)throw new HttpError(401,"Sign in first.");
 if(user.role!=="ADMIN"&&!(user.role==="STAFF"&&(area==="appointments"||area==="overview")&&user.staff))throw new HttpError(403,"Access denied.");
 return user;
}
type Admin=Awaited<ReturnType<typeof requireAdmin>>;
export type Row={id:string;title:string;detail:string;status:string;record?:Record<string,unknown>;link?:string};
const text=z.string().trim().min(1).max(200);
const id=z.string().min(1).max(100);
const slug=z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(100);
const image=z.string().max(600).refine(value=>{
 if(/^\/salon-images\/[a-z0-9][a-z0-9._/-]*\.(?:webp|avif|jpg|jpeg|png)$/i.test(value)&&!value.includes(".."))return true;
 try{
  const url=new URL(value);
  return url.protocol==="https:"&&!url.port&&!url.username&&!url.password&&((url.hostname==="images.unsplash.com"&&url.pathname.startsWith("/photo-"))||url.hostname===process.env.SALON_IMAGE_HOST);
 }catch{return false;}
});
const productImage=z.string().max(600).refine(value=>image.safeParse(value).success || /^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\/product-images\/picture-[a-zA-Z0-9]+\.(?:jpg|png|webp)$/.test(value));
const cents=z.number().int().min(0).max(1_000_000);
const span=z.object({startsAt:z.iso.datetime(),endsAt:z.iso.datetime()}).refine(value=>Date.parse(value.startsAt)<Date.parse(value.endsAt));
const service=z.object({slug,name:text,description:z.string().trim().min(8).max(2500),image,category:text,duration:z.number().int().min(15).max(480),price:cents,active:z.boolean(),staffIds:z.array(id).max(50)});
const variant=z.object({sku:text,name:text,price:cents.min(1),stock:z.number().int().min(0).max(100000),lowStock:z.number().int().min(0).max(100000),active:z.boolean().default(true)});
const product=z.object({slug,name:text,description:z.string().trim().min(8).max(2500),images:z.array(productImage).min(1).max(8),category:text,categoryId:id.optional(),active:z.boolean(),variants:z.array(variant).min(1).max(20).refine(items=>new Set(items.map(item=>item.sku)).size===items.length)});
const staff=z.object({slug,name:text,bio:z.string().trim().max(2000),image:image.nullish(),active:z.boolean(),loginEmail:z.email().optional(),loginPassword:z.string().min(12).max(128).optional(),hours:z.array(z.object({weekday:z.number().int().min(1).max(7),startMinute:z.number().int().min(0).max(1439),endMinute:z.number().int().min(1).max(1440)}).refine(row=>row.startMinute<row.endMinute)).max(35),exceptions:z.array(span.safeExtend({reason:z.string().max(200).optional()})).max(100)});
const content=z.discriminatedUnion("kind",[
 z.object({kind:z.literal("post"),slug,title:text,body:z.string().min(10).max(12000),published:z.boolean()}),
 z.object({kind:z.literal("testimonial"),name:text,quote:z.string().min(10).max(1000),published:z.boolean()}),
 z.object({kind:z.literal("gallery"),image,beforeImage:image.nullish(),alt:text,published:z.boolean()}),
]);
export async function adminMutation(area:Area,actor:Admin,input:unknown){
 const {action,recordId,data}=z.object({action:z.enum(["save","archive","manual","block","complete","cancel","reschedule","note","category"]),recordId:id.optional(),data:z.unknown()}).parse(input);
 const client=db();
 if(area==="appointments"){
  if(action==="manual"){
   const values=bookingInput.parse(data);
   if(actor.role==="STAFF"&&actor.staff?.id!==values.staffId)throw new HttpError(403,"Use your own calendar.");
   await createBooking(values,{manual:true});return;
  }
  if(action==="block"){
   const values=span.safeExtend({staffId:id,reason:z.string().max(500).optional()}).parse(data);
   if(actor.role==="STAFF"&&actor.staff?.id!==values.staffId)throw new HttpError(403,"Use your own calendar.");
   await client.$transaction(async tx=>{
    await lockStaff(tx,values.staffId);
    await tx.appointment.create({data:{staffId:values.staffId,startsAt:new Date(values.startsAt),endsAt:new Date(values.endsAt),status:"BLOCKED",currency:salon.currency,notes:values.reason}});
   });return;
  }
  if(!recordId)throw new HttpError(400,"Select an appointment.");
  if(action==="cancel"){await changeBooking(recordId,actor,{action});return;}
  if(action==="reschedule"){
   const values=z.object({date:z.iso.date(),start:z.iso.datetime(),staffId:id}).parse(data);
   await changeBooking(recordId,actor,{action,...values});return;
  }
  if(action==="complete"){
   const result=await client.appointment.updateMany({where:{id:recordId,status:"CONFIRMED",startsAt:{lte:new Date()},staffId:actor.role==="STAFF"?actor.staff?.id:undefined},data:{status:"COMPLETED"}});
   if(!result.count)throw new HttpError(409,"Appointment cannot be completed.");
   return;
  }
 }
 if(area==="services"){
  if(action==="archive"&&recordId){await client.service.update({where:{id:recordId},data:{active:false}});return;}
  if(action==="save"){
   const {category,staffIds,...fields}=service.parse(data);
   await client.$transaction(async tx=>{
    const categoryRow=await tx.serviceCategory.upsert({where:{name:category},create:{name:category},update:{}});
    const values={...fields,categoryId:categoryRow.id};
    const item=recordId?await tx.service.update({where:{id:recordId},data:values}):await tx.service.create({data:values});
    await tx.staffService.deleteMany({where:{serviceId:item.id}});
    await tx.staffService.createMany({data:staffIds.map(staffId=>({staffId,serviceId:item.id})),skipDuplicates:true});
   });return;
  }
 }
 if(area==="products"){
  if(action==="category"){
   const {name}=z.object({name:text}).parse(data);
   const existing=await client.productCategory.findFirst({where:{name:{equals:name,mode:"insensitive"}}});
   if(existing&&existing.id!==recordId)throw new HttpError(409,"A category with this name already exists.");
   if(recordId)await client.productCategory.update({where:{id:recordId},data:{name}});
   else await client.productCategory.create({data:{name}});
   return;
  }
  if(action==="archive"&&recordId){await client.product.update({where:{id:recordId},data:{active:false}});return;}
  if(action==="save"){
   const {category,categoryId,variants,...fields}=product.parse(data);
   await client.$transaction(async tx=>{
    const group=categoryId ? await tx.productCategory.findUnique({where:{id:categoryId}}) : await tx.productCategory.upsert({where:{name:category},create:{name:category},update:{}});
    if(!group)throw new HttpError(409,"This category is no longer available. Refresh the page and select a category.");
    const values={...fields,categoryId:group.id};
    const item=recordId?await tx.product.update({where:{id:recordId},data:values}):await tx.product.create({data:values});
    for(const entry of variants.sort((a,b)=>a.sku.localeCompare(b.sku))){
     const existing=await tx.variant.findUnique({where:{sku:entry.sku}});
     if(!existing){await tx.variant.create({data:{...entry,productId:item.id}});continue;}
     if(existing.productId!==item.id)throw new HttpError(409,"This SKU belongs to another product.");
     const changed=await tx.variant.updateMany({where:{id:existing.id,reserved:{lte:entry.stock}},data:entry});
     if(!changed.count)throw new HttpError(409,"The new stock count is below the amount reserved.");
    }
    await tx.variant.updateMany({where:{productId:item.id,sku:{notIn:variants.map(entry=>entry.sku)}},data:{active:false}});
   });return;
  }
 }
 if(area==="staff"){
  if(action==="archive"&&recordId){await client.staff.update({where:{id:recordId},data:{active:false}});return;}
  if(action==="save"){
   const {hours,exceptions,loginEmail,loginPassword,...fields}=staff.parse(data);
   if(Boolean(loginEmail)!==Boolean(loginPassword))throw new HttpError(422,"Enter both a login email and a temporary password.");
   await client.$transaction(async tx=>{
    if(recordId)await lockStaff(tx,recordId);
    const user=loginEmail&&loginPassword?await tx.user.create({data:{email:loginEmail.toLowerCase(),name:fields.name,passwordHash:hashPassword(loginPassword),role:"STAFF"}}):null;
    const item=recordId?await tx.staff.update({where:{id:recordId},data:{...fields,userId:user?.id}}):await tx.staff.create({data:{...fields,userId:user?.id}});
    await tx.workingHours.deleteMany({where:{staffId:item.id}});
    await tx.workingHours.createMany({data:hours.map(row=>({...row,staffId:item.id}))});
    await tx.staffException.deleteMany({where:{staffId:item.id}});
    await tx.staffException.createMany({data:exceptions.map(row=>({...row,staffId:item.id,startsAt:new Date(row.startsAt),endsAt:new Date(row.endsAt)}))});
   });return;
  }
 }
 if(area==="orders"&&action==="save"&&recordId){
  const values=z.object({status:z.enum(["PROCESSING","SHIPPED","READY","COMPLETED","REFUNDED"]),refundNote:z.string().trim().max(1000).optional()}).refine(value=>value.status!=="REFUNDED"||Boolean(value.refundNote)).parse(data);
  const transitions={PROCESSING:["PAID"],SHIPPED:["PAID","PROCESSING"],READY:["PAID","PROCESSING"],COMPLETED:["SHIPPED","READY"],REFUNDED:["PAID","PROCESSING","SHIPPED","READY","COMPLETED"]} as const;
  const permitted=[...transitions[values.status]];
  const result=await client.order.updateMany({where:{id:recordId,status:{in:permitted},fulfilment:values.status==="READY"?"PICKUP":values.status==="SHIPPED"?"SHIPPING":undefined},data:values});
  if(!result.count)throw new HttpError(409,"Invalid order status transition.");
  return;
 }
 if(area==="customers"&&recordId){
  if(action==="note"){
   const {body}=z.object({body:z.string().trim().min(2).max(2000)}).parse(data);
   await client.$transaction([client.customerNote.create({data:{customerId:recordId,authorId:actor.id,body}}),client.activity.create({data:{customerId:recordId,kind:"STAFF_NOTE"}})]);return;
  }
  if(action==="save"){
   const values=z.object({name:text,phone:z.string().trim().max(36).optional(),source:z.enum(["website","social","walk-in","referral"]),tags:z.array(text).max(30)}).parse(data);
   await client.customer.update({where:{id:recordId},data:{name:values.name,phone:values.phone,source:values.source,tags:{set:[],connectOrCreate:[...new Set(values.tags)].map(name=>({where:{name},create:{name}}))}}});return;
  }
 }
 if(area==="content"){
  const value=content.parse(data);
  if(value.kind==="post"){
   const {kind,published,...fields}=value;
   if(action==="archive"&&recordId){await client.post.update({where:{id:recordId},data:{publishedAt:null}});return;}
   if(action==="save"){
    const previous=recordId?await client.post.findUnique({where:{id:recordId},select:{publishedAt:true}}):null;
    const fieldsWithDate={...fields,publishedAt:published?previous?.publishedAt??new Date():null};
    if(recordId)await client.post.update({where:{id:recordId},data:fieldsWithDate});
    else await client.post.create({data:fieldsWithDate});return;
   }
  }
  if(value.kind==="testimonial"||value.kind==="gallery"){
   const {kind,published}=value;
   const isPublished=action==="archive"?false:published;
   if(action==="save"||(action==="archive"&&recordId)){
    if(kind==="testimonial"){
     const fields={name:value.name,quote:value.quote,published:isPublished};
     if(recordId)await client.testimonial.update({where:{id:recordId},data:fields});
     else await client.testimonial.create({data:fields});
    }else{
     const fields={image:value.image,beforeImage:value.beforeImage,alt:value.alt,published:isPublished};
     if(recordId)await client.galleryImage.update({where:{id:recordId},data:fields});
     else await client.galleryImage.create({data:fields});
    }return;
   }
  }
 }
 if(area==="settings"&&action==="save"){
  const setting=z.discriminatedUnion("key",[
   z.object({key:z.literal("headline"),value:text}),
   z.object({key:z.literal("intro"),value:z.string().trim().min(1).max(350)}),
   z.object({key:z.literal("banner"),value:z.string().trim().max(200)}),
   z.object({key:z.literal("business"),value:businessSchema}),
   z.object({key:z.literal("bookingPolicy"),value:bookingPolicySchema}),
   z.object({key:z.literal("emailTemplates"),value:emailTemplatesSchema}),
   z.object({key:z.literal("seoDefaults"),value:seoDefaultsSchema}),
   z.object({key:z.literal("rating"),value:z.object({"@type":z.literal("AggregateRating"),ratingValue:z.number().min(1).max(5),reviewCount:z.number().int().positive()})}),
   z.object({key:z.literal("hoursSpecification"),value:z.array(z.object({"@type":z.literal("OpeningHoursSpecification"),dayOfWeek:z.array(z.string().regex(/^(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)$/)).min(1),opens:z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),closes:z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)})).max(7)}),
  ]).parse(data);
  await client.setting.upsert({where:{key:setting.key},create:setting,update:{value:setting.value}});return;
 }
 throw new HttpError(400,"Unsupported dashboard action.");
}
export async function adminRows(area:Area,actor:Admin,query:{q:string;status:string;page:number;date?:string;view?:string;segment?:string},limit=20){
 const client=db(),{q,status,page}=query;
 const options={take:limit+1,skip:(page-1)*limit};
 const contains=(value:string)=>({contains:value,mode:"insensitive" as const});
 if(area==="appointments"){
  const day=DateTime.fromISO(query.date??"",{zone:salon.timezone}).startOf("day");
  const range=day.isValid?{gte:day.toJSDate(),lt:day.plus({days:query.view==="week"?7:1}).toJSDate()}:undefined;
  const statusValue=z.enum(["HELD","CONFIRMED","COMPLETED","CANCELLED","BLOCKED"]).safeParse(status);
  const items=await client.appointment.findMany({...options,orderBy:{startsAt:"asc"},where:{staffId:actor.role==="STAFF"?actor.staff?.id:undefined,startsAt:range,status:statusValue.data,OR:q?[{id:contains(q)},{customer:{name:contains(q)}},{staff:{name:contains(q)}}]:undefined},include:{staff:true,customer:true,services:true}});
  return items.map(item=>({id:item.id,title:item.customer?.name||item.customer?.email||"Blocked time",detail:item.staff.name+" · "+item.services.map(row=>row.name).join(", "),status:item.status,record:{date:DateTime.fromJSDate(item.startsAt,{zone:salon.timezone}).toISODate(),start:item.startsAt.toISOString(),staffId:item.staffId}}));
 }
 if(area==="orders"){
  const statusValue=z.enum(["PENDING","PAID","PROCESSING","SHIPPED","READY","COMPLETED","CANCELLED","REFUNDED"]).safeParse(status);
  const items=await client.order.findMany({...options,orderBy:{createdAt:"desc"},where:{status:statusValue.data,OR:q?[{id:contains(q)},{customer:{email:contains(q)}}]:undefined},include:{customer:true}});
  return items.map(item=>({id:item.id,title:item.customer.email,detail:item.fulfilment+" · "+item.currency+" "+(item.total/100).toFixed(2),status:item.status,link:"/admin/orders/"+item.id,record:{status:item.status,refundNote:item.refundNote??""}}));
 }
 if(area==="services"){
  const items=await client.service.findMany({...options,orderBy:{name:"asc"},where:{name:q?contains(q):undefined,active:status?status==="active":undefined},include:{category:true,staff:true}});
  return items.map(item=>({id:item.id,title:item.name,detail:item.category.name+" · "+item.duration+" min",status:item.active?"active":"archived",record:{slug:item.slug,name:item.name,description:item.description,image:item.image,category:item.category.name,duration:item.duration,price:item.price,active:item.active,staffIds:item.staff.map(row=>row.staffId)}}));
 }
 if(area==="products"){
  const items=await client.product.findMany({...options,orderBy:{name:"asc"},where:{name:q?contains(q):undefined,active:status?status==="active":undefined},include:{category:true,variants:true}});
  return items.map(item=>({id:item.id,title:item.name,detail:item.variants.map(row=>row.sku+": "+(row.stock-row.reserved)+" available").join(" · "),status:item.active?"active":"archived",record:{slug:item.slug,name:item.name,description:item.description,images:item.images,category:item.category.name,active:item.active,variants:item.variants.map(({sku,name,price,stock,lowStock,active})=>({sku,name,price,stock,lowStock,active}))}}));
 }
 if(area==="staff"){
  const items=await client.staff.findMany({...options,orderBy:{name:"asc"},where:{name:q?contains(q):undefined,active:status?status==="active":undefined},include:{hours:true,exceptions:true}});
  return items.map(item=>({id:item.id,title:item.name,detail:item.bio,status:item.active?"active":"archived",record:{slug:item.slug,name:item.name,bio:item.bio,image:item.image,active:item.active,hours:item.hours.map(({weekday,startMinute,endMinute})=>({weekday,startMinute,endMinute})),exceptions:item.exceptions.map(({startsAt,endsAt,reason})=>({startsAt:startsAt.toISOString(),endsAt:endsAt.toISOString(),reason:reason??undefined}))}}));
 }
 if(area==="customers"){
  const inactive=new Date(Date.now()-60*86400000);
  const where:Prisma.CustomerWhereInput={OR:q?[{name:contains(q)},{email:contains(q)}]:undefined,consentAt:status==="consented"?{not:null}:undefined,appointments:query.segment==="inactive"?{some:{status:"COMPLETED"},none:{status:"COMPLETED",startsAt:{gte:inactive}}}:undefined};
  if(query.segment==="top"){
   const spending=await client.$queryRaw<{customerId:string;spend:number}[]>`SELECT "customerId", SUM("total")::float AS spend FROM "Order" WHERE "status" IN ('PAID','PROCESSING','SHIPPED','READY','COMPLETED') GROUP BY "customerId" HAVING SUM("total")>=10000 ORDER BY spend DESC`;
   where.id={in:spending.map(row=>row.customerId)};
  }
  const items=await client.customer.findMany({...options,orderBy:{createdAt:"desc"},where,include:{tags:true}});
  return items.map(item=>({id:item.id,title:item.name??item.email,detail:item.email,status:item.source,link:"/admin/customers/"+item.id,record:{name:item.name??"",phone:item.phone??"",source:item.source,tags:item.tags.map(tag=>tag.name)}}));
 }
 if(area==="settings"){
  const items=await client.setting.findMany({...options,where:{key:{in:["headline","intro","banner","business","bookingPolicy","emailTemplates","seoDefaults","rating","hoursSpecification"],contains:q||undefined}},orderBy:{key:"asc"}});
  return items.map(item=>({id:item.key,title:item.key,detail:JSON.stringify(item.value),status:"configured",record:{key:item.key,value:item.value}}));
 }
 const [posts,testimonials,gallery]=await Promise.all([
  !status||status==="post"?client.post.findMany({where:{title:q?contains(q):undefined},orderBy:{id:"asc"},take:page*limit+1}):[],
  !status||status==="testimonial"?client.testimonial.findMany({where:{name:q?contains(q):undefined},orderBy:{id:"asc"},take:page*limit+1}):[],
  !status||status==="gallery"?client.galleryImage.findMany({where:{alt:q?contains(q):undefined},orderBy:{id:"asc"},take:page*limit+1}):[],
 ]);
 const rows:Row[]=[
  ...posts.map(item=>({id:item.id,title:item.title,detail:"Journal post",status:item.publishedAt?"published":"draft",record:{kind:"post",slug:item.slug,title:item.title,body:item.body,published:Boolean(item.publishedAt)}})),
  ...testimonials.map(item=>({id:item.id,title:item.name,detail:"Testimonial",status:item.published?"published":"draft",record:{kind:"testimonial",name:item.name,quote:item.quote,published:item.published}})),
  ...gallery.map(item=>({id:item.id,title:item.alt,detail:"Gallery image",status:item.published?"published":"draft",record:{kind:"gallery",image:item.image,beforeImage:item.beforeImage,alt:item.alt,published:item.published}})),
 ];
 return rows.slice(options.skip,options.skip+options.take);
}
export function adminQuery(query:URLSearchParams){
 const page=Number(query.get("page")||"1");
 return {q:(query.get("q")||"").trim().slice(0,100),status:(query.get("status")||"").slice(0,40),page:Number.isSafeInteger(page)?Math.min(500,Math.max(1,page)):1,date:query.get("date")||undefined,view:query.get("view")||undefined,segment:query.get("segment")||undefined};
}
