import { query } from "@/lib/db";

// Called once a day by the Vercel cron in vercel.json. A free Supabase database pauses
// after about a week without activity, which takes the whole app down; this small query
// counts as activity and keeps it awake. Returns nothing private.
export async function GET() {
  try {
    await query("SELECT 1");
    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ ok: false }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
