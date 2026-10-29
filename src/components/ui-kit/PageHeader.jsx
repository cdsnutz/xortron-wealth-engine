export default function PageHeader({ eyebrow, title, subtitle, actions }) {
  return (
    <div className="reveal flex flex-wrap items-end justify-between gap-5">
      <div>
        <span className="label-xs">{eyebrow}</span>
        <h1 className="display-xl mt-3 text-[38px] sm:text-[46px]">{title}</h1>
        {subtitle && (
          <p className="mt-3 max-w-xl text-[13px] leading-relaxed text-muted-foreground">{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}