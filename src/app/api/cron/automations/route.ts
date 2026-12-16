import { NextResponse } from "next/server";
import { runAutomations } from "@/lib/automations";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** נקודת קצה ל-Cron: GET/POST /api/cron/automations  עם  Authorization: Bearer <CRON_SECRET>  (או ?key=) */
async function handler(req: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get("authorization");
  const key = new URL(req.url).searchParams.get("key");
  if (!secret || (auth !== `Bearer ${secret}` && key !== secret)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const report = await runAutomations();
  return NextResponse.json(report);
}

export { handler as GET, handler as POST };
