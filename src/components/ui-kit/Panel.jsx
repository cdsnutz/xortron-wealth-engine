import { cn } from "@/lib/utils";

export default function Panel({ label, action, children, className, bodyClassName }) {
  return (
    <section className={cn("panel grain relative overflow-hidden", className)}>
      {(label || action) && (
        <header className="flex items-center justify-between gap-4 border-b border-border/60 px-5 py-3.5">
          <span className="label-xs">{label}</span>
          {action}
        </header>
      )}
      <div className={cn("px-5 py-5", bodyClassName)}>{children}</div>
    </section>
  );
}