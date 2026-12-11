import Link from "next/link";
import { AccountForm } from "@/components/account-forms";
import { PageIntro } from "@/components/structure";
import { metadata as pageMetadata } from "@/lib/seo";
export const metadata=pageMetadata("Confirm your email | Top Star","Finish creating your salon account.","/activate",true);
export default async function Activate({searchParams}:{searchParams:Promise<{token?:string}>}){const {token}=await searchParams;return <div className="wrap py-14"><PageIntro title="Finish creating your account" description="Set a password to access your bookings and orders."/> {typeof token==="string"&&/^[a-f0-9]{64}$/.test(token)?<AccountForm mode="activate" token={token}/>:<Link className="under" href="/register">Request a confirmation link</Link>}</div>;}
