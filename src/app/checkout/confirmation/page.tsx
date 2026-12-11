import Link from "next/link";
import { ClearCart } from "@/components/cart";
import { PageIntro } from "@/components/structure";
import { metadata as pageMetadata } from "@/lib/seo";
import { db,preview } from "@/server/db";
export const metadata=pageMetadata("Order confirmation","Check whether your Top Star payment has been confirmed.","/checkout/confirmation",true);
export default async function Confirmation({searchParams}:{searchParams:Promise<{id?:string}>}){
 const {id}=await searchParams;
 const order=id&&typeof id==="string"&&!preview()?await db().order.findUnique({where:{id},select:{status:true,payments:{take:1,select:{id:true}}}}):null;
 const paid=Boolean(order?.payments.length);
 return <div className="wrap min-h-80 py-14"><ClearCart paid={paid}/><PageIntro title={paid?"Thank you for your order":"Order status"} description={paid?"Your payment is confirmed. We’ll email your order details.":order?.status==="PENDING"?"We’re waiting for payment confirmation. Refresh this page in a moment.":"Check your order email or contact the salon if you need help."}/>{paid&&<p>Order reference {id}</p>}<Link className="under mt-5 inline-block" href="/shop">Back to the shop</Link></div>;
}
