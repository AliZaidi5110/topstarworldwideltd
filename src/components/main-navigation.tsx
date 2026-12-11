"use client";
import Link from "next/link";
import { navigation } from "@/lib/navigation";

export function MainNavigation() {
 function closeMenus(container:HTMLElement) {
   container.querySelectorAll<HTMLDetailsElement>("details[open]").forEach(menu=>{menu.open=false;});
 }
 return <nav className="main-navigation" aria-label="Main navigation"
   onClick={event=>{if(event.target instanceof Element&&event.target.closest("a"))closeMenus(event.currentTarget);}}
   onKeyDown={event=>{if(event.key==="Escape"){const active=event.currentTarget.querySelector<HTMLDetailsElement>("details[open]");active?.querySelector("summary")?.focus();closeMenus(event.currentTarget);}}}>
   <div className="desktop-groups">{navigation.map(group=><details name="desktop-navigation" className="nav-group" key={group.name}>
    <summary>{group.name}</summary><ul>{group.items.map(([label,url])=><li key={label}><Link href={url}>{label}</Link></li>)}</ul>
   </details>)}</div>
   <details className="mobile-groups"><summary>Menu</summary><div className="mobile-panel">{navigation.map(group=><details name="mobile-navigation" className="nav-group" key={group.name}>
    <summary>{group.name}</summary><ul>{group.items.map(([label,url])=><li key={label}><Link href={url}>{label}</Link></li>)}</ul>
   </details>)}</div></details>
 </nav>;
}
