import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Loader2, Trash2, Zap } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import VerdictTag from "@/components/ui-kit/VerdictTag";
import DeploymentForm from "@/components/deployments/DeploymentForm";
import EntryForm from "@/components/ledger/EntryForm";
import { categoryLabel, money, pct } from "@/lib/format";

const STAGES = ["discovery", "analysis", "execution", "scaling", "killed"];

export default function VectorDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const { data: vector, isLoading, isError } = useQuery({
    queryKey: ["vector", id],
    queryFn: () => base44.entities.WealthVector.get(id),
    retry: false,
  });

  const { data: vectors = [] } = useQuery({
    queryKey: ["vectors", "all"],
    queryFn: async () => (await base44.entities.WealthVector.filter({}, { sort: "-created_date", limit: 120 })).items,
  });

  const { data: deployments = [] } = useQuery({
    queryKey: ["deployments", id],
    queryFn: async () => (await base44.entities.Deployment.filter({ vector_id: id }, { limit: 50 })).items,
  });

  const { data: entries = [] } = useQuery({
    queryKey: ["ledger", id],
    queryFn: async () => (await base44.entities.LedgerEntry.filter({ vector_id: id }, { limit: 100 })).items,
  });

  const missing = !isLoading && (isError || !vector);

  useEffect(() => {
    if (!missing) return;
    const meta = document.createElement("meta");
    meta.name = "prerender-status-code";
    meta.content = "404";
    document.head.appendChild(meta);
    return () => meta.remove();
  }, [missing]);

  const reload = () => {
    queryClient.invalidateQueries({ queryKey: ["vector", id] });
    queryClient.invalidateQueries({ queryKey: ["deployments", id] });
    queryClient.invalidateQueries({ queryKey: ["ledger", id] });
  };

  const runGate = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await base44.functions.invoke("analyzeWealthVector", {
        title: vector.title,
        category: vector.category,
        thesis: vector.thesis,
        capital_required: vector.capital_required,
        monthly_upside: vector.monthly_upside,
        monthly_cost: vector.monthly_cost,
      });
      const s = res.data?.score;
      if (!s) throw new Error("Engine returned no score.");
      await base44.entities.WealthVector.update(id, {
        probability: Number(s.probability) || 0,
        verdict: s.verdict === "go" ? "go" : "no_go",
        stage: "analysis",
        pressure_point: s.pressure_point || "",
        kill_criteria: s.kill_criteria || "",
        first_move: s.first_move || "",
        xortron_read: s.rationale || "",
        last_analyzed: new Date().toISOString(),
      });
      reload();
    } catch (e) {
      setError(e?.message || "Gate run failed.");
    } finally {
      setBusy(false);
    }
  };

  const setStage = async (stage) => {
    await base44.entities.WealthVector.update(id, { stage });
    reload();
  };

  const destroy = async () => {
    if (!window.confirm("Purge this vector and its dossier?")) return;
    await base44.entities.WealthVector.delete(id);
    navigate("/vectors");
  };

  if (isLoading) {
    return <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Loading dossier…</p>;
  }

  if (missing) {
    return (
      <div className="panel px-6 py-16 text-center">
        <div className="display-xl text-[26px]">Vector not on file.</div>
        <Link to="/vectors" className="mt-4 inline-block font-mono text-[10px] uppercase tracking-[0.18em] text-primary">
          Return to registry →
        </Link>
      </div>
    );
  }

  const ev = ((Number(vector.monthly_upside) || 0) - (Number(vector.monthly_cost) || 0)) * ((Number(vector.probability) || 0) / 100);
  const revenue = entries.filter((e) => e.kind === "revenue_in").reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const burn = entries.filter((e) => e.kind !== "revenue_in").reduce((s, e) => s + (Number(e.amount) || 0), 0);

  const meta = (label, value) => (
    <div className="border-b border-border/50 py-3 last:border-0">
      <div className="label-xs">{label}</div>
      <div className="num mt-1.5 text-[13px] leading-relaxed text-foreground/90">{value || "—"}</div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <Link to="/vectors" className="inline-flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.18em] text-muted-foreground hover:text-primary">
            <ArrowLeft className="h-3 w-3" /> Registry
          </Link>
          <div className="mt-4 flex items-center gap-2.5">
            <span className="label-xs">{categoryLabel(vector.category)}</span>
            <VerdictTag verdict={vector.verdict} />
          </div>
          <h1 className="display-xl mt-2.5 max-w-2xl text-[34px] sm:text-[42px]">{vector.title}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={vector.stage} onValueChange={setStage}>
            <SelectTrigger className="h-9 w-[132px] rounded-none border-border font-mono text-[10px] uppercase tracking-[0.14em]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STAGES.map((s) => <SelectItem key={s} value={s} className="font-mono text-[11px] uppercase">{s}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button
            onClick={runGate}
            disabled={busy}
            className="gap-2 rounded-none bg-primary font-mono text-[10px] uppercase tracking-[0.18em] text-primary-foreground hover:bg-primary/90"
          >
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Zap className="h-3.5 w-3.5" strokeWidth={2.2} />}
            {busy ? "Scoring" : "Run gate"}
          </Button>
          <Button variant="ghost" size="icon" onClick={destroy} className="rounded-none text-muted-foreground hover:text-destructive">
            <Trash2 className="h-4 w-4" strokeWidth={1.6} />
          </Button>
        </div>
      </div>

      {error && <p className="font-mono text-[10px] text-destructive">{error}</p>}

      <div className="panel grain relative grid grid-cols-2 divide-x divide-y divide-border/60 sm:grid-cols-4 sm:divide-y-0">
        {[
          ["P(win)", pct(vector.probability), vector.probability >= 70 ? "text-primary" : "text-foreground"],
          ["EV / month", money(ev), "text-primary"],
          ["Capital required", money(vector.capital_required), ""],
          ["Realized net", money(revenue - burn), revenue - burn >= 0 ? "" : "text-destructive"],
        ].map(([l, v, tone]) => (
          <div key={l} className="px-5 py-5">
            <div className="label-xs">{l}</div>
            <div className={`num mt-2.5 text-[19px] ${tone}`}>{v}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        <div className="space-y-6">
          <section className="panel px-5 py-5">
            <div className="label-xs">Thesis</div>
            <p className="mt-3 text-[13.5px] leading-relaxed text-foreground/90">{vector.thesis || "No thesis recorded. A vector without a thesis is a lottery ticket."}</p>
          </section>

          <section className="panel px-5 py-5">
            <div className="flex items-center justify-between">
              <div className="label-xs">Engine read</div>
              {vector.last_analyzed && (
                <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                  {new Date(vector.last_analyzed).toLocaleDateString()}
                </span>
              )}
            </div>
            <p className="mt-3 text-[13.5px] leading-relaxed text-foreground/90">
              {vector.xortron_read || "Ungated. Run the gate to force a probability and a verdict."}
            </p>
            <div className="mt-4">{meta("Pressure point", vector.pressure_point)}</div>
            {meta("First move", vector.first_move)}
            {meta("Kill criteria", vector.kill_criteria)}
          </section>

          <section className="panel px-5 py-5">
            <div className="flex items-center justify-between">
              <div className="label-xs">Execution assets</div>
              <DeploymentForm vectors={vectors} presetVector={vector} onCreated={reload} />
            </div>
            <div className="mt-4 divide-y divide-border/50">
              {deployments.length === 0 && (
                <p className="py-3 text-[12.5px] text-muted-foreground">Nothing deployed. This vector is still theory.</p>
              )}
              {deployments.map((d) => (
                <div key={d.id} className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <div className="num text-[12.5px]">{d.name}</div>
                    <div className="mt-1 font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                      {d.kind} · {money(d.capital_deployed, { compact: true })} deployed
                    </div>
                  </div>
                  <span className={`font-mono text-[9px] uppercase tracking-[0.16em] ${d.status === "live" ? "text-primary" : d.status === "killed" ? "text-destructive" : "text-muted-foreground"}`}>
                    {d.status}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="space-y-6">
          <section className="panel px-5 py-5">
            <div className="flex items-center justify-between">
              <div className="label-xs">Capital ledger</div>
              <EntryForm vectors={vectors} presetVector={vector} onCreated={reload} />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 border-b border-border/50 pb-4">
              <div>
                <div className="font-mono text-[8.5px] uppercase tracking-[0.16em] text-muted-foreground">In</div>
                <div className="num mt-1 text-[14px] text-primary">{money(revenue)}</div>
              </div>
              <div>
                <div className="font-mono text-[8.5px] uppercase tracking-[0.16em] text-muted-foreground">Out</div>
                <div className="num mt-1 text-[14px]">{money(burn)}</div>
              </div>
            </div>
            <div className="mt-2 divide-y divide-border/50">
              {entries.length === 0 && <p className="py-3 text-[12.5px] text-muted-foreground">No entries booked.</p>}
              {entries.slice(0, 8).map((e) => (
                <div key={e.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <div className="truncate text-[12px]">{e.memo || e.kind.replace("_", " ")}</div>
                    <div className="font-mono text-[8.5px] uppercase tracking-[0.14em] text-muted-foreground">{e.occurred}</div>
                  </div>
                  <div className={`num text-[12px] ${e.kind === "revenue_in" ? "text-primary" : "text-foreground/80"}`}>
                    {e.kind === "revenue_in" ? "+" : "−"}{money(e.amount)}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="panel border-primary/25 px-5 py-5">
            <div className="label-xs">Compounding math</div>
            <p className="mt-3 text-[12.5px] leading-relaxed text-muted-foreground">
              At {pct(vector.probability)} confidence, this vector is worth{" "}
              <span className="num text-primary">{money(ev)}</span> per month in expectation against{" "}
              <span className="num">{money(vector.capital_required)}</span> at risk. Below 70% the gate refuses it, regardless of upside.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}