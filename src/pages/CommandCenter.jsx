import { Link } from "react-router-dom";
import { ArrowUpRight, Flame, ShieldAlert } from "lucide-react";
import Stat from "@/components/ui-kit/Stat";
import VectorQueue from "@/components/command/VectorQueue";
import CapitalFlow from "@/components/command/CapitalFlow";
import { money, pct } from "@/lib/format";

// PREVIEW DATA — replaced by live records in the next milestone.
const PREVIEW_FLOW = [
  { week: "W01", net: 41200 },
  { week: "W02", net: 47800 },
  { week: "W03", net: 43900 },
  { week: "W04", net: 60400 },
  { week: "W05", net: 58900 },
  { week: "W06", net: 72600 },
  { week: "W07", net: 69800 },
  { week: "W08", net: 88100 },
  { week: "W09", net: 96200 },
  { week: "W10", net: 91800 },
  { week: "W11", net: 142700 },
  { week: "W12", net: 184320 },
];

const PREVIEW_VECTORS = [
  { id: "v1", title: "Perp funding spread — SOL/BTC cross-venue", category: "arbitrage", stage: "scaling", probability: 82, monthly_upside: 23800, verdict: "go" },
  { id: "v2", title: "Commercial HVAC fleet owners — emergency-response leads", category: "lead_gen", stage: "execution", probability: 74, monthly_upside: 41500, verdict: "go" },
  { id: "v3", title: "SEC Form D ingest → pre-seed outbound triggers", category: "api_exploitation", stage: "analysis", probability: 71, monthly_upside: 18600, verdict: "go" },
  { id: "v4", title: "Lien-waiver SaaS for mid-size general contractors", category: "micro_saas", stage: "analysis", probability: 61, monthly_upside: 29000, verdict: "no_go" },
  { id: "v5", title: "Regional trucking spot-rate arbitrage", category: "arbitrage", stage: "discovery", probability: 55, monthly_upside: 12400, verdict: "no_go" },
];

const STATS = [
  { label: "Capital Deployed", value: money(96500), sub: "Across 4 live deployments" },
  { label: "Expected Value / Mo", value: money(102300), sub: "Probability-weighted" },
  { label: "Active Vectors", value: "07", sub: "2 awaiting gate" },
  { label: "Gate Pass Rate", value: pct(42), sub: "Threshold 70%" },
];

export default function CommandCenter() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 reveal">
        <div>
          <div className="flex items-center gap-3">
            <span className="label-xs">Sovereign Command Center</span>
            <span className="border border-primary/35 px-1.5 py-[2px] font-mono text-[8px] uppercase tracking-[0.18em] text-primary">
              Preview data
            </span>
          </div>
          <h1 className="display-xl mt-4 text-[44px] sm:text-[62px]">
            Net profit,
            <span className="text-muted-foreground"> or nothing.</span>
          </h1>
        </div>
        <div className="text-right">
          <div className="label-xs">Cycle 30D</div>
          <div className="num mt-2 text-[11px] text-muted-foreground">SEARCH → EXECUTE → SCALE</div>
        </div>
      </div>

      <div className="panel grain relative overflow-hidden reveal" style={{ animationDelay: "60ms" }}>
        <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_1fr_1fr]">
          <div className="border-b border-border/60 px-6 py-7 lg:border-b-0 lg:border-r">
            <span className="label-xs">Net Profit · 30D</span>
            <div className="display-xl mt-4 text-[58px] sm:text-[72px] text-signal">{money(184320)}</div>
            <div className="mt-3 flex items-center gap-2 font-mono text-[11px]">
              <ArrowUpRight className="h-3.5 w-3.5 text-primary" strokeWidth={2} />
              <span className="text-primary">+18.4%</span>
              <span className="text-muted-foreground">vs prior cycle</span>
            </div>
          </div>
          <div className="grid grid-cols-2 divide-x divide-border/60 border-b border-border/60 lg:border-b-0 lg:border-r">
            {STATS.slice(0, 2).map((s) => (
              <Stat key={s.label} {...s} />
            ))}
          </div>
          <div className="grid grid-cols-2 divide-x divide-border/60">
            {STATS.slice(2).map((s) => (
              <Stat key={s.label} {...s} />
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.55fr_1fr]">
        <CapitalFlow data={PREVIEW_FLOW} />

        <div className="panel grain relative overflow-hidden">
          <header className="flex items-center justify-between border-b border-border/60 px-5 py-3.5">
            <span className="label-xs">Sharpest Asymmetry</span>
            <Flame className="h-3.5 w-3.5 text-primary" strokeWidth={1.6} />
          </header>
          <div className="px-5 py-5">
            <div className="display-xl text-[26px] leading-tight">Perp funding spread</div>
            <p className="mt-2.5 text-[13px] leading-relaxed text-muted-foreground">
              Eight-hour funding divergence of 0.041% persists across three venues. Capacity is
              rate-limited, not capital-limited — the throttle is execution latency, not bankroll.
            </p>
            <dl className="mt-5 grid grid-cols-3 divide-x divide-border/60 border-y border-border/60">
              {[
                ["P(win)", "82%"],
                ["EV / MO", "$23.8K"],
                ["Max DD", "6.2%"],
              ].map(([k, v]) => (
                <div key={k} className="px-3 py-3 first:pl-0">
                  <dt className="font-mono text-[8.5px] uppercase tracking-[0.16em] text-muted-foreground">{k}</dt>
                  <dd className="num mt-1.5 text-[13px]">{v}</dd>
                </div>
              ))}
            </dl>
            <Link
              to="/vectors"
              className="mt-5 inline-flex items-center gap-1.5 border border-primary/40 bg-primary/10 px-3 py-2 font-mono text-[9.5px] uppercase tracking-[0.18em] text-primary transition-colors hover:bg-primary/20"
            >
              Open dossier <ArrowUpRight className="h-3 w-3" strokeWidth={2} />
            </Link>
          </div>
        </div>
      </div>

      <VectorQueue vectors={PREVIEW_VECTORS} />

      <div className="panel grain relative flex flex-col gap-3 border-destructive/25 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-[1px] h-4 w-4 shrink-0 text-destructive" strokeWidth={1.6} />
          <p className="text-[12.5px] leading-relaxed text-muted-foreground">
            <span className="text-foreground">Kill list:</span> two vectors fell under the 70% gate this cycle.
            Capital has been recalled from trucking spot-rate and the lien-waiver build is halted at analysis.
          </p>
        </div>
        <Link
          to="/ledger"
          className="whitespace-nowrap font-mono text-[9px] uppercase tracking-[0.18em] text-muted-foreground hover:text-primary"
        >
          Recall report →
        </Link>
      </div>
    </div>
  );
}