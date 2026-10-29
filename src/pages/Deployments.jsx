import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import PageHeader from "@/components/ui-kit/PageHeader";
import DeploymentForm from "@/components/deployments/DeploymentForm";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { money } from "@/lib/format";

const STATUSES = ["queued", "live", "paused", "killed"];
const tone = (s) => (s === "live" ? "text-primary" : s === "killed" ? "text-destructive" : "text-muted-foreground");

export default function Deployments() {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["deployments-all"] });

  const { data: vectors = [] } = useQuery({
    queryKey: ["vectors", "all"],
    queryFn: async () => (await base44.entities.WealthVector.filter({}, { sort: "-created_date", limit: 120 })).items,
  });

  const { data: deployments = [], isLoading } = useQuery({
    queryKey: ["deployments-all"],
    queryFn: async () => (await base44.entities.Deployment.filter({}, { sort: "-created_date", limit: 120 })).items,
  });

  const setStatus = async (id, status) => {
    await base44.entities.Deployment.update(id, { status });
    refresh();
  };

  const destroy = async (id) => {
    if (!window.confirm("Terminate this asset record?")) return;
    await base44.entities.Deployment.delete(id);
    refresh();
  };

  const live = deployments.filter((d) => d.status === "live");
  const capital = deployments.filter((d) => d.status !== "killed").reduce((s, d) => s + (Number(d.capital_deployed) || 0), 0);

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Execute · Asset Layer"
        title="Deployments"
        subtitle="Bots, scrapers, and bridges running the vectors. Every asset carries a stop-loss so a bad thesis cannot eat the book."
        actions={<DeploymentForm vectors={vectors} onCreated={refresh} />}
      />

      <div className="grid grid-cols-3 divide-x divide-border/60 border-y border-border/60">
        {[
          ["Live assets", String(live.length).padStart(2, "0")],
          ["Capital committed", money(capital)],
          ["Median stop-loss", money(
            deployments.length
              ? [...deployments].sort((a, b) => (a.stop_loss || 0) - (b.stop_loss || 0))[Math.floor(deployments.length / 2)].stop_loss
              : 0
          )],
        ].map(([l, v]) => (
          <div key={l} className="px-4 py-4 first:pl-0">
            <div className="label-xs">{l}</div>
            <div className="num mt-2 text-xl">{v}</div>
          </div>
        ))}
      </div>

      {isLoading && <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Reading asset layer…</p>}

      {!isLoading && deployments.length === 0 && (
        <div className="panel px-6 py-16 text-center">
          <div className="display-xl text-[26px]">Nothing deployed.</div>
          <p className="mx-auto mt-3 max-w-sm text-[13px] leading-relaxed text-muted-foreground">
            Commit capital only after a vector clears the gate.
          </p>
        </div>
      )}

      <div className="panel grain relative overflow-hidden">
        {deployments.map((d) => (
          <div key={d.id} className="grid grid-cols-1 gap-3 border-b border-border/50 px-5 py-4 last:border-0 sm:grid-cols-[1.5fr_1fr_0.8fr_0.8fr_auto] sm:items-center">
            <div className="min-w-0">
              <div className="num truncate text-[13px]">{d.name}</div>
              <div className="mt-1 truncate font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">{d.vector_title || "unbound"}</div>
            </div>
            <div className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">{d.kind.replace("_", " ")}</div>
            <div>
              <div className="font-mono text-[8.5px] uppercase tracking-[0.14em] text-muted-foreground">Capital</div>
              <div className="num text-[12px]">{money(d.capital_deployed, { compact: true })}</div>
            </div>
            <div>
              <div className="font-mono text-[8.5px] uppercase tracking-[0.14em] text-muted-foreground">Stop</div>
              <div className="num text-[12px]">{d.stop_loss ? money(d.stop_loss, { compact: true }) : "—"}</div>
            </div>
            <div className="flex items-center gap-2 sm:justify-end">
              <Select value={d.status} onValueChange={(v) => setStatus(d.id, v)}>
                <SelectTrigger className={`h-8 w-[104px] rounded-none border-border font-mono text-[9px] uppercase tracking-[0.14em] ${tone(d.status)}`}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUSES.map((s) => <SelectItem key={s} value={s} className="font-mono text-[10px] uppercase">{s}</SelectItem>)}
                </SelectContent>
              </Select>
              <Button variant="ghost" size="icon" className="h-8 w-8 rounded-none text-muted-foreground hover:text-destructive" onClick={() => destroy(d.id)}>
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}