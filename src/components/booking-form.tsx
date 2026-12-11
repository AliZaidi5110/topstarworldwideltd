"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "./ui/button";
type Service={slug:string;name:string;duration:number;priceLabel:string};
type Slot={start:string;staffId:string;staffName:string};
type Details={name:string;email:string;phone:string;notes:string;consent:boolean};
export function BookingForm({services,staff,timezone,today,preset,account,appointmentId}:{services:Service[];staff:{id:string;name:string}[];timezone:string;today:string;preset?:string;account?:{email:string;name:string|null};appointmentId?:string}) {
 const [selected,setSelected]=useState<string[]>(preset&&services.some(item=>item.slug===preset)?[preset]:appointmentId?services.map(item=>item.slug):[]);
 const [stylist,setStylist]=useState("");
 const [date,setDate]=useState(today);
 const [slots,setSlots]=useState<Slot[]>([]);
 const [choice,setChoice]=useState<Slot>();
 const [message,setMessage]=useState("");
 const [loading,setLoading]=useState(false);
 const {register,handleSubmit,formState:{isSubmitting}}=useForm<Details>({defaultValues:{email:account?.email,name:account?.name??""}});
 function clear(){setSlots([]);setChoice(undefined);setMessage("");}
 async function look(){
   clear();setLoading(true);
   const query=new URLSearchParams({date});
   selected.forEach(slug=>query.append("service",slug));
   if(stylist)query.set("staff",stylist);
   try{
     const response=await fetch("/api/availability?"+query);
     const data=await response.json();
     if(!response.ok) throw new Error(data.error);
     setSlots(data.slots);
     if(!data.slots.length)setMessage("No matching times. Try a different date or any available stylist.");
   }catch(error){setMessage(error instanceof Error?error.message:"Couldn’t load available slots.");}
   finally{setLoading(false);}
 }
 async function book(fields:Details){
   if(!choice)return;
   setMessage("");
   try{
     const response=await fetch(appointmentId?"/api/bookings/"+appointmentId:"/api/bookings",{method:appointmentId?"PATCH":"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...fields,date,services:selected,...choice,action:appointmentId?"reschedule":undefined})});
     const data=await response.json();
     if(!response.ok) throw new Error(data.error);
     window.location.assign(appointmentId?"/account":data.url);
   }catch(error){setMessage(error instanceof Error?error.message:"Couldn’t save the appointment.");}
 }
 const clock=new Intl.DateTimeFormat("en-GB",{hour:"2-digit",minute:"2-digit",timeZone:timezone,timeZoneName:"short"});
 return <div className="max-w-2xl stack">
 <fieldset className="stack rounded-card border border-black/15 bg-white p-5" disabled={loading||isSubmitting}><legend className="font-semibold">1. Select services</legend>{services.map(item=><label key={item.slug} className="flex gap-3"><input type="checkbox" checked={selected.includes(item.slug)} disabled={Boolean(appointmentId)} onChange={event=>{if(event.target.checked&&selected.length===4){setMessage("Choose up to four services.");return;}clear();setSelected(event.target.checked?[...selected,item.slug]:selected.filter(slug=>slug!==item.slug));}}/>{item.name} · {item.duration} min · {item.priceLabel}</label>)}</fieldset>
 <fieldset disabled={loading||isSubmitting} className="grid gap-4 rounded-card border border-black/15 bg-white p-5 sm:grid-cols-2"><legend className="font-semibold">2. Find a time</legend><label>Stylist<select value={stylist} onChange={event=>{clear();setStylist(event.target.value);}}><option value="">Any available stylist</option>{staff.map(member=><option key={member.id} value={member.id}>{member.name}</option>)}</select></label><label>Date<input type="date" min={today} value={date} onChange={event=>{clear();setDate(event.target.value);}}/></label><Button type="button" disabled={!selected.length||!date||loading} onClick={look}>{loading?"Checking…":"Find available times"}</Button></fieldset>
 {slots.length>0&&<fieldset className="stack rounded-card border border-black/15 bg-white p-5" disabled={isSubmitting}><legend className="font-semibold">3. Choose an appointment</legend><div className="grid gap-3 sm:grid-cols-2">{slots.map(slot=><label className="flex items-center gap-2" key={slot.staffId+slot.start}><input type="radio" name="slot" checked={choice?.start===slot.start&&choice.staffId===slot.staffId} onChange={()=>setChoice(slot)}/>{clock.format(new Date(slot.start))} · {slot.staffName}</label>)}</div></fieldset>}
 {choice&&<form className="stack rounded-card border border-black/15 bg-white p-5" onSubmit={handleSubmit(book)}>{!appointmentId&&<><h2 className="text-2xl">4. Your details</h2><label>Name<input required maxLength={100} autoComplete="name" {...register("name")}/></label><label>Email<input type="email" required readOnly={Boolean(account)} autoComplete="email" {...register("email")}/></label><label>Phone<input type="tel" required maxLength={36} autoComplete="tel" {...register("phone")}/></label><label>Appointment notes<textarea maxLength={500} {...register("notes")}/></label><label className="flex items-center gap-2"><input type="checkbox" {...register("consent")}/> Email me salon news and offers</label></>}<Button disabled={isSubmitting}>{appointmentId?"Confirm new appointment time":"Continue booking"}</Button></form>}
 <p role="status">{message}</p></div>;
}
