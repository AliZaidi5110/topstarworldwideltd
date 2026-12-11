import { adminMutation,adminQuery,adminRows,areas,requireAdmin,type Area } from "@/server/admin";
import { assertOrigin,failure,HttpError,json,rateLimit } from "@/server/http";
type Context={params:Promise<{area:string}>};
async function resolve(context:Context){const {area}=await context.params;if(!areas.includes(area as Area))throw new HttpError(404,"Page not found.");return {area:area as Area,user:await requireAdmin(area as Area)};}
export async function POST(request:Request,context:Context){
 try{assertOrigin(request);const {area,user}=await resolve(context);await rateLimit(request,"admin",100,user.id);await adminMutation(area,user,await json(request));return Response.json({ok:true});}catch(error){return failure(error);}
}
export async function GET(request:Request,context:Context){
 try{
  const {area,user}=await resolve(context);const query=adminQuery(new URL(request.url).searchParams);
  const rows=await adminRows(area,user,{...query,page:1},1000);
  const cell=(value:string)=>'"'+(/^[\s]*[=+@-]|^[\t\r\n]/.test(value)?"'":"")+value.replaceAll('"','""')+'"';
  const csv=["Reference,Name,Details,Status",...rows.slice(0,1000).map(row=>[row.id,row.title,row.detail,row.status].map(cell).join(","))].join("\r\n");
  return new Response(csv,{headers:{"Content-Type":"text/csv; charset=utf-8","Content-Disposition":`attachment; filename="top-star-${area}.csv"`,"Cache-Control":"no-store"}});
 }catch(error){return failure(error);}
}
