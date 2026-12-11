import Link from "next/link";
import { AccountForm } from "@/components/account-forms";
import { PageIntro } from "@/components/structure";
import { metadata as pageMetadata } from "@/lib/seo";
import { preview } from "@/server/db";
export const metadata=pageMetadata("Sign in | Top Star","Sign in to manage appointments and orders.","/sign-in",true);
export default async function SignIn({searchParams}:{searchParams:Promise<{next?:string}>}){
 const {next}=await searchParams;
 const url=typeof next==="string"&&/^\/(account|admin|book)(?:\/[^/\\]*)*$/.test(next)?next:"/account";
 return <div className="wrap py-14"><PageIntro title="Sign in" description="Access your appointments and order history."/>{preview()?<p>Accounts will open with the live booking system.</p>:<><AccountForm mode="sign-in" url={url}/><Link className="under" href="/register">Create an account</Link></>}</div>;
}
