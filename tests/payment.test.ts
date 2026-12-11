import { test } from "node:test";
import assert from "node:assert/strict";
import { checkoutEvent,verifiedPayment } from "../src/server/payment-core.ts";
const session={amount_total:2300,currency:"gbp",payment_status:"paid",payment_intent:"pi_123"};
const expected={amount:2300,currency:"GBP"};
test("paid Checkout sessions generate the expected payment record",()=>{
 assert.deepEqual(verifiedPayment(session,expected),{stripePaymentId:"pi_123",...expected});
});
test("payment validation refuses amount, currency, missing intent and unpaid mismatches",()=>{
 for(const mismatch of [{amount_total:12},{currency:"usd"},{payment_intent:null},{payment_status:"unpaid"}])assert.throws(()=>verifiedPayment({...session,...mismatch},expected));
});
test("only supported signed-event payload types with application targets can enter fulfilment",()=>{
 assert.deepEqual(checkoutEvent("checkout.session.completed",{id:"order-1",kind:"order"}),{id:"order-1",kind:"order",expired:false});
 assert.deepEqual(checkoutEvent("checkout.session.expired",{id:"booking-1",kind:"booking"}),{id:"booking-1",kind:"booking",expired:true});
 assert.equal(checkoutEvent("payment_intent.succeeded",{id:"order-1",kind:"order"}),null);
 assert.equal(checkoutEvent("checkout.session.completed",{kind:"order"}),null);
 assert.equal(checkoutEvent("checkout.session.completed",{id:"unknown",kind:"other"}),null);
});
