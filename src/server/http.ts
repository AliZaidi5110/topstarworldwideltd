import { createHash } from "node:crypto";
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
import { salon } from "@/lib/salon";
import { db } from "./db";
export class HttpError extends Error {
  constructor(public status:number,message:string){super(message);}
}
export function assertOrigin(request:Request) {
  const origin=request.headers.get("origin");
  const allowed=new Set([new URL(salon.url).origin]);
  if(process.env.VERCEL_PROJECT_PRODUCTION_URL) allowed.add("https://"+process.env.VERCEL_PROJECT_PRODUCTION_URL);
  if(process.env.VERCEL_URL) allowed.add("https://"+process.env.VERCEL_URL);
  if(!origin||!allowed.has(origin)) throw new HttpError(403,"Invalid request origin.");
}
export async function rateLimit(request:Request,scope:string,maximum=15,identifier="") {
  if(!process.env.DATABASE_URL) throw new HttpError(503,"This feature is unavailable in catalogue preview.");
  const address=request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() || "local";
  const key=createHash("sha256").update([scope,address,identifier].join(":")).digest("hex");
  const rows=await db().$queryRaw<{count:number}[]>(Prisma.sql`
    INSERT INTO "RateBucket" ("key","count","resetAt") VALUES (${key},1,NOW()+INTERVAL '10 minutes')
    ON CONFLICT ("key") DO UPDATE SET
      "count"=CASE WHEN "RateBucket"."resetAt"<=NOW() THEN 1 ELSE "RateBucket"."count"+1 END,
      "resetAt"=CASE WHEN "RateBucket"."resetAt"<=NOW() THEN NOW()+INTERVAL '10 minutes' ELSE "RateBucket"."resetAt" END
    RETURNING "count"
  `);
  if(rows[0].count>maximum) throw new HttpError(429,"Please wait before trying again.");
}
export function failure(error:unknown) {
  if(error instanceof HttpError) return Response.json({error:error.message},{status:error.status});
  if(error instanceof ZodError||error instanceof SyntaxError) return Response.json({error:"Check the submitted details."},{status:400});
  if(error instanceof Prisma.PrismaClientKnownRequestError&&(error.code==="P2034"||error.code==="P2002"||error.meta?.code==="23P01"||JSON.stringify(error.meta??{}).includes("appointment_no_overlap"))) return Response.json({error:"Availability changed. Please refresh and try again."},{status:409});
  console.error("Salon request failed",error instanceof Error?error.name:"UnknownError");
  return Response.json({error:"We couldn’t complete the request. Please try again."},{status:500});
}
export async function json(request:Request) {
  if(!request.headers.get("content-type")?.startsWith("application/json")) throw new HttpError(415,"JSON is required.");
  const body=await request.text();
  if(body.length>16000) throw new HttpError(413,"Request too large.");
  return JSON.parse(body) as unknown;
}
