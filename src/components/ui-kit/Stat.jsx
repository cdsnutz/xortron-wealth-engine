import { cn } from "@/lib/utils";

export default function Stat({ label, value, sub, tone = "default" }) {
  return (
    <div className="group relative flex flex-col justify-between gap-6 px-5 py-5">
      <span className="label-xs">{label}</span>
      <div>
        <div
          className={cn(
            "num text-2xl sm:text-[28px] leading-none",
            tone === "signal" && "text-signal",
            tone === "bleed" && "text-destructive"
          )}
        >
          {value}
        </div>
        {sub && <div className="mt-2 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">{sub}</div>}
      </div>
    </div>
  );
}