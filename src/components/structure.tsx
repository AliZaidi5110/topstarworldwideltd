import Image from "next/image";
import Link from "next/link";
import { salon } from "@/lib/salon";
import { storeSettings } from "@/server/settings";
import { absolute } from "@/lib/seo";
import { MainNavigation } from "./main-navigation";
export function Structured({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(data).replace(/</g,"\\u003c")}} />;
}
export function Breadcrumbs({ items }: { items: {name:string; path:string}[] }) {
  const links = [{name:"Home",path:"/"}, ...items];
  return <><nav aria-label="Breadcrumb" className="mb-8 flex flex-wrap gap-x-3 gap-y-1 break-words text-sm">{links.map(({name,path}, index) => index === links.length-1 ? <span key={path} aria-current="page">{name}</span> : <Link key={path} className="under" href={path}>{name} <span aria-hidden="true">/</span></Link>)}</nav><Structured data={{"@context":"https://schema.org","@type":"BreadcrumbList",itemListElement:links.map(({name,path},i)=>({"@type":"ListItem",position:i+1,name,item:absolute(path)}))}} /></>;
}
export function EditorialImage({src,alt,hero=false}: {src:string;alt:string;hero?:boolean}) {
  return <Image src={src} alt={alt} fill preload={hero} sizes={hero?"(max-width: 1023px) 100vw, 54vw":"(max-width: 640px) 100vw, (max-width: 1000px) 50vw, 33vw"} className="object-cover" />;
}
const links = [["Services","/services"],["Shop","/shop"],["Gallery","/gallery"],["About","/about"],["Journal","/blog"],["Contact","/contact"]];
function StudioLogo() {
  return <span className="relative block size-10 shrink-0 overflow-hidden rounded-full bg-[#c72b80] sm:size-11" aria-hidden="true">
    <Image src="/salon-images/top-star-logo.webp" alt="" width={1280} height={960} sizes="64px" className="absolute -left-[31%] -top-[4%] h-auto w-[143%] max-w-none" />
  </span>;
}
export function Header() {
  return <header className="site-header sticky top-0 z-20 border-b border-black/10 bg-paper"><div className="wrap flex min-h-16 items-center justify-between gap-2 sm:min-h-18"><Link href="/" className="flex min-w-0 items-center gap-2 sm:gap-3"><StudioLogo/><strong className="brand text-lg leading-tight sm:text-xl" style={{fontWeight:700}}>{salon.name}</strong></Link><div className="flex items-center gap-2 min-[76rem]:contents"><MainNavigation/><Link href="/cart" className="inline-flex min-h-11 items-center px-2 text-sm">Bag</Link></div></div></header>;
}
export async function Footer() {
 const {business}=await storeSettings();
 return <footer className="bg-ink py-12 text-paper"><div className="wrap grid gap-10 md:grid-cols-3"><div><div className="flex items-center gap-3"><StudioLogo/><p className="brand text-3xl" style={{fontWeight:700}}>{salon.name}</p></div>{business.address && <address className="mt-3 not-italic">{business.address}</address>}{business.phone && <a className="under" href={"tel:"+business.phone}>{business.phone}</a>}{business.email && <a className="under mt-2 block break-words" href={"mailto:"+business.email}>{business.email}</a>}{business.hours && <p>{business.hours}</p>}</div><nav aria-label="Salon links" className="grid gap-2">{links.map(([label,href])=><Link key={href} href={href}>{label}</Link>)}<Link href="/account">My account</Link></nav><nav aria-label="Legal and social links" className="grid gap-2"><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><Link href="/cancellations">Refunds & cancellations</Link><Link href="/cookies">Cookie settings</Link>{salon.social.map((url)=><a key={url} href={url}>{url?.includes("instagram")?"Instagram":url?.includes("facebook")?"Facebook":"TikTok"}</a>)}</nav></div></footer>;
}
export function PageIntro({title,description}: {title:string;description:string}) {
 return <div className="mb-10 max-w-3xl"><h1>{title}</h1><p className="mt-5 max-w-xl text-lg">{description}</p></div>;
}
