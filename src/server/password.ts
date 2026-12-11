import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
export function hashPassword(password:string) {
  const salt=randomBytes(16).toString("hex");
  return salt+":"+scryptSync(password,salt,64).toString("hex");
}
export function verifyPassword(password:string,value:string) {
  const [salt,key]=value.split(":");
  if(!salt||!key||!/^[a-f0-9]{128}$/.test(key)) return false;
  return timingSafeEqual(Buffer.from(key,"hex"),scryptSync(password,salt,64));
}
