type Checkout = { amount_total:number|null; currency:string|null; payment_status:string; payment_intent:string|{id:string}|null };
export function checkoutEvent(type:string,metadata:Record<string,string>|null|undefined) {
 if(!["checkout.session.completed","checkout.session.async_payment_succeeded","checkout.session.expired"].includes(type))return null;
 const id=metadata?.id;
 const kind=metadata?.kind;
 if(!id||(kind!=="order"&&kind!=="booking"))return null;
 return {id,kind,expired:type==="checkout.session.expired"} as const;
}
export function verifiedPayment(session:Checkout,expected:{amount:number;currency:string}) {
 if(session.payment_status!=="paid") throw new Error("Payment is pending");
 if(session.amount_total!==expected.amount||session.currency?.toUpperCase()!==expected.currency.toUpperCase()) throw new Error("Payment amount or currency mismatch");
 const id=typeof session.payment_intent==="string"?session.payment_intent:session.payment_intent?.id;
 if(!id)throw new Error("Missing payment intent");
 return {stripePaymentId:id,amount:expected.amount,currency:expected.currency};
}
