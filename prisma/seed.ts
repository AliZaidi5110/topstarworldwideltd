import { PrismaClient } from "@prisma/client";
import { DateTime } from "luxon";
import { articles,photos,salon,sampleProducts,sampleServices } from "../src/lib/salon";
import { hashPassword } from "../src/server/password";
const client=new PrismaClient();
async function main(){
 const adminEmail=process.env.SEED_ADMIN_EMAIL?.toLowerCase();
 const adminPassword=process.env.SEED_ADMIN_PASSWORD;
 if(adminEmail&&adminPassword){
  if(adminPassword.length<16)throw new Error("Use at least 16 characters for the initial admin password.");
  await client.user.upsert({where:{email:adminEmail},create:{email:adminEmail,name:"Salon owner",role:"ADMIN",passwordHash:hashPassword(adminPassword)},update:{}});
 }
 if(process.env.SEED_SAMPLE_DATA!=="true")return;
 const members=await Promise.all([{slug:"maya-reed",name:"Maya Reed",bio:"Stylist specialising in dimensional colour and soft, wearable cuts."},{slug:"leila-morgan",name:"Leila Morgan",bio:"Stylist specialising in event styling, blow-dries and beauty appointments."}].map(item=>client.staff.upsert({where:{slug:item.slug},update:{},create:{...item,hours:{create:[2,3,4,5,6].flatMap(weekday=>[{weekday,startMinute:540,endMinute:780},{weekday,startMinute:810,endMinute:1020}])}}})));
 const menu=[];
 for(const {category,...item} of sampleServices){
  const group=await client.serviceCategory.upsert({where:{name:category},create:{name:category},update:{}});
  menu.push(await client.service.upsert({where:{slug:item.slug},update:{},create:{...item,categoryId:group.id,staff:{create:members.map(member=>({staffId:member.id}))}}}));
 }
 for(const {category,image,price,...item} of sampleProducts){
  const group=await client.productCategory.upsert({where:{name:category},create:{name:category},update:{}});
  await client.product.upsert({where:{slug:item.slug},update:{},create:{...item,images:[image],categoryId:group.id,variants:{create:[{sku:item.slug+"-100",name:"100 ml",price,stock:18},{sku:item.slug+"-200",name:"200 ml",price:price+800,stock:9}]}}});
 }
 for(const article of articles)await client.post.upsert({where:{slug:article.slug},create:{...article,publishedAt:new Date()},update:{}});
 await client.galleryImage.upsert({where:{id:"sample-gallery"},create:{id:"sample-gallery",image:photos.hair,alt:"Hair styling inspiration",published:true},update:{}});
 const customer=await client.customer.upsert({where:{email:"demo-customer@example.invalid"},create:{email:"demo-customer@example.invalid",name:"Demo customer"},update:{}});
 const start=DateTime.now().setZone(salon.timezone).startOf("day").minus({days:7}).set({hour:10});
 const first=menu[0];
 await client.appointment.upsert({where:{id:"sample-appointment"},create:{id:"sample-appointment",staffId:members[0].id,customerId:customer.id,startsAt:start.toJSDate(),endsAt:start.plus({minutes:first.duration}).toJSDate(),status:"COMPLETED",total:first.price,currency:salon.currency,services:{create:[{serviceId:first.id,name:first.name,duration:first.duration,price:first.price}]}},update:{}});
}
main().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>client.$disconnect());
