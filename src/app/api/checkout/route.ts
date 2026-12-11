import { currentUser } from "@/auth";
import { checkoutInput,startCheckout } from "@/server/checkout";
import { assertOrigin,failure,json,rateLimit } from "@/server/http";
export async function POST(request:Request){
 try{
  assertOrigin(request);await rateLimit(request,"checkout",12);
  const input=checkoutInput.parse(await json(request));
  const user=await currentUser();
  return Response.json({url:await startCheckout({...input,email:user?.email??input.email})});
 }catch(error){return failure(error);}
}
