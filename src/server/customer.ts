import type { Prisma } from "@prisma/client";
export async function customerFor(tx:Prisma.TransactionClient, details:{email:string;name?:string;phone?:string;consent?:boolean;source?:string}) {
 const email=details.email.toLowerCase();
 const consentAt=details.consent?new Date():undefined;
 const profile=await tx.customer.upsert({where:{email},create:{email,name:details.name,phone:details.phone,consentAt,source:details.source},update:{consentAt}});
 if(!profile.name&&details.name)await tx.customer.updateMany({where:{id:profile.id,name:null,userId:null},data:{name:details.name}});
 if(!profile.phone&&details.phone)await tx.customer.updateMany({where:{id:profile.id,phone:null,userId:null},data:{phone:details.phone}});
 return profile;
}
