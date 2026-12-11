import Link from "next/link";
import { DateTime } from "luxon";
import { currentUser } from "@/auth";
import { BookingForm } from "@/components/booking-form";
import { LeadForm } from "@/components/forms";
import { Breadcrumbs,PageIntro } from "@/components/structure";
import { metadata as pageMetadata } from "@/lib/seo";
import { money,salon } from "@/lib/salon";
import { services,stylists } from "@/server/catalogue";
import { preview } from "@/server/db";
import { storeSettings } from "@/server/settings";
export const metadata=pageMetadata("Book an appointment | Top Star","Choose a salon service, stylist and appointment time.","/book");
export default async function Book({searchParams}:{searchParams:Promise<{service?:string}>}){
 const [{service},menu,staff,user,{policy}]=await Promise.all([searchParams,services(),stylists(),currentUser(),storeSettings()]);
 return <div className="wrap py-14"><Breadcrumbs items={[{name:"Book",path:"/book"}]}/><PageIntro title="Book an appointment" description="Choose your services and find a suitable time in the salon’s local timezone."/>
 {preview()?<p>Online booking will open when the live appointment calendar is connected.</p>:<>{!user&&<p className="mb-4"><Link className="under" href="/sign-in?next=/book">Sign in</Link> or book as a guest.</p>}{policy.deposit>0&&<p className="mb-4">A deposit of up to {money(policy.deposit)} is payable to confirm your appointment.</p>}<BookingForm services={menu.map(item=>({...item,priceLabel:money(item.price)}))} staff={staff} timezone={salon.timezone} today={DateTime.now().setZone(salon.timezone).toISODate()!} preset={service} account={user??undefined}/><details className="mt-5"><summary className="mb-4 cursor-pointer font-semibold">Need help completing your booking?</summary><LeadForm kind="BOOKING_DROPOFF"/></details></>}</div>;
}
