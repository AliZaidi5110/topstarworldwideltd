"use client";
import { useState } from "react";
import { Button } from "./ui/button";
export function AdminEditor({area,recordId,action="save",initial,label,compact=false}:{area:string;recordId?:string;action?:string;initial?:Record<string,unknown>;label:string;compact?:boolean}){
 const [result,setResult]=useState("");
 const [pending,setPending]=useState(false);
 return <details className={compact?"":"rounded-card border border-black/15 bg-white p-4"}><summary className="cursor-pointer font-semibold">{label}</summary><form className="mt-3 stack" onSubmit={async event=>{
  event.preventDefault();setResult("");setPending(true);
  try{
   const raw=new FormData(event.currentTarget).get("details");
   const data=typeof raw==="string"?JSON.parse(raw):initial;
   const response=await fetch("/api/admin/"+area,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({recordId,action,data})});
   if(!response.ok)throw new Error((await response.json()).error);
   window.location.reload();
  }catch(error){setResult(error instanceof Error?error.message:"Unable to save changes.");setPending(false);}
 }}>{!["archive","cancel","complete"].includes(action)&&<label>Record fields (JSON)<textarea name="details" className="max-w-full font-mono text-xs" spellCheck={false} rows={10} required defaultValue={JSON.stringify(initial??{},null,2)}/></label>}<Button disabled={pending}>{label}</Button><p role="status">{result}</p></form></details>;
}
