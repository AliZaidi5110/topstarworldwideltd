import { timingSafeEqual } from "node:crypto";
import { db } from "@/server/db";
import { deliverDueEmail } from "@/server/notifications";
import { failure } from "@/server/http";
import { reconcileCheckout } from "@/server/checkout";
export async function GET(request:Request){
 const key=process.env.CRON_SECRET;
 const received=Buffer.from(request.headers.get("authorization")??"");
 const expected=Buffer.from("Bearer "+key);
 if(!key||received.length!==expected.length||!timingSafeEqual(received,expected))return new Response("Unauthorized",{status:401});
 try{
  const sent=await deliverDueEmail();
  await db().rateBucket.deleteMany({where:{resetAt:{lt:new Date(Date.now()-86400000)}}});
  const reconciled=await reconcileCheckout();
  return Response.json({sent,reconciled});
 }catch(error){return failure(error);}
}
