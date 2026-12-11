import { z } from "zod";
import { currentUser } from "@/auth";
import { changeBooking,dateInput } from "@/server/booking";
import { assertOrigin,failure,HttpError,json,rateLimit } from "@/server/http";
export async function PATCH(request:Request,{params}:{params:Promise<{id:string}>}) {
 try{
  assertOrigin(request);await rateLimit(request,"booking-change",15);
  const user=await currentUser();if(!user)throw new HttpError(401,"Sign in to manage your booking.");
  const change=z.discriminatedUnion("action",[z.object({action:z.literal("cancel")}),z.object({action:z.literal("reschedule"),date:dateInput,start:z.iso.datetime(),staffId:z.string().max(100)})]).parse(await json(request));
  await changeBooking((await params).id,user,change);
  return Response.json({ok:true});
 }catch(error){return failure(error);}
}
