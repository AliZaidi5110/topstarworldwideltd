import Link from "next/link";
import { notFound } from "next/navigation";
import { PageIntro } from "@/components/structure";
import { Button } from "@/components/ui/button";
import { topics } from "@/lib/navigation";
export default async function Topic({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;
 if(!Object.hasOwn(topics,slug))notFound();
 const {title,text,link}=topics[slug];
 return <div className="wrap min-h-80 py-14"><PageIntro title={title} description={text}/><Button asChild><Link href={link[1]}>{link[0]}</Link></Button></div>;
}
