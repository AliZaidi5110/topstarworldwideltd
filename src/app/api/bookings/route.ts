import { currentUser } from "@/auth";
import { bookingInput,createBooking } from "@/server/booking";
import { assertOrigin,failure, json,rateLimit } from "@/server/http";
import { depositCheckout } from "@/server/checkout";
export async function POST(request:Request){
 try{
  assertOrigin(request);await rateLimit(request,"booking",12);
  const input=bookingInput.parse(await json(request));
  const user=await currentUser();
  const appointment=await createBooking({...input,email:user?.email??input.email});
  const url=appointment.deposit?await depositCheckout(appointment):"/book/confirmation?id="+appointment.id;
  return Response.json({url});
 }catch(error){return failure(error);}
}
