import { currentUser } from "@/auth";
import { Cart } from "@/components/cart";
import { Breadcrumbs,PageIntro } from "@/components/structure";
import { metadata as pageMetadata } from "@/lib/seo";
import { salon } from "@/lib/salon";
export const metadata=pageMetadata("Your bag | Top Star","Review your bag and continue to secure checkout.","/cart",true);
export default async function Bag(){const user=await currentUser();return <div className="wrap min-h-80 py-14"><Breadcrumbs items={[{name:"Bag",path:"/cart"}]}/><PageIntro title="Your bag" description="Review your items, then choose delivery or salon collection."/><Cart currency={salon.currency} shipping={Number(process.env.SHIPPING_PENCE??495)} account={user??undefined}/></div>;}

