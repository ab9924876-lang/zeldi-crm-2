"use client";
import { useState, useTransition } from "react";
import { Play } from "lucide-react";
import { runAutomationsNow } from "@/app/actions";
import type { AutomationReport } from "@/lib/automations";

export function RunAutomations() {
  const [pending, start] = useTransition();
  const [r, setR] = useState<AutomationReport | null>(null);
  return (
    <div className="space-y-2">
      <button className="btn-soft w-full" disabled={pending} onClick={() => start(async () => setR(await runAutomationsNow()))}>
        <Play className="h-4 w-4" />{pending ? "מריצה…" : "הרצת האוטומציות עכשיו"}
      </button>
      {r && (
        <div className="rounded-2xl bg-zeldi-mist p-3 text-sm">
          נשלחו {r.sent.length} הודעות · {r.completed} אירועים סומנו כ&quot;הסתיים&quot;
          {r.errors.length > 0 && <div className="mt-1 text-rose-600">{r.errors.join(" | ")}</div>}
        </div>
      )}
    </div>
  );
}
