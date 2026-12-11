import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/auth";
import { AccountForm } from "@/components/account-forms";
import { metadata as pageMetadata } from "@/lib/seo";
import { salon } from "@/lib/salon";

export const metadata = pageMetadata("Admin sign-in | " + salon.name, "Sign in to the studio admin portal.", "/admin-login", true);

export default async function AdminLogin() {
  const configured = Boolean(process.env.DATABASE_URL && process.env.AUTH_SECRET);
  if (configured) {
    const user = await currentUser();
    if (user?.role === "ADMIN" || (user?.role === "STAFF" && user.staff)) redirect("/admin");
  }

  return <div className="wrap flex min-h-screen items-center justify-center py-12">
    <section className="w-full max-w-lg rounded-card border border-black/15 bg-white p-6 shadow-card sm:p-10">
      <p className="brand mb-2 text-2xl">{salon.name}</p>
      <h1 className="mb-6 text-4xl">Admin sign-in</h1>
      {configured
        ? <AccountForm mode="sign-in" url="/admin" />
        : <p className="mb-6">The admin portal is awaiting production database and sign-in setup.</p>}
      <Link className="under" href="/shop">Back to the shop</Link>
    </section>
  </div>;
}
