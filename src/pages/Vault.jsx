import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ShieldCheck, Trash2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import PageHeader from "@/components/ui-kit/PageHeader";
import VaultForm from "@/components/vault/VaultForm";
import PatentRegistry from "@/components/vault/PatentRegistry";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const KIND_LABEL = { api_key: "API key", wallet: "Wallet", dataset: "Dataset", contract: "Contract" };
const STATUSES = ["active", "rotating", "revoked"];
const tone = (s) => (s === "active" ? "text-primary" : s === "revoked" ? "text-destructive" : "text-muted-foreground");

export default function Vault() {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["vault"] });

  const { data: entries = [], isLoading } = useQuery({
    queryKey: ["vault"],
    queryFn: async () => (await base44.entities.VaultEntry.filter({}, { sort: "-created_date", limit: 120 })).items,
  });

  const setStatus = async (id, status) => {
    await base44.entities.VaultEntry.update(id, { status, last_rotated: new Date().toISOString().slice(0, 10) });
    refresh();
  };

  const destroy = async (id) => {
    if (!window.confirm("Delete this custody record?")) return;
    await base44.entities.VaultEntry.delete(id);
    refresh();
  };

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Memory · Sovereign Vault"
        title="Key Custody"
        subtitle="Registries and public handles only. Raw secrets stay in the platform secret store, never in this ledger."
        actions={<VaultForm onCreated={refresh} />}
      />

      <div className="panel grain relative flex items-start gap-3 border-primary/25 px-5 py-4">
        <ShieldCheck className="mt-[1px] h-4 w-4 shrink-0 text-primary" strokeWidth={1.6} />
        <p className="text-[12.5px] leading-relaxed text-muted-foreground">
          This vault tracks <span className="text-foreground">where</span> each credential lives, when it was rotated, and what
          it unlocks. Paste no private keys here — a database record is not a cold wallet.
        </p>
      </div>

      {isLoading && <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Unsealing…</p>}

      {!isLoading && entries.length === 0 && (
        <div className="panel px-6 py-16 text-center">
          <div className="display-xl text-[26px]">Vault empty.</div>
          <p className="mx-auto mt-3 max-w-sm text-[13px] leading-relaxed text-muted-foreground">
            Register the wallets and API handles your deployment layer depends on.
          </p>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {entries.map((e) => (
          <div key={e.id} className="panel grain relative flex flex-col gap-4 p-5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="num truncate text-[12.5px] tracking-[0.04em]">{e.label}</div>
                <div className="mt-1.5 font-mono text-[8.5px] uppercase tracking-[0.16em] text-muted-foreground">
                  {KIND_LABEL[e.kind]} · {e.provider || "unassigned"}
                </div>
              </div>
              <Select value={e.status} onValueChange={(v) => setStatus(e.id, v)}>
                <SelectTrigger className={`h-7 w-[92px] rounded-none border-border font-mono text-[8.5px] uppercase tracking-[0.14em] ${tone(e.status)}`}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUSES.map((s) => <SelectItem key={s} value={s} className="font-mono text-[10px] uppercase">{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            <div className="num break-all border-y border-border/50 py-2.5 text-[11.5px] text-foreground/80">
              {e.identifier || "—"}
            </div>

            <div className="flex items-center justify-between">
              <span className="font-mono text-[8.5px] uppercase tracking-[0.14em] text-muted-foreground">
                Rotated {e.last_rotated || "unknown"}
              </span>
              <Button variant="ghost" size="icon" className="h-7 w-7 rounded-none text-muted-foreground hover:text-destructive" onClick={() => destroy(e.id)}>
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
              </Button>
            </div>
            {e.notes && <p className="text-[11.5px] leading-relaxed text-muted-foreground">{e.notes}</p>}
          </div>
        ))}
      </div>

      <PatentRegistry />
    </div>
  );
}