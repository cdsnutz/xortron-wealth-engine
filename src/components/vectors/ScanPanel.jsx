import { useState } from "react";
import { Radar, Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import Field from "@/components/ui-kit/Field";
import { categoryLabel, money, pct } from "@/lib/format";

export default function ScanPanel({ onAdopted }) {
  const [open, setOpen] = useState(false);
  const [market, setMarket] = useState("");
  const [budget, setBudget] = useState("5000");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [candidates, setCandidates] = useState([]);

  const run = async () => {
    if (!market.trim()) {
      setError("Name the terrain to scan.");
      return;
    }
    setBusy(true);
    setError("");
    setCandidates([]);
    try {
      const res = await base44.functions.invoke("discoverAsymmetry", { market: market.trim(), budget: Number(budget) || 0 });
      setCandidates(res.data?.candidates || []);
      if (!res.data?.candidates?.length) setError("No vector cleared the gate.");
    } catch (e) {
      setError(e?.message || "Scan failed.");
    } finally {
      setBusy(false);
    }
  };

  const adopt = async (c) => {
    const created = await base44.entities.WealthVector.create({
      title: c.title,
      category: c.category,
      thesis: c.thesis,
      probability: Number(c.probability) || 0,
      capital_required: Number(c.capital_required) || 0,
      monthly_upside: Number(c.monthly_upside) || 0,
      monthly_cost: Number(c.monthly_cost) || 0,
      pressure_point: c.pressure_point || "",
      first_move: c.first_move || "",
      verdict: Number(c.probability) >= 70 ? "go" : "no_go",
      stage: "analysis",
      last_analyzed: new Date().toISOString(),
    });
    setCandidates((list) => list.filter((x) => x.title !== c.title));
    onAdopted?.(created);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2 rounded-none border-border font-mono text-[10px] uppercase tracking-[0.18em]">
          <Radar className="h-3.5 w-3.5" strokeWidth={1.8} /> Scan asymmetries
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[86vh] max-w-2xl overflow-y-auto border-border bg-card">
        <DialogHeader>
          <DialogTitle className="display-xl text-2xl">Asymmetry discovery</DialogTitle>
        </DialogHeader>

        <div className="grid gap-4 pt-2 sm:grid-cols-[1fr_140px]">
          <Field label="Terrain" hint="Market, niche, or dataset to interrogate.">
            <Input value={market} onChange={(e) => setMarket(e.target.value)} placeholder="Commercial HVAC fleets, Southeast US" className="rounded-none border-input bg-background/60" />
          </Field>
          <Field label="Capital ceiling">
            <Input type="number" value={budget} onChange={(e) => setBudget(e.target.value)} className="rounded-none border-input bg-background/60" />
          </Field>
        </div>

        <Button onClick={run} disabled={busy} className="mt-4 w-full rounded-none font-mono text-[10px] uppercase tracking-[0.2em]">
          {busy ? <><Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" /> Scanning market…</> : "Run discovery sweep"}
        </Button>

        {error && <p className="mt-3 font-mono text-[10px] text-destructive">{error}</p>}

        {candidates.length > 0 && (
          <div className="mt-5 divide-y divide-border/60 border-t border-border/60">
            {candidates.map((c) => (
              <div key={c.title} className="py-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
                      {categoryLabel(c.category)}
                    </div>
                    <h4 className="mt-1.5 text-[14px] font-medium leading-snug">{c.title}</h4>
                  </div>
                  <span className={`num text-[11px] ${c.probability >= 70 ? "text-primary" : "text-destructive"}`}>
                    {pct(c.probability)}
                  </span>
                </div>
                <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">{c.thesis}</p>
                <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[9.5px] uppercase tracking-[0.12em] text-muted-foreground">
                  <span>Capital {money(c.capital_required, { compact: true })}</span>
                  <span>Upside {money(c.monthly_upside, { compact: true })}</span>
                  <button onClick={() => adopt(c)} className="ml-auto border border-primary/40 px-2.5 py-1.5 text-primary hover:bg-primary/10">
                    Log vector →
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}