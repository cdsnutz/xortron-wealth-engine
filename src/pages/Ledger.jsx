import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import PageHeader from "@/components/ui-kit/PageHeader";
import EntryForm from "@/components/ledger/EntryForm";
import { Button } from "@/components/ui/button";
import { money } from "@/lib/format";

const KIND_LABEL = { revenue_in: "Revenue", capital_out: "Capital out", loss: "Loss" };

export default function Ledger() {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["ledger-all"] });

  const { data: vectors = [] } = useQuery({
    queryKey: ["vectors", "all"],
    queryFn: async () => (await base44.entities.WealthVector.filter({}, { sort: "-created_date", limit: 120 })).items,
  });

  const { data: entries = [], isLoading } = useQuery({
    queryKey: ["ledger-all"],
    queryFn: async () => (await base44.entities.LedgerEntry.filter({}, { sort: "-created_date", limit: 300 })).items,
  });

  const destroy = async (id) => {
    await base44.entities.LedgerEntry.delete(id);
    refresh();
  };

  const sum = (kind) => entries.filter((e) => e.kind === kind).reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const revenue = sum("revenue_in");
  const out = sum("capital_out");
  const loss = sum("loss");
  const net = revenue - loss;

  const byVector = Object.values(
    entries.reduce((acc, e) => {
      const key = e.vector_id || "unattributed";
      acc[key] = acc[key] || { title: e.vector_title || "Unattributed", net: 0 };
      acc[key].net += (Number(e.amount) || 0) * (e.kind === "revenue_in" ? 1 : -1);
      return acc;
    }, {})
  ).sort((a, b) => b.net - a.net);

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Validate · Capital Accounting"
        title="P&L Ledger"
        subtitle="Booked money only. This is the one page where opinion has no vote."
        actions={<EntryForm vectors={vectors} onCreated={refresh} />}
      />

      <div className="panel grain relative grid grid-cols-2 divide-x divide-y divide-border/60 sm:grid-cols-4 sm:divide-y-0">
        {[
          ["Revenue booked", money(revenue), "text-primary"],
          ["Capital out", money(out), ""],
          ["Losses", money(loss), loss > 0 ? "text-destructive" : ""],
          ["Net profit", money(net - out), net - out >= 0 ? "text-primary" : "text-destructive"],
        ].map(([l, v, tone]) => (
          <div key={l} className="px-5 py-5">
            <div className="label-xs">{l}</div>
            <div className={`num mt-2.5 text-[19px] ${tone}`}>{v}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="panel grain relative overflow-hidden">
          <header className="flex items-center justify-between border-b border-border/60 px-5 py-3.5">
            <span className="label-xs">Book</span>
            <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">{entries.length} entries</span>
          </header>
          {isLoading && <p className="px-5 py-6 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Loading…</p>}
          {!isLoading && entries.length === 0 && (
            <p className="px-5 py-10 text-center text-[13px] text-muted-foreground">No capital has moved yet.</p>
          )}
          {entries.map((e) => (
            <div key={e.id} className="group flex items-center justify-between gap-3 border-b border-border/50 px-5 py-3 last:border-0">
              <div className="min-w-0">
                <div className="truncate text-[12.5px]">{e.memo || KIND_LABEL[e.kind]}</div>
                <div className="mt-1 truncate font-mono text-[8.5px] uppercase tracking-[0.14em] text-muted-foreground">
                  {e.vector_title || "unattributed"} · {KIND_LABEL[e.kind]} · {e.occurred}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className={`num text-[12.5px] ${e.kind === "revenue_in" ? "text-primary" : e.kind === "loss" ? "text-destructive" : "text-foreground/80"}`}>
                  {e.kind === "revenue_in" ? "+" : "−"}{money(e.amount)}
                </span>
                <button onClick={() => destroy(e.id)} className="text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100">
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="panel grain relative overflow-hidden">
          <header className="border-b border-border/60 px-5 py-3.5">
            <span className="label-xs">Contribution by vector</span>
          </header>
          <div className="px-5 py-4">
            {byVector.length === 0 && <p className="py-4 text-[12.5px] text-muted-foreground">Nothing attributed yet.</p>}
            {byVector.map((row) => {
              const max = Math.max(...byVector.map((r) => Math.abs(r.net)), 1);
              return (
                <div key={row.title} className="py-2.5">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="truncate text-[12px]">{row.title}</span>
                    <span className={`num text-[11.5px] ${row.net >= 0 ? "text-primary" : "text-destructive"}`}>{money(row.net)}</span>
                  </div>
                  <div className="mt-2 h-[2px] w-full bg-muted">
                    <div className={row.net >= 0 ? "h-full bg-primary" : "h-full bg-destructive"} style={{ width: `${(Math.abs(row.net) / max) * 100}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}