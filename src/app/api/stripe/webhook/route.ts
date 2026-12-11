import { processStripeEvent,stripe } from "@/server/checkout";
import { failure } from "@/server/http";
export async function POST(request:Request){
 const signature=request.headers.get("stripe-signature");
 const secret=process.env.STRIPE_WEBHOOK_SECRET;
 if(!signature||!secret)return new Response("Webhook configuration or signature missing",{status:400});
 let event;
 try{event=stripe().webhooks.constructEvent(await request.text(),signature,secret);}catch{return new Response("Invalid webhook signature",{status:400});}
 try{await processStripeEvent(event);return Response.json({received:true});}catch(error){console.error("Stripe webhook processing failed",event.id);return failure(error);}
}
