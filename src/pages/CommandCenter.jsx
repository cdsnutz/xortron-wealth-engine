import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Flame, ShieldAlert } from "lucide-react";
import { base44 } from "@/api/base44Client";
import Stat from "@/components/ui-kit/Stat";
import VectorQueue from "@/components/command/VectorQueue";
import CapitalFlow from "@/components/command/CapitalFlow";
import WealthDashboard from "@/components/command/WealthDashboard";
import PendingMvpQueue from "@/components/command/PendingMvpQueue";
import { money, pct } from "@/lib/format";

const WEEKS = 12;

function buildFlow(entries) {
  const now = Date.now();
  const day = 86400000;
  const buckets = Array.from({ length: WEEKS }, (_, i) => ({
    week: `W${String(i + 1).padStart(2, "0")}`,
    start: now - (WEEKS - 1 - i) * 7 * day,
    net: 0,
  }));
  entries.forEach((e) => {
    const t = new Date(e.occurred || e.created_date).getTime();
    if (Number.isNaN(t)) return;
    const idx = Math.floor((t - buckets[0].start) / (7 * day));
    if (idx < 0 || idx >= WEEKS) return;
    const sign = e.kind === "revenue_in" ? 1 : -1;
    buckets[idx].net += sign * (Number(e.amount) || 0);
  });
  return buckets.map(({ week, net }) => ({ week, net }));
}

