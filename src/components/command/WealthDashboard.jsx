import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Radio } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { money } from "@/lib/format";

const tone = (s) =>
  s === "Scaling" ? "text-primary" : s === "Killed" ? "text-destructive" : s === "Executing" ? "text-foreground" : "text-muted-foreground";

export default function WealthDashboard() {
  const queryClient = useQueryClient();

  const { data: rows = [], isLoading } = useQuery({
    queryKey: ["wealth-manifest"],
    queryFn: async () => (await base44.entities.WealthManifest.filter({}, { sort: "-profit", limit: 60 })).items,
  });

  useEffect(
    () =>
      base44.entities.WealthManifest.subscribe(() =>
        queryClient.invalidateQueries({ queryKey: ["wealth-manifest"] })
      ),
    [queryClient]
  );

  const total = rows.reduce((s, r) => s + (Number(r.profit) || 0), 0);
  const hourly = rows.reduce((s, r) => s + (Number(r.hourly_profit) || 0), 0);
  const last = rows.map((r) => r.captured_at).filter(Boolean).sort().pop();

  return (
    <div className="panel grain relative overflow-hidden">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 px-5 py-3.5">
        <div className="flex items-center gap-2">
          <Radio className="h-3.5 w-3.5 text-primary" strokeWidth={1.6} />
          <span className="label-xs">Wealth Dashboard</span>
        </div>
        <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
          {last ? `Manifest ${new Date(last).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} · hourly` : "Hourly manifest · :00"}
        </span>
      </header>

      <div className="grid grid-cols-2 divide-x divide-border/60 border-b border-border/60">
        <div className="px-5 py-4">
          <div className="label-xs">Total agent profit</div>
          <div className={`num mt-2 text-[22px] ${total >= 0 ? "text-signal" : "text-destructive"}`}>{money(total)}</div>
        </div>
        <div className="px-5 py-4">
          <div className="label-xs">Last hour</div>
          <div className={`num mt-2 text-[22px] ${hourly >= 0 ? "text-primary" : "text-destructive"}`}>
            {hourly > 0 ? "+" : ""}
            {money(hourly)}
          </div>
        </div>
      </div>

      {isLoading && (
        <p className="px-5 py-6 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Reading manifest…</p>
      )}

      {!isLoading && rows.length === 0 && (
        <p className="px-5 py-8 text-center text-[12.5px] leading-relaxed text-muted-foreground">
          No manifest pushed yet. The engine writes one JSON row per vector at the top of every hour.
        </p>
      )}

      {rows.map((r) => (
        <div key={r.id} className="grid grid-cols-[1fr_auto] items-center gap-3 border-b border-border/50 px-5 py-3 last:border-0">
          <div className="min-w-0">
            <div className="truncate text-[12.5px]">{r.vector}</div>
            <div className={`mt-1 font-mono text-[8.5px] uppercase tracking-[0.16em] ${tone(r.status)}`}>{r.status}</div>
          </div>
          <div className="text-right">
            <div className={`num text-[12.5px] ${(Number(r.profit) || 0) >= 0 ? "text-primary" : "text-destructive"}`}>
              {money(r.profit)}
            </div>
            <div className="mt-1 font-mono text-[8.5px] uppercase tracking-[0.14em] text-muted-foreground">
              {(Number(r.hourly_profit) || 0) > 0 ? "+" : ""}
              {money(r.hourly_profit)} / hr
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}