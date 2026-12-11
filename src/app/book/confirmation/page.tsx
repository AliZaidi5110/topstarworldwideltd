import Link from "next/link";
import { PageIntro } from "@/components/structure";
import { metadata as pageMetadata } from "@/lib/seo";
import { db,preview } from "@/server/db";
export const metadata=pageMetadata("Appointment confirmation","Check the status of your appointment request.","/book/confirmation",true);
export default async function Confirmation({searchParams}:{searchParams:Promise<{id?:string}>}){
 const {id}=await searchParams;
 const booking=id&&typeof id==="string"&&!preview()?await db().appointment.findUnique({where:{id},select:{status:true}}):null;
 const confirmed=booking?.status==="CONFIRMED";
 const held=booking?.status==="HELD";
 return <div className="wrap min-h-80 py-14"><PageIntro title={confirmed?"Appointment confirmed":held?"Checking your deposit":"Appointment status"} description={confirmed?"Your confirmation email is on its way.":held?"Your appointment will confirm once the deposit is verified. Refresh this page in a moment.":"Check your confirmation email or contact the salon if you need help."}/>{confirmed&&<p>Reference {id}</p>}<Link className="under mt-4 inline-block" href="/account">My appointments</Link></div>;
}
