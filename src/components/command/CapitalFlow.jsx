import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { money } from "@/lib/format";

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="border border-border bg-popover px-3 py-2">
      <div className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">{label}</div>
      <div className="num mt-1 text-[12px] text-primary">{money(payload[0].value)}</div>
    </div>
  );
}

export default function CapitalFlow({ data = [] }) {
  return (
    <div className="panel grain relative overflow-hidden">
      <header className="flex items-center justify-between border-b border-border/60 px-5 py-3.5">
        <span className="label-xs">Net Capital Flow · 12 Weeks</span>
        <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-primary">Compounding</span>
      </header>
      <div className="h-[236px] w-full px-2 pb-3 pt-4">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 4, right: 12, left: 4, bottom: 0 }}>
            <defs>
              <linearGradient id="flowFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.32} />
                <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="2 6" vertical={false} />
            <XAxis
              dataKey="week"
              tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 9, fontFamily: "JetBrains Mono" }}
              axisLine={false}
              tickLine={false}
              dy={6}
            />
            <YAxis
              tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 9, fontFamily: "JetBrains Mono" }}
              axisLine={false}
              tickLine={false}
              width={44}
              tickFormatter={(v) => money(v, { compact: true })}
            />
            <Tooltip content={<ChartTooltip />} cursor={{ stroke: "hsl(var(--primary))", strokeDasharray: "3 4" }} />
            <Area
              type="monotone"
              dataKey="net"
              stroke="hsl(var(--primary))"
              strokeWidth={1.5}
              fill="url(#flowFill)"
              animationDuration={1100}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}