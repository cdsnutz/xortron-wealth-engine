import { useQuery } from "@tanstack/react-query";
import { Radar, ShieldAlert } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { money } from "@/lib/format";

export default function PendingMvpQueue() {
  const { data: queue = [], isLoading } = useQuery({
    queryKey: ["mvp-queue"],
    queryFn: async () =>
      (await base44.entities.PotentialOpportunity.filter({ status: "pending_mvp" }, { sort: "-ev_score", limit: 6 })).items,
  });

  const { data: blocked = [] } = useQuery({
    queryKey: ["mvp-blocked"],
    queryFn: async () =>
      (await base44.entities.PotentialOpportunity.filter({ status: "patent_blocked" }, { sort: "-created_date", limit: 5 })).items,
  });

  return (
    <section className="panel grain relative overflow-hidden">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 px-5 py-3.5">
        <div className="flex items-center gap-2">
          <Radar className="h-3.5 w-3.5 text-primary" strokeWidth={1.6} />
          <span className="label-xs">Pending MVP Queue</span>
        </div>
        <span className="font-mono text-[8.5px] uppercase tracking-[0.16em] text-muted-foreground">
          Pain Mine · {queue.length} validated
        </span>
      </header>

      {isLoading && (
        <p className="px-5 py-8 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Mining…</p>
      )}

      {!isLoading && queue.length === 0 && (
        <div className="px-5 py-10">
          <div className="display-xl text-[22px]">Queue empty.</div>
          <p className="mt-2 max-w-md text-[12.5px] leading-relaxed text-muted-foreground">
            No validated gap has cleared the patent cross-reference yet. The engine sweeps Reddit, Google Play and the App
            Store daily at 05:00 UTC.
          </p>
        </div>
      )}

      <div className="divide-y divide-border/50">
        {queue.map((o) => (
          <div key={o.id} className="grid gap-2 px-5 py-4 sm:grid-cols-[1fr_auto] sm:items-center">
            <div className="min-w-0">
              <div className="num truncate text-[13px]">{o.title}</div>
              <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-muted-foreground">{o.pain_summary}</p>
              <div className="mt-2 flex flex-wrap gap-3 font-mono text-[8.5px] uppercase tracking-[0.14em] text-muted-foreground">
                <span>{o.mention_count || 1} mentions</span>
                <span>base {(o.user_base_estimate || 0).toLocaleString()}</span>
                <span>p {(o.probability || 0).toFixed(0)}%</span>
                <span className={o.verdict === "go" ? "text-primary" : ""}>{o.verdict}</span>
              </div>
            </div>
            <div className="text-right">
              <div className="font-mono text-[8px] uppercase tracking-[0.16em] text-muted-foreground">EV / MO</div>
              <div className={`num text-[14px] ${o.ev_score > 0 ? "text-signal" : "text-destructive"}`}>
                {money(o.ev_score, { compact: true })}
              </div>
            </div>
          </div>
        ))}
      </div>

      {blocked.length > 0 && (
        <div className="flex items-start gap-2.5 border-t border-destructive/25 bg-destructive/[0.04] px-5 py-3">
          <ShieldAlert className="mt-[1px] h-3.5 w-3.5 shrink-0 text-destructive" strokeWidth={1.6} />
          <p className="text-[11.5px] leading-relaxed text-muted-foreground">
            <span className="text-foreground">{blocked.length} gap{blocked.length === 1 ? "" : "s"} patent-blocked</span> —{" "}
            {blocked.map((b) => b.patent_match).filter(Boolean).slice(0, 2).join(" · ")}
          </p>
        </div>
      )}
    </section>
  );
}