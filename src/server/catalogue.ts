import { articles, hairGallery, photos, sampleProducts, sampleServices } from "@/lib/salon";
import { db, preview } from "./db";
import { connection } from "next/server";
export async function services() {
  if(preview()) return sampleServices;
  await connection();
  const rows = await db().service.findMany({where:{active:true},include:{category:true},orderBy:{name:"asc"}});
  return rows.map(row=>({...row,category:row.category.name}));
}
export async function products() {
  if(preview()) return sampleProducts.map(item=>({...item,images:[item.image],variants:[] as {id:string;name:string;price:number;available:number}[]}));
  await connection();
  const rows = await db().product.findMany({where:{active:true,variants:{some:{active:true}}},include:{category:true,variants:{where:{active:true},orderBy:{price:"asc"}}},orderBy:{name:"asc"}});
  return rows.map(row=>({...row,category:row.category.name,image:row.images[0]??photos.care,price:row.variants[0].price,variants:row.variants.map(({id,name,price,stock,reserved})=>({id,name,price,available:stock-reserved}))}));
}
export async function posts() {
  if(preview()) return articles.map(article=>({...article,publishedAt:null,updatedAt:null}));
  await connection();
  return db().post.findMany({where:{publishedAt:{lte:new Date()}},orderBy:{publishedAt:"desc"}});
}
export async function stylists() {
  if(preview()) return [];
  await connection();
  return db().staff.findMany({where:{active:true},select:{id:true,name:true,bio:true,image:true}});
}
export async function gallery() {
  if(preview()) return hairGallery;
  await connection();
  const published=await db().galleryImage.findMany({where:{published:true}});
  return [...hairGallery,...published.filter(item=>!hairGallery.some(photo=>photo.image===item.image))];
}
export async function content() {
  const defaults = { headline:"",intro:"",testimonials:[] as {name:string;quote:string}[],rating:undefined as object|undefined,hoursSpecification:undefined as object[]|undefined };
  if(preview()) return defaults;
  await connection();
  const [settings,testimonials] = await Promise.all([db().setting.findMany({where:{key:{in:["headline","intro","rating","hoursSpecification"]}}}),db().testimonial.findMany({where:{published:true},take:6,select:{name:true,quote:true}})]);
  const values = Object.fromEntries(settings.map(item=>[item.key,item.value]));
  return {...defaults,testimonials,headline:typeof values.headline==="string"?values.headline:"",intro:typeof values.intro==="string"?values.intro:"",rating:values.rating&&typeof values.rating==="object"&&!Array.isArray(values.rating)?values.rating:undefined,hoursSpecification:Array.isArray(values.hoursSpecification)?values.hoursSpecification.filter((item):item is object=>item!==null&&typeof item==="object"):undefined};
}
