import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import VerdictTag from "@/components/ui-kit/VerdictTag";
import { categoryLabel, money, pct } from "@/lib/format";

export default function VectorCard({ vector }) {
  const ev = ((Number(vector.monthly_upside) || 0) - (Number(vector.monthly_cost) || 0)) * ((Number(vector.probability) || 0) / 100);

  return (
    <Link
      to={`/vectors/${vector.id}`}
      className="panel panel-hover grain group relative flex flex-col gap-4 overflow-hidden p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="font-mono text-[9px] uppercase tracking-[0.18em] text-muted-foreground">
            {categoryLabel(vector.category)}
          </div>
          <h3 className="mt-2 text-[15px] font-medium leading-snug tracking-tight">{vector.title}</h3>
        </div>
        <VerdictTag verdict={vector.verdict} />
      </div>

      <div className="grid grid-cols-3 gap-3 border-t border-border/50 pt-3.5">
        <div>
          <div className="font-mono text-[8.5px] uppercase tracking-[0.16em] text-muted-foreground">P(win)</div>
          <div className="num mt-1 text-[13px]">{pct(vector.probability)}</div>
        </div>
        <div>
          <div className="font-mono text-[8.5px] uppercase tracking-[0.16em] text-muted-foreground">EV / mo</div>
          <div className="num mt-1 text-[13px] text-primary">{money(ev, { compact: true })}</div>
        </div>
        <div>
          <div className="font-mono text-[8.5px] uppercase tracking-[0.16em] text-muted-foreground">Capital</div>
          <div className="num mt-1 text-[13px]">{money(vector.capital_required, { compact: true })}</div>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
          {vector.stage}
        </span>
        <ArrowUpRight
          className="h-3.5 w-3.5 text-muted-foreground transition-colors group-hover:text-primary"
          strokeWidth={1.8}
        />
      </div>
    </Link>
  );
}