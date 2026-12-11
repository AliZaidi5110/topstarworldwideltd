import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";
import { db } from "@/server/db";
import { rateLimit } from "@/server/http";
import { verifyPassword } from "@/server/password";
import type { Role } from "@prisma/client";
declare module "next-auth" { interface User { role?: Role } }
declare module "next-auth/jwt" { interface JWT { role?: Role } }
export const { handlers,auth,signIn,signOut }=NextAuth({
  pages:{signIn:"/sign-in"},
  session:{strategy:"jwt",maxAge:60*60*12},
  providers:[Credentials({
    credentials:{email:{type:"email"},password:{type:"password"}},
    async authorize(values,request){
      const data=z.object({email:z.email().max(254),password:z.string().min(10).max(128)}).safeParse(values);
      if(!data.success) return null;
      const email=data.data.email.toLowerCase();
      await rateLimit(request,"auth",30);
      await rateLimit(request,"auth-email",8,email);
      const user=await db().user.findUnique({where:{email}});
      const hash=user?.passwordHash??("00000000000000000000000000000000:"+ "0".repeat(128));
      const valid=verifyPassword(data.data.password,hash);
      return user&&valid?{id:user.id,email:user.email,name:user.name,role:user.role}:null;
    },
  })],
  callbacks:{
    jwt({token,user}){if(user)token.role=user.role;return token;},
  },
});
export async function currentUser() {
  if(!process.env.AUTH_SECRET||!process.env.DATABASE_URL) return null;
  const session=await auth();
  if(!session?.user?.email) return null;
  return db().user.findUnique({where:{email:session.user.email},select:{id:true,email:true,name:true,role:true,customer:{select:{id:true}},staff:{select:{id:true}}}});
}
