"use client";
import { useEffect, useState } from "react";
import Script from "next/script";
import { Button } from "./ui/button";
const key="top-star-consent-v1";
type Choice="essential"|"optional";
export function Consent({banner=false,analyticsId,metaPixel}:{banner?:boolean;analyticsId?:string;metaPixel?:string}) {
 const [choice,setChoice]=useState<Choice|null>(null);
 const [ready,setReady]=useState(false);
 useEffect(()=>{
   const read=()=>{const value=localStorage.getItem(key);setChoice(value==="essential"||value==="optional"?value:null);setReady(true);};
   read();window.addEventListener(key,read);return ()=>window.removeEventListener(key,read);
 },[]);
 function save(value:Choice) {
   localStorage.setItem(key,value);
   window.dispatchEvent(new Event(key));
   if(choice==="optional"&&value==="essential") window.location.reload();
 }
 if(!ready) return null;
 if(banner&&choice==="optional") return <>{analyticsId&&/^G-[A-Z0-9]+$/.test(analyticsId)&&<><Script src={"https://www.googletagmanager.com/gtag/js?id="+analyticsId}/><Script id="ga-config">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config',${JSON.stringify(analyticsId)});`}</Script></>}{metaPixel&&/^\d+$/.test(metaPixel)&&<Script id="meta-pixel">{`window.fbq=window.fbq||function(){(window.fbq.queue=window.fbq.queue||[]).push(arguments)};var pixel=document.createElement('script');pixel.async=true;pixel.src='https://connect.facebook.net/en_US/fbevents.js';document.head.appendChild(pixel);fbq('init',${JSON.stringify(metaPixel)});fbq('track','PageView');`}</Script>}</>;
 if(banner&&choice) return null;
 return <aside aria-label="Cookie preferences" className={banner?"fixed bottom-4 left-4 z-30 max-w-sm rounded-card bg-white p-5 shadow-card":"max-w-xl rounded-card bg-white p-6"}><p className="mb-4">Essential storage keeps sign-in and your bag working. Optional analytics and marketing load only with your permission.</p><div className="flex flex-wrap gap-2"><Button onClick={()=>save("essential")} variant="outline">Essential only</Button><Button onClick={()=>save("optional")}>Allow optional</Button></div>{!banner&&choice&&<p className="mt-3" role="status">Current preference: {choice}.</p>}</aside>;
}
