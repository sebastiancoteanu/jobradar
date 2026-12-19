"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { owner, auth } from "../lib/session";
import { isOwner } from "../lib/access";
import { withDatabase } from "../lib/dashboard";
export async function login(form: FormData) {
  const client = auth();
  const email = String(form.get("email")).trim().toLowerCase();
  if (!client || email !== process.env.OWNER_EMAIL?.trim().toLowerCase())
    redirect("/?error=1");
  const { data } = await client.auth.signInWithPassword({
    email,
    password: String(form.get("password")),
  });
  if (!data.session || !isOwner(data.user, process.env.OWNER_EMAIL))
    redirect("/?error=1");
  (await cookies()).set("__Host-jobradar", data.session.access_token, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: data.session.expires_in,
  });
  redirect("/");
}
export async function logout() {
  (await cookies()).delete("__Host-jobradar");
  redirect("/");
}
export async function favorite(url: string, save: boolean) {
  const uid = await owner();
  if (
    !uid ||
    typeof url !== "string" ||
    typeof save !== "boolean" ||
    url.length > 300
  )
    return false;
  return withDatabase(async (db) => {
    await db.query(
      save
        ? "INSERT INTO favorites(owner_id,url) VALUES($1,$2) ON CONFLICT DO NOTHING"
        : "DELETE FROM favorites WHERE owner_id=$1 AND url=$2",
      [uid, url],
    );
    return true;
  });
}
