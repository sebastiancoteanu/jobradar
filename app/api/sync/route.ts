import { withDatabase } from "../../../lib/dashboard";
import { sync } from "../../../ashby";
export async function GET(req: Request) {
  if (
    !process.env.CRON_SECRET ||
    !process.env.DATABASE_URL ||
    req.headers.get("authorization") !== "Bearer " + process.env.CRON_SECRET
  )
    return new Response(null, { status: 401 });
  try {
    return Response.json(await withDatabase((db) => sync(db)));
  } catch {
    return new Response(null, { status: 502 });
  }
}
