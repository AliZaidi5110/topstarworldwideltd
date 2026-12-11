"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "./ui/button";
type Fields = { name?: string; email:string; message?:string; consent:boolean };
export function LeadForm({ kind }: {kind:"CONTACT"|"NEWSLETTER"|"BOOKING_DROPOFF"}) {
  const { register, handleSubmit, reset, formState:{isSubmitting} } = useForm<Fields>();
  const [message,setMessage] = useState("");
  return <form className="stack max-w-lg" onSubmit={handleSubmit(async (fields)=>{
    setMessage("");
    try {
      const response = await fetch("/api/leads",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...fields,kind})});
      if(!response.ok) throw new Error();
      setMessage(kind==="CONTACT"?"Your message has been received.":kind==="NEWSLETTER"?"You’re subscribed.":"We’ve saved your request for help booking.");
      reset();
    } catch { setMessage("We couldn’t save your request. Please try again later."); }
  })}>
    {kind==="CONTACT" && <label>Name<input autoComplete="name" maxLength={100} required {...register("name")} /></label>}
    <label>Email address<input type="email" autoComplete="email" maxLength={254} required {...register("email")} /></label>
    {kind==="CONTACT" && <label>How can we help?<textarea rows={5} maxLength={2000} required {...register("message")} /></label>}
    <label className="flex items-center gap-2"><input type="checkbox" required={kind!=="CONTACT"} {...register("consent")} /> {kind==="BOOKING_DROPOFF"?"Contact me about finishing this booking":"Email me salon news and offers"}</label>
    <Button disabled={isSubmitting}>{kind==="CONTACT"?"Send message":kind==="NEWSLETTER"?"Subscribe":"Request booking help"}</Button><p role="status">{message}</p>
  </form>;
}