export default function CommandCenter() {
  const { data: vectors = [], isLoading: loadingVectors } = useQuery({
    queryKey: ["vectors", "all"],
    queryFn: async () => (await base44.entities.WealthVector.filter({}, { sort: "-created_date", limit: 120 })).items,
  });

  const { data: deployments = [] } = useQuery({
    queryKey: ["deployments-all"],
    queryFn: async () => (await base44.entities.Deployment.filter({}, { limit: 200 })).items,
  });

  const { data: entries = [] } = useQuery({
    queryKey: ["ledger-all"],
    queryFn: async () => (await base44.entities.LedgerEntry.filter({}, { sort: "-created_date", limit: 300 })).items,
  });

  const evOf = (v) =>
    ((Number(v.monthly_upside) || 0) - (Number(v.monthly_cost) || 0)) * ((Number(v.probability) || 0) / 100);

  const revenue = entries.filter((e) => e.kind === "revenue_in").reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const losses = entries.filter((e) => e.kind !== "revenue_in").reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const net = revenue - losses;
  const live = deployments.filter((d) => d.status === "live");
  const capital = deployments.filter((d) => d.status !== "killed").reduce((s, d) => s + (Number(d.capital_deployed) || 0), 0);
  const booked = vectors.filter((v) => v.verdict !== "pending");
  const gated = vectors.filter((v) => v.verdict === "go");
  const noGo = vectors.filter((v) => v.verdict === "no_go");
  const passRate = booked.length ? (gated.length / booked.length) * 100 : 0;
  const evTotal = gated.reduce((s, v) => s + evOf(v), 0);
  const flow = buildFlow(entries);
  const queue = [...vectors].sort((a, b) => evOf(b) - evOf(a)).slice(0, 5);
  const sharpest = [...gated].sort((a, b) => evOf(b) - evOf(a))[0];
  const empty = !loadingVectors && vectors.length === 0;

  return (
    <div className="space-y-6">
      <div className="reveal flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <span className="label-xs">Sovereign Command Center</span>
            <span className="flex items-center gap-1.5 border border-primary/35 px-1.5 py-[2px] font-mono text-[8px] uppercase tracking-[0.18em] text-primary">
              <span className="h-1 w-1 animate-pulse rounded-full bg-primary" /> live
            </span>
          </div>
          <h1 className="display-xl mt-4 text-[42px] sm:text-[62px]">
            Net profit,
            <span className="text-muted-foreground"> or nothing.</span>
          </h1>
        </div>
        <div className="text-right">
          <div className="label-xs">Rolling book</div>
          <div className="num mt-2 text-[11px] text-muted-foreground">SEARCH → EXECUTE → SCALE</div>
        </div>
      </div>

      <div className="panel grain relative overflow-hidden reveal" style={{ animationDelay: "60ms" }}>
        <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_1fr_1fr]">
          <div className="border-b border-border/60 px-6 py-7 lg:border-b-0 lg:border-r">
            <span className="label-xs">Net Profit · Booked</span>
            <div className={`display-xl mt-4 text-[54px] sm:text-[70px] ${net >= 0 ? "text-signal" : "text-destructive"}`}>
              {money(net)}
            </div>
            <div className="mt-3 flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <ArrowUpRight className="h-3.5 w-3.5 text-primary" strokeWidth={2} />
              {money(revenue)} in · {money(losses)} out
            </div>
          </div>
          <div className="grid grid-cols-2 divide-x divide-border/60 border-b border-border/60 lg:border-b-0 lg:border-r">
            <Stat label="Capital Committed" value={money(capital, { compact: true })} sub={`${live.length} live assets`} />
            <Stat label="Expected Value / Mo" value={money(evTotal, { compact: true })} sub={`${gated.length} cleared vectors`} />
          </div>
          <div className="grid grid-cols-2 divide-x divide-border/60">
            <Stat label="Vectors" value={String(vectors.length).padStart(2, "0")} sub={`${booked.length - gated.length} killed / ungated`} />
            <Stat label="Gate Pass Rate" value={pct(passRate)} sub="Threshold 70%" />
          </div>
        </div>
      </div>

      {empty ? (
        <div className="panel grain relative px-6 py-16 text-center">
          <div className="display-xl text-[28px]">No vectors on file.</div>
          <p className="mx-auto mt-3 max-w-md text-[13px] leading-relaxed text-muted-foreground">
            The engine has nothing to optimize. Run an asymmetry sweep or log a vector, then force it through the gate.
          </p>
          <Link
            to="/vectors"
            className="mt-6 inline-flex items-center gap-2 border border-primary/40 bg-primary/10 px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.18em] text-primary transition-colors hover:bg-primary/20"
          >
            Open vector registry <ArrowUpRight className="h-3 w-3" />
          </Link>
        </div>
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-[1.55fr_1fr]">
            <CapitalFlow data={flow} />

            <div className="panel grain relative overflow-hidden">
              <header className="flex items-center justify-between border-b border-border/60 px-5 py-3.5">
                <span className="label-xs">Sharpest Asymmetry</span>
                <Flame className="h-3.5 w-3.5 text-primary" strokeWidth={1.6} />
              </header>
              <div className="px-5 py-5">
                {sharpest ? (
                  <>
                    <div className="display-xl text-[26px] leading-tight">{sharpest.title}</div>
                    <p className="mt-2.5 line-clamp-4 text-[13px] leading-relaxed text-muted-foreground">
                      {sharpest.pressure_point || sharpest.thesis || "No pressure point recorded."}
                    </p>
                    <dl className="mt-5 grid grid-cols-3 divide-x divide-border/60 border-y border-border/60">
                      {[
                        ["P(win)", pct(sharpest.probability)],
                        ["EV / MO", money(evOf(sharpest), { compact: true })],
                        ["Capital", money(sharpest.capital_required, { compact: true })],
                      ].map(([k, v]) => (
                        <div key={k} className="px-3 py-3 first:pl-0">
                          <dt className="font-mono text-[8.5px] uppercase tracking-[0.16em] text-muted-foreground">{k}</dt>
                          <dd className="num mt-1.5 text-[13px]">{v}</dd>
                        </div>
                      ))}
                    </dl>
                    <Link
                      to={`/vectors/${sharpest.id}`}
                      className="mt-5 inline-flex items-center gap-1.5 border border-primary/40 bg-primary/10 px-3 py-2 font-mono text-[9.5px] uppercase tracking-[0.18em] text-primary transition-colors hover:bg-primary/20"
                    >
                      Open dossier <ArrowUpRight className="h-3 w-3" strokeWidth={2} />
                    </Link>
                  </>
                ) : (
                  <>
                    <div className="display-xl text-[26px] leading-tight">Nothing cleared.</div>
                    <p className="mt-2.5 text-[13px] leading-relaxed text-muted-foreground">
                      Every vector is still ungated or killed. Run the quantitative gate before committing a dollar.
                    </p>
                    <Link to="/vectors" className="mt-5 inline-block font-mono text-[9.5px] uppercase tracking-[0.18em] text-primary">
                      Go to registry →
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>

          <VectorQueue vectors={queue} />

          <PendingMvpQueue />

          <WealthDashboard />

          <div className="panel grain relative flex flex-col gap-3 border-destructive/25 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-[1px] h-4 w-4 shrink-0 text-destructive" strokeWidth={1.6} />
              <p className="text-[12.5px] leading-relaxed text-muted-foreground">
                <span className="text-foreground">Kill list:</span>{" "}
                {noGo.length === 0
                  ? "nothing has been discarded yet. Expect a high kill rate, low kill rate is a discipline problem."
                  : `${noGo.length} vector${noGo.length === 1 ? "" : "s"} failed the 70% gate. No capital has been released to them.`}
              </p>
            </div>
            <Link
              to="/ledger"
              className="whitespace-nowrap font-mono text-[9px] uppercase tracking-[0.18em] text-muted-foreground hover:text-primary"
            >
              Ledger →
            </Link>
          </div>
        </>
      )}
    </div>
  );
}