import { activate,activateInput,registerInput,requestRegistration } from "@/server/registration";
import { assertOrigin,failure,json,rateLimit } from "@/server/http";
export async function POST(request:Request){
 try{
  assertOrigin(request);await rateLimit(request,"registration",10);
  const input=await json(request);
  if(input&&typeof input==="object"&&"token" in input)await activate(activateInput.parse(input));
  else {const data=registerInput.parse(input);await rateLimit(request,"registration-email",3,data.email.toLowerCase());await requestRegistration(data.email);}
  return Response.json({ok:true});
 }catch(error){return failure(error);}
}
