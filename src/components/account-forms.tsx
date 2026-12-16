"use client";
import { signIn } from "next-auth/react";
import { Eye, EyeOff } from "lucide-react";
import { useId, useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "./ui/button";
export function AccountForm({mode,url,token}:{mode:"sign-in"|"register"|"activate";url?:string;token?:string}){
 const {register,handleSubmit,formState:{isSubmitting}}=useForm<{name:string;email:string;password:string}>();
 const [status,setStatus]=useState("");
 const [showPassword,setShowPassword]=useState(false);
 const passwordId=useId();
 return <form className="stack max-w-md" onSubmit={handleSubmit(async fields=>{
  setStatus("");
  try{
   if(mode==="sign-in"){
    const result=await signIn("credentials",{redirect:false,email:fields.email,password:fields.password,redirectTo:url||"/account"});
    if(!result?.ok||result.error)throw new Error("Sign-in failed. Check your details or try again later.");
    window.location.assign(url||"/account");return;
   }
   const response=await fetch("/api/register",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(mode==="activate"?{name:fields.name,password:fields.password,token}:{email:fields.email})});
   const data=await response.json();if(!response.ok)throw new Error(data.error);
   if(mode==="activate")window.location.assign("/sign-in");
   else setStatus("If your address can be registered, we’ll email you a confirmation link.");
  }catch(error){setStatus(error instanceof Error?error.message:"Please try again.");}
 })}>{mode==="activate"?<label>Your name<input required autoComplete="name" {...register("name")}/></label>:<label>Email address<input required type="email" autoComplete="email" {...register("email")}/></label>}{mode!=="register"&&<div className="grid gap-1">
  <label htmlFor={passwordId}>Password</label>
  <div className="relative">
    <input id={passwordId} className="w-full !pr-12" required minLength={10} maxLength={128} type={showPassword ? "text" : "password"} autoComplete={mode==="activate"?"new-password":"current-password"} {...register("password")} />
    <button type="button" className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-md text-ink hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-offset-[-3px]" aria-controls={passwordId} aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(visible => !visible)}>
      {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
    </button>
  </div>
 </div>}<Button disabled={isSubmitting}>{mode==="sign-in"?"Sign in":mode==="activate"?"Create account":"Send confirmation link"}</Button><p role="status">{status}</p></form>;
}
export function CancelBooking({id}:{id:string}){
 const [status,setStatus]=useState("");
 const [pending,setPending]=useState(false);
 return <div><Button type="button" variant="outline" disabled={pending} onClick={async()=>{
  if(!window.confirm("Cancel this appointment?"))return;
  setPending(true);setStatus("");
  try{
   const response=await fetch("/api/bookings/"+id,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"cancel"})});
   if(!response.ok)throw new Error((await response.json()).error);window.location.reload();
  }catch(error){setStatus(error instanceof Error?error.message:"The appointment could not be cancelled.");setPending(false);}
 }}>Cancel appointment</Button><p role="status">{status}</p></div>;
}
