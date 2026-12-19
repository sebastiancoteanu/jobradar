import { cookies, headers } from "next/headers";
import { createClient } from "@supabase/supabase-js";
import { isOwner } from "./access";

export function auth() {
  const { SUPABASE_URL: url, SUPABASE_PUBLISHABLE_KEY: key } = process.env;
  if (
    !url?.startsWith("https://") ||
    !key ||
    !process.env.OWNER_EMAIL ||
    !process.env.DATABASE_URL
  )
    return null;
  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
export async function owner() {
  if (
    process.env.NODE_ENV === "development" &&
    process.env.JOBRADAR_LOCAL === "1" &&
    !process.env.VERCEL &&
    !process.env.DATABASE_URL &&
    (await headers()).get("host") === "127.0.0.1:3188"
  )
    return "local";
  const jwt = (await cookies()).get("__Host-jobradar")?.value;
  const client = auth();
  if (!jwt || !client) return null;
  const { data, error } = await client.auth.getUser(jwt);
  return !error && isOwner(data.user, process.env.OWNER_EMAIL)
    ? data.user!.id
    : null;
}
