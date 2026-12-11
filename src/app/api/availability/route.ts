import { availability,slotInput } from "@/server/booking";
import { db } from "@/server/db";
import { failure, rateLimit } from "@/server/http";
export async function GET(request:Request) {
 try{
  await rateLimit(request,"availability",150);
  const query=new URL(request.url).searchParams;
  const inputs=slotInput.parse({date:query.get("date"),services:query.getAll("service"),staffId:query.get("staff")||undefined});
  const {slots}=await availability(db(),inputs);
  return Response.json({slots});
 }catch(error){return failure(error);}
}
