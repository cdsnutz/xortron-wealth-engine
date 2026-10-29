export default function Field({ label, hint, children, className = "" }) {
  return (
    <div className={className}>
      <span className="label-xs block">{label}</span>
      <div className="mt-2">{children}</div>
      {hint && <span className="mt-1.5 block font-mono text-[9px] leading-relaxed text-muted-foreground/70">{hint}</span>}
    </div>
  );
}