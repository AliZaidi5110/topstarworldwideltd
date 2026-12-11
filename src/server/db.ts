import { PrismaClient } from "@prisma/client";
const globalDb = globalThis as typeof globalThis & { salonDb?: PrismaClient };
export function db() {
  if (!process.env.DATABASE_URL) throw new Error("Database configuration is missing.");
  if (!process.env.DIRECT_URL && process.env.DATABASE_URL_UNPOOLED) process.env.DIRECT_URL = process.env.DATABASE_URL_UNPOOLED;
  return globalDb.salonDb ??= new PrismaClient();
}
export function preview() {
  return !process.env.DATABASE_URL;
}
