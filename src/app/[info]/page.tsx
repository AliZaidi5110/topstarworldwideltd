import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs, EditorialImage, PageIntro } from "@/components/structure";
import { LeadForm } from "@/components/forms";
import { Consent } from "@/components/consent";
import { Button } from "@/components/ui/button";
import { salon } from "@/lib/salon";
import { metadata as pageMetadata } from "@/lib/seo";
import { storeSettings } from "@/server/settings";
import { gallery, stylists } from "@/server/catalogue";
export const pages = {
  about:["About Top Star","Meet the people behind Top Star and learn how we approach salon appointments."],
  gallery:["Gallery","Explore hair, colour and beauty inspiration for your next visit."],
  contact:["Contact & hours","Get in touch about appointments, colour consultations or a shop order."],
  privacy:["Privacy policy","How Top Star handles information you share when booking, buying or getting in touch."],
  terms:["Terms of service","Terms for using the Top Star website, booking appointments and placing orders."],
  cancellations:["Refunds & cancellations","How to change an appointment or ask about returning a product."],
  cookies:["Cookie settings","Choose whether to allow optional analytics and marketing technologies."],
} as const;
type Props = {params:Promise<{info:string}>};
export async function generateMetadata({params}:Props) { const {info}=await params; const page=pages[info as keyof typeof pages]; return Object.hasOwn(pages,info)?pageMetadata(page[0],page[1],"/"+info):{}; }
export default async function Info({params}:Props) {
 const {info}=await params;
 if(!Object.hasOwn(pages,info)) notFound();
 const {business,policy}=await storeSettings();
 const [title,description]=pages[info as keyof typeof pages];
 return <div className="wrap py-14"><Breadcrumbs items={[{name:title,path:"/"+info}]}/><PageIntro title={title} description={description}/>
  {info==="about" && <><section className="grid items-center gap-8 md:grid-cols-2"><div className="relative aspect-[4/3] overflow-hidden rounded-card"><EditorialImage src="/salon-images/top-star-storefront.webp" alt="Top Star storefront with its illuminated sign and pink shutters"/></div><div><h2>Time for you</h2><p className="my-5">We start with a conversation about what you want, how you care for your hair and what fits your routine. From a regular trim to an occasion style, we agree the plan with you before we begin.</p><Button asChild><Link href="/book">Book an appointment</Link></Button></div></section><Team/></>}
  {info==="gallery" && <Gallery/>}
  {info==="contact" && <div className="grid gap-10 md:grid-cols-2"><section><h2 className="mb-5">Send a message</h2><LeadForm kind="CONTACT"/></section><section id="salon-details"><h2>Visit the salon</h2><div className="mt-4 stack">{business.address&&<address className="not-italic">{business.address}</address>}{business.hours&&<p>{business.hours}</p>}{business.phone&&<a className="under" href={"tel:"+business.phone}>{business.phone}</a>}{business.email&&<a className="under" href={"mailto:"+business.email}>{business.email}</a>}{business.map&&<a className="under" href={business.map}>Directions on Google Maps</a>}{business.googleBusiness&&<a className="under" href={business.googleBusiness}>Google Business Profile</a>}{salon.mapEmbed&&<iframe title="Map showing Top Star salon" src={salon.mapEmbed} loading="lazy" className="h-64 w-full rounded-card" referrerPolicy="no-referrer"/>}</div></section></div>}
  {info==="privacy" && <section className="stack max-w-2xl"><h2>Booking and order information</h2><p>We use contact details to respond to enquiries, manage appointments and fulfil orders. Our payment provider processes card details. We use separate consent for salon marketing.</p><h2>Your choices</h2><p>Contact the salon to request access, ask us to correct information or withdraw marketing consent.</p><Link className="under" href="/contact">Contact Top Star</Link></section>}
  {info==="terms" && <section className="stack max-w-2xl"><h2>Before your visit</h2><p>Check your confirmation for the appointment details. Colour services may require a prior consultation and patch test. Please tell your stylist about allergies and recent chemical treatments.</p><h2>Shop orders</h2><p>Review your items, total and delivery or collection choice before paying. Your confirmation records the agreed details.</p></section>}
  {info==="cancellations" && <section className="stack max-w-2xl"><h2>Changing an appointment</h2><p>Online changes close {policy.cancellationHours} hours before the appointment. Contact the salon if you need help closer to your visit or want to discuss a deposit or product refund.</p><Link className="under" href="/account">Manage appointments</Link></section>}
  {info==="cookies" && <Consent/>}
 </div>;
}
async function Team() {
 const team=await stylists();
 return <section id="our-team" className="mt-14"><h2>Meet the team</h2>{team.length===0&&<p className="mt-3">Stylist profiles will appear here once published.</p>}<div className="mt-6 grid gap-5 md:grid-cols-3">{team.map(member=><article key={member.id} className="rounded-card bg-white p-5"><h3 className="mb-3 text-3xl">{member.name}</h3><p>{member.bio}</p></article>)}</div></section>;
}
async function Gallery() {
 const items=await gallery();
 return <section><h2 className="mb-6">Looks and inspiration</h2><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{items.map(item=><figure key={item.id} className="overflow-hidden rounded-card bg-white">{item.beforeImage&&<div className="relative aspect-square"><EditorialImage src={item.beforeImage} alt={"Before styling: "+item.alt}/></div>}<div className="relative aspect-square"><EditorialImage src={item.image} alt={item.alt}/></div><figcaption className="p-4">{item.alt}</figcaption></figure>)}</div>{items.length===0&&<p>Gallery images are coming soon.</p>}</section>;
}
