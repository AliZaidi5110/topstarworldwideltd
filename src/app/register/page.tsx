import { AccountForm } from "@/components/account-forms";
import { PageIntro } from "@/components/structure";
import { metadata as pageMetadata } from "@/lib/seo";
export const metadata=pageMetadata("Create an account | Top Star","Create your salon account with a verified email address.","/register",true);
export default function Register(){return <div className="wrap py-14"><PageIntro title="Create an account" description="Use the email address you give us for bookings and orders."/><AccountForm mode="register"/></div>;}
