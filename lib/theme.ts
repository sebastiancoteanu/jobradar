import { cookies } from "next/headers";

export async function preferredTheme() {
  const value = (await cookies()).get("jobradar-theme")?.value;
  return value === "dark" || value === "light" ? value : "system";
}
