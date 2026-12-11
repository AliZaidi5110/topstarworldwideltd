import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser, signOut } from "@/auth";
import { Button } from "@/components/ui/button";
import { metadata as pageMetadata } from "@/lib/seo";
import { salon } from "@/lib/salon";

export const metadata = pageMetadata("Admin portal | " + salon.name, "Manage the studio and online shop.", "/admin", true);

const shopLinks = [
  { label: "Products & categories", href: "/admin/products" },
  { label: "Orders", href: "/admin/orders" },
  { label: "Customers", href: "/admin/customers" },
];

const salonLinks = [
  { label: "Appointments", href: "/admin/appointments" },
  { label: "Services", href: "/admin/services" },
  { label: "Staff", href: "/admin/staff" },
  { label: "Content", href: "/admin/content" },
  { label: "Settings", href: "/admin/settings" },
];

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await currentUser();
  if (!user) redirect("/admin-login");
  if (user.role === "CUSTOMER" || (user.role === "STAFF" && !user.staff)) redirect("/account");

  const links = user.role === "ADMIN" ? [...shopLinks, ...salonLinks] : [salonLinks[0]];
  return <div className="min-h-screen bg-paper">
    <header className="bg-ink text-paper">
      <div className="wrap flex flex-wrap items-center justify-between gap-4 py-4">
        <Link className="brand text-2xl" href="/admin">{salon.name}</Link>
        <div className="flex items-center gap-4 text-sm">
          <Link className="underline" href={user.role === "ADMIN" ? "/shop" : "/"}>View storefront</Link>
          <form action={async () => { "use server"; await signOut({ redirectTo: "/admin-login" }); }}>
            <Button type="submit">Sign out</Button>
          </form>
        </div>
      </div>
    </header>
    <div className="wrap grid gap-8 py-8 lg:grid-cols-[13rem_minmax(0,1fr)]">
      <nav className="rounded-card border border-black/15 bg-white p-4 self-start" aria-label="Admin portal">
        <p className="mb-3 font-semibold">{user.role === "ADMIN" ? "Admin portal" : "Staff portal"}</p>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 lg:flex-col">
          <li><Link className="block py-2 hover:underline" href="/admin">Overview</Link></li>
          {links.map(({ label, href }) => <li key={href}><Link className="block py-2 hover:underline" href={href}>{label}</Link></li>)}
        </ul>
      </nav>
      <div className="min-w-0">{children}</div>
    </div>
  </div>;
}
