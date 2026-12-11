import Stripe from "stripe";
import { z } from "zod";
import type { Appointment, Prisma } from "@prisma/client";
import { absolute } from "@/lib/seo";
import { money,salon } from "@/lib/salon";
import { customerFor } from "./customer";
import { db } from "./db";
import { HttpError } from "./http";
import { queueConfirmation } from "./booking";
import { checkoutEvent,verifiedPayment } from "./payment-core";
export function stripe() {
 if(!process.env.STRIPE_SECRET_KEY) throw new HttpError(503,"Online payments are currently unavailable.");
 return new Stripe(process.env.STRIPE_SECRET_KEY,{maxNetworkRetries:2,timeout:10000});
}
export const checkoutInput=z.object({
 name:z.string().trim().min(2).max(100),email:z.email().max(254),notes:z.string().trim().max(500).optional(),
 fulfilment:z.enum(["PICKUP","SHIPPING"]),
 address:z.object({line1:z.string().trim().min(2).max(150),line2:z.string().max(150).optional(),city:z.string().trim().min(2).max(100),postcode:z.string().trim().min(2).max(24)}).optional(),
 items:z.array(z.object({id:z.string().min(1).max(100),quantity:z.number().int().min(1).max(20)})).min(1).max(30).refine(items=>new Set(items.map(item=>item.id)).size===items.length),
}).refine(data=>data.fulfilment==="PICKUP"||data.address,{message:"A delivery address is required."});
const expiration=()=>Math.floor(Date.now()/1000)+35*60;
export async function depositCheckout(appointment:Appointment&{customer:{email:string}|null}){
 const payment=stripe();
 const session=await payment.checkout.sessions.create({
  mode:"payment",payment_method_types:["card"],expires_at:expiration(),customer_email:appointment.customer?.email,
  success_url:absolute("/book/confirmation?id="+appointment.id),cancel_url:absolute("/book"),
  metadata:{kind:"booking",id:appointment.id},
  line_items:[{quantity:1,price_data:{currency:appointment.currency.toLowerCase(),unit_amount:appointment.deposit,product_data:{name:"Top Star appointment deposit"}}}],
 },{idempotencyKey:"booking:"+appointment.id});
 await db().appointment.update({where:{id:appointment.id},data:{stripeSession:session.id}});
 if(!session.url)throw new Error("Stripe checkout URL missing");
 return session.url;
}
export async function startCheckout(input:z.infer<typeof checkoutInput>){
 const payment=stripe();
 const shippingFee=input.fulfilment==="SHIPPING"?Number(process.env.SHIPPING_PENCE??495):0;
 const order=await db().$transaction(async tx=>{
  const customer=await customerFor(tx,input);
  const items=[];
  for(const item of [...input.items].sort((a,b)=>a.id.localeCompare(b.id))){
   const variant=await tx.variant.findUnique({where:{id:item.id},include:{product:true}});
   if(!variant?.active||!variant.product.active)throw new HttpError(409,"A product in your bag is unavailable.");
   const changed=await tx.$executeRaw`UPDATE "Variant" SET "reserved"="reserved"+${item.quantity} WHERE "id"=${item.id} AND "active" AND "stock"-"reserved">=${item.quantity} AND "price"=${variant.price}`;
   if(!changed)throw new HttpError(409,"Stock or pricing changed. Refresh your bag and try again.");
   items.push({variantId:item.id,quantity:item.quantity,price:variant.price,name:variant.product.name+" · "+variant.name});
  }
  const total=shippingFee+items.reduce((sum,item)=>sum+item.price*item.quantity,0);
  const order=await tx.order.create({data:{customerId:customer.id,fulfilment:input.fulfilment,shippingAddress:input.fulfilment==="SHIPPING"?input.address:undefined,notes:input.notes,currency:salon.currency,shippingFee,total,items:{create:items}},include:{items:true}});
  await tx.activity.create({data:{customerId:customer.id,kind:"ORDER_STARTED",detail:order.id}});
  return order;
 });
 const line_items:Stripe.Checkout.SessionCreateParams.LineItem[]=order.items.map(item=>({quantity:item.quantity,price_data:{currency:order.currency.toLowerCase(),unit_amount:item.price,product_data:{name:item.name}}}));
 if(shippingFee)line_items.push({quantity:1,price_data:{currency:order.currency.toLowerCase(),unit_amount:shippingFee,product_data:{name:"Delivery"}}});
 const session=await payment.checkout.sessions.create({
  mode:"payment",payment_method_types:["card"],expires_at:expiration(),customer_email:input.email,line_items,
  metadata:{kind:"order",id:order.id},success_url:absolute("/checkout/confirmation?id="+order.id),cancel_url:absolute("/cart"),
 },{idempotencyKey:"order:"+order.id});
 await db().order.update({where:{id:order.id},data:{stripeSession:session.id}});
 if(!session.url)throw new Error("Stripe checkout URL missing");
 return session.url;
}
async function processOrder(tx:Prisma.TransactionClient,id:string,session:Stripe.Checkout.Session,expired:boolean){
 await tx.$queryRaw`SELECT "id" FROM "Order" WHERE "id"=${id} FOR UPDATE`;
 const order=await tx.order.findUniqueOrThrow({where:{id},include:{items:true,customer:true}});
 if(order.stripeSession&&order.stripeSession!==session.id)throw new Error("Mismatched order session");
 if(order.status!=="PENDING")return;
 if(!expired&&session.payment_status!=="paid")return;
 const payment=expired?null:verifiedPayment(session,{amount:order.total,currency:order.currency});
 for(const item of [...order.items].sort((a,b)=>a.variantId.localeCompare(b.variantId))){
  await tx.variant.update({where:{id:item.variantId},data:{reserved:{decrement:item.quantity},stock:payment?{decrement:item.quantity}:undefined}});
 }
 await tx.order.update({where:{id},data:{status:payment?"PAID":"CANCELLED",stripeSession:session.id}});
 if(!payment)return;
 await tx.payment.create({data:{...payment,orderId:id}});
 await tx.activity.create({data:{customerId:order.customerId,kind:"ORDER_PAID",detail:id}});
 await tx.emailJob.create({data:{key:"order:"+id,recipient:order.customer.email,subject:"Your Top Star order is confirmed",body:`Order ${id} was paid. Total ${money(order.total,order.currency)}. ${order.fulfilment==="PICKUP"?"We’ll contact you when it’s ready to collect.":"We’ll contact you when it’s dispatched."}`}});
}
async function processDeposit(tx:Prisma.TransactionClient,id:string,session:Stripe.Checkout.Session,expired:boolean) {
 await tx.$queryRaw`SELECT "id" FROM "Appointment" WHERE "id"=${id} FOR UPDATE`;
 const appointment=await tx.appointment.findUniqueOrThrow({where:{id},include:{customer:true}});
 if(appointment.stripeSession&&appointment.stripeSession!==session.id)throw new Error("Mismatched booking session");
 if(appointment.status!=="HELD")return;
 if(!expired&&session.payment_status!=="paid")return;
 const payment=expired?null:verifiedPayment(session,{amount:appointment.deposit,currency:appointment.currency});
 const updated=await tx.appointment.update({where:{id},data:{status:payment?"CONFIRMED":"CANCELLED",holdUntil:null,stripeSession:session.id},include:{customer:true}});
 if(!payment)return;
 await tx.payment.create({data:{...payment,appointmentId:id}});
 if(updated.customerId) await tx.activity.create({data:{customerId:updated.customerId,kind:"BOOKING_CONFIRMED",detail:id}});
 await queueConfirmation(tx,updated);
}
export async function reconcileCheckout() {
 if(!process.env.STRIPE_SECRET_KEY)return 0;
 const payment=stripe();
 const stale=new Date(Date.now()-60*60000);
 const [orders,bookings]=await Promise.all([
  db().order.findMany({where:{status:"PENDING",createdAt:{lt:stale}},orderBy:{createdAt:"asc"},take:12,include:{items:true}}),
  db().appointment.findMany({where:{status:"HELD",createdAt:{lt:stale}},orderBy:{createdAt:"asc"},take:12}),
 ]);
 const records=[...orders.map(row=>({...row,kind:"order" as const})),...bookings.map(row=>({...row,kind:"booking" as const}))];
 const unlinked=records.filter(row=>!row.stripeSession);
 const matched=new Map<string,Stripe.Checkout.Session>();
 if(unlinked.length){
  const target=new Set(unlinked.map(row=>row.id));
  const gte=Math.floor(Math.min(...unlinked.map(row=>row.createdAt.getTime()))/1000)-300;
  for await(const session of payment.checkout.sessions.list({created:{gte},limit:100})){
   const id=session.metadata?.id;
   if(id&&target.has(id))matched.set(id,session);
   if(matched.size===target.size)break;
  }
 }
 let reconciled=0;
 for(const row of records){
  const session=row.stripeSession?await payment.checkout.sessions.retrieve(row.stripeSession):matched.get(row.id);
  if(session){
   if(session.status!=="expired"&&session.payment_status!=="paid")continue;
   await db().$transaction(tx=>row.kind==="order"?processOrder(tx,row.id,session,session.status==="expired"):processDeposit(tx,row.id,session,session.status==="expired"));
  }else if(row.kind==="booking"){
   await db().appointment.updateMany({where:{id:row.id,status:"HELD",stripeSession:null},data:{status:"CANCELLED"}});
  }else{
   await db().$transaction(async tx=>{
    const updated=await tx.order.updateMany({where:{id:row.id,status:"PENDING",stripeSession:null},data:{status:"CANCELLED"}});
    if(!updated.count)return;
    for(const item of [...row.items].sort((a,b)=>a.variantId.localeCompare(b.variantId))){
     await tx.variant.update({where:{id:item.variantId},data:{reserved:{decrement:item.quantity}}});
    }
   });
  }
  reconciled++;
 }
 return reconciled;
}
export async function processStripeEvent(event:Stripe.Event){
 if(event.type!=="checkout.session.completed"&&event.type!=="checkout.session.async_payment_succeeded"&&event.type!=="checkout.session.expired")return;
 const session=event.data.object;
 const target=checkoutEvent(event.type,session.metadata);
 if(!target)return;
 const {kind,id,expired}=target;
 await db().$transaction(async tx=>{
  const result=await tx.webhookEvent.createMany({data:[{id:event.id,type:event.type}],skipDuplicates:true});
  if(!result.count)return;
  if(kind==="order")await processOrder(tx,id,session,expired);
  else await processDeposit(tx,id,session,expired);
 });
}
