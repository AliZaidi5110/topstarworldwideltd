import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/auth";
import { areas } from "@/server/admin";
import { metadata as pageMetadata } from "@/lib/seo";
export const metadata=pageMetadata("Salon dashboard | Top Star","Manage salon operations.","/admin",true);
export default async function AdminLayout({children}:{children:ReactNode}){
 const user=await currentUser();
 if(!user)redirect("/sign-in?next=/admin");
 if(user.role==="CUSTOMER"||(user.role==="STAFF"&&!user.staff))redirect("/account");
 return <div className="wrap py-10"><nav className="mb-10 flex flex-wrap gap-4 border-b border-black/20 pb-4" aria-label="Dashboard navigation"><Link className="under" href="/admin">Overview</Link>{(user.role==="ADMIN"?areas:["appointments"]).map(area=><Link key={area} className="under capitalize" href={"/admin/"+area}>{area}</Link>)}<Link className="under" href="/account">My account</Link></nav>{children}</div>;
}
