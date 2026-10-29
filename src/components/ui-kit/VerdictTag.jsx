import { cn } from "@/lib/utils";

const STYLES = {
  go: "border-primary/45 text-primary bg-primary/10",
  no_go: "border-destructive/45 text-destructive bg-destructive/10",
  pending: "border-border text-muted-foreground bg-muted/40",
};

const COPY = { go: "GO", no_go: "NO-GO", pending: "PENDING" };

export default function VerdictTag({ verdict = "pending", className }) {
  return (
    <span
      className={cn(
        "inline-flex items-center border px-2 py-[3px] font-mono text-[9px] uppercase tracking-[0.18em]",
        STYLES[verdict] || STYLES.pending,
        className
      )}
    >
      {COPY[verdict] || COPY.pending}
    </span>
  );
}