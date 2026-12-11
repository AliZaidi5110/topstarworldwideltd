import { test } from "node:test";
import assert from "node:assert/strict";
import { availableSlots } from "../src/server/slots-core.ts";
test("an appointment ends at the next appointment boundary without overlapping",()=>{
 assert.deepEqual(availableSlots([{start:0,end:120}],[{start:30,end:60}],30,15,0),[0,60,75,90]);
});
test("split shifts and longer combinations leave no slots through a break",()=>{
 assert.deepEqual(availableSlots([{start:0,end:60},{start:90,end:180}],[],75,15,0),[90,105]);
});
test("fully blocked intervals and minimum lead time remove candidates",()=>{
 assert.deepEqual(availableSlots([{start:0,end:60}],[{start:-10,end:100}],30,15,0),[]);
 assert.deepEqual(availableSlots([{start:0,end:90}],[],30,15,46),[60]);
});
test("overlapping schedule windows do not repeat slots",()=>{
 assert.deepEqual(availableSlots([{start:0,end:60},{start:30,end:90}],[],30,15,0),[0,15,30,45,60]);
});
test("invalid timing increments never enter the slot loop",()=>{
 assert.throws(()=>availableSlots([{start:0,end:60}],[],30,0,0),RangeError);
});
