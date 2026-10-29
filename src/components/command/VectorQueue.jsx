import { Link } from "react-router-dom";
import VerdictTag from "@/components/ui-kit/VerdictTag";
import { categoryLabel, money, pct } from "@/lib/format";

export default function VectorQueue({ vectors = [] }) {
  return (
    <div className="panel grain relative overflow-hidden">
      <header className="flex items-center justify-between border-b border-border/60 px-5 py-3.5">
        <span className="label-xs">Go / No-Go Queue</span>
        <Link to="/vectors" className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground hover:text-primary">
          All vectors →
        </Link>
      </header>

      <div className="hidden grid-cols-[1.8fr_1fr_0.9fr_0.9fr_auto] gap-4 border-b border-border/50 px-5 py-2.5 sm:grid">
        {["Vector", "Class", "P(win)", "EV / MO", ""].map((h) => (
          <span key={h} className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground/70">
            {h}
          </span>
        ))}
      </div>

      <div className="divide-y divide-border/50">
        {vectors.map((v) => (
          <div
            key={v.id}
            className="grid grid-cols-1 gap-3 px-5 py-4 transition-colors duration-200 hover:bg-card/60 sm:grid-cols-[1.8fr_1fr_0.9fr_0.9fr_auto] sm:items-center sm:gap-4"
          >
            <div className="min-w-0">
              <div className="truncate text-[13.5px] font-medium leading-snug tracking-tight">{v.title}</div>
              <div className="mt-1 font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                {v.stage}
              </div>
            </div>
            <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
              {categoryLabel(v.category)}
            </div>
            <div className="flex items-center gap-2">
              <div className="h-[3px] w-12 bg-muted">
                <div
                  className={v.probability >= 70 ? "h-full bg-primary" : "h-full bg-destructive"}
                  style={{ width: `${Math.min(100, v.probability)}%` }}
                />
              </div>
              <span className="num text-[11px]">{pct(v.probability)}</span>
            </div>
            <div className="num text-[12px] text-foreground/90">
              {money(((Number(v.monthly_upside) || 0) - (Number(v.monthly_cost) || 0)) * ((Number(v.probability) || 0) / 100), { compact: true })}
            </div>
            <VerdictTag verdict={v.verdict} />
          </div>
        ))}
      </div>
    </div>
  );
}