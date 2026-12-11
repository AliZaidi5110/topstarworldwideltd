"use client";
import { useEffect,useSyncExternalStore,useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { Button } from "./ui/button";
const key="top-star-cart-v1";
const empty="[]";
type Item={id:string;name:string;price:number;quantity:number;available:number};
function subscribe(callback:()=>void){
 window.addEventListener("storage",callback);window.addEventListener(key,callback);
 return ()=>{window.removeEventListener("storage",callback);window.removeEventListener(key,callback);};
}
function read(){return localStorage.getItem(key)??empty;}
function parse(value:string):Item[]{try{const result=JSON.parse(value);return Array.isArray(result)?result:[];}catch{return [];}}
function save(items:Item[]){localStorage.setItem(key,JSON.stringify(items));window.dispatchEvent(new Event(key));}
export function ClearCart({paid}:{paid:boolean}){
 useEffect(()=>{if(paid)save([]);},[paid]);
 return null;
}
export function AddToCart({variants,name,currency}:{variants:{id:string;name:string;price:number;available:number}[];name:string;currency:string}){
 const [id,setId]=useState(variants[0]?.id);
 const [status,setStatus]=useState("");
 const variant=variants.find(item=>item.id===id);
 const format=formatter(currency);
 if(!variant)return <p>Available when the live shop opens.</p>;
 return <div className="stack max-w-sm"><label>Option<select value={id} onChange={event=>{setId(event.target.value);setStatus("");}}>{variants.map(item=><option key={item.id} value={item.id}>{item.name} · {format(item.price)}{item.available<=0?" · Sold out":""}</option>)}</select></label><p>{variant.available>0?"In stock":"Sold out"}</p><Button disabled={variant.available<=0} onClick={()=>{
  const items=parse(read());const found=items.find(item=>item.id===id);
  if((found?.quantity??0)>=Math.min(20,variant.available)){setStatus("Your bag already contains the maximum available quantity.");return;}
  const entry={...variant,name:name+" · "+variant.name,quantity:(found?.quantity??0)+1};
  save([...items.filter(item=>item.id!==id),entry]);setStatus("Added to your bag.");
 }}>Add to bag</Button><p role="status">{status}</p><Link className="under" href="/cart">View bag</Link></div>;
}
function formatter(currency:string){const fmt=new Intl.NumberFormat("en-GB",{style:"currency",currency});return (price:number)=>fmt.format(price/100);}
export function Cart({currency,shipping,account}:{currency:string;shipping:number;account?:{email:string;name:string|null}}){
 const items=parse(useSyncExternalStore(subscribe,read,()=>empty));
 const [status,setStatus]=useState("");
 const {register,handleSubmit,watch,formState:{isSubmitting}}=useForm<{name:string;email:string;fulfilment:"SHIPPING"|"PICKUP";notes:string;address:{line1:string;line2:string;city:string;postcode:string}}>({defaultValues:{fulfilment:"PICKUP",email:account?.email,name:account?.name??""}});
 const delivery=watch("fulfilment")==="SHIPPING";
 const format=formatter(currency);
 const subtotal=items.reduce((sum,item)=>sum+item.price*item.quantity,0);
 if(!items.length)return <p>Your bag is empty. <Link className="under" href="/shop">Browse haircare</Link></p>;
 return <div className="grid gap-8 md:grid-cols-2"><section><h2 className="mb-4 text-3xl">Items</h2><ul className="stack">{items.map(item=><li className="rounded-card border border-black/10 bg-white p-4" key={item.id}><p className="font-semibold">{item.name}</p><p>{format(item.price*item.quantity)}</p><div className="mt-3 flex flex-wrap items-end gap-4"><label>Quantity<select aria-label={"Quantity for "+item.name} value={item.quantity} onChange={event=>save(items.map(row=>row.id===item.id?{...row,quantity:Number(event.target.value)}:row))}>{Array.from({length:Math.min(item.available,20)},(_,i)=><option key={i+1}>{i+1}</option>)}</select></label><button type="button" className="under py-2" onClick={()=>save(items.filter(row=>row.id!==item.id))}>Remove<span className="sr-only"> {item.name}</span></button></div></li>)}</ul></section><form className="stack" onSubmit={handleSubmit(async fields=>{
  setStatus("");
  try{
   const response=await fetch("/api/checkout",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...fields,address:delivery?fields.address:undefined,items:items.map(({id,quantity})=>({id,quantity}))})});
   const data=await response.json();if(!response.ok)throw new Error(data.error);window.location.assign(data.url);
  }catch(error){setStatus(error instanceof Error?error.message:"Checkout is unavailable.");}
 })}><h2 className="text-3xl">Checkout details</h2><label>Name<input required autoComplete="name" maxLength={100} {...register("name")}/></label><label>Email<input required type="email" readOnly={Boolean(account)} autoComplete="email" {...register("email")}/></label><label>Delivery or collection<select {...register("fulfilment")}><option value="PICKUP">Salon collection</option><option value="SHIPPING">Delivery ({format(shipping)})</option></select></label>{delivery&&<><label>Address<input required autoComplete="address-line1" {...register("address.line1")}/></label><label>Address line 2<input autoComplete="address-line2" {...register("address.line2")}/></label><label>Town or city<input required autoComplete="address-level2" {...register("address.city")}/></label><label>Postcode<input required autoComplete="postal-code" {...register("address.postcode")}/></label></>}<label>Order notes<textarea maxLength={500} {...register("notes")}/></label><p className="font-semibold">Total {format(subtotal+(delivery?shipping:0))}</p><Button disabled={isSubmitting}>Continue to secure payment</Button><p role="status">{status}</p></form></div>;
}
