import Radar from "../components/Radar";
import { dashboard } from "../lib/dashboard";
import { owner, auth } from "../lib/session";
import { login, logout, favorite } from "./actions";
export const dynamic = "force-dynamic";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const uid = await owner();
  if (!uid)
    return (
      <main className="jr blank max-w-md mx-auto mt-24">
        <h1>JobRadar</h1>
        {auth() ? (
          <form action={login} className="grid gap-4">
            <label>
              Email
              <input
                className="block border p-2"
                name="email"
                type="email"
                required
              />
            </label>
            <label>
              Parolă
              <input
                className="block border p-2"
                name="password"
                type="password"
                required
              />
            </label>
            {(await searchParams).error && <p>Autentificare nereușită.</p>}
            <button className="bg-emerald-800 text-white p-3 rounded-lg">
              Autentificare
            </button>
          </form>
        ) : (
          <p>Acces privat · Configurare incompletă</p>
        )}
      </main>
    );
  return (
    <Radar
      {...await dashboard(uid)}
      save={favorite}
      signout={uid === "local" ? undefined : logout}
    />
  );
}
