import { NavLink, Outlet } from "react-router-dom";
import { Crosshair, LayoutGrid, Radar, Terminal, Vault, Wallet } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/", label: "Command Center", icon: LayoutGrid, end: true },
  { to: "/vectors", label: "Wealth Vectors", icon: Radar },
  { to: "/deployments", label: "Deployments", icon: Terminal },
  { to: "/ledger", label: "P&L Ledger", icon: Wallet },
  { to: "/vault", label: "Sovereign Vault", icon: Vault },
];

export default function Shell() {
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[248px_1fr]">
      <aside className="sticky top-0 z-30 hidden h-screen flex-col justify-between border-r border-border/70 bg-card/30 px-4 py-6 lg:flex">
        <div>
          <div className="flex items-center gap-3 px-2">
            <span className="grid h-9 w-9 place-items-center border border-primary/40 bg-primary/10 font-mono text-sm text-primary">
              X
            </span>
            <div className="leading-none">
              <div className="font-mono text-[11px] uppercase tracking-[0.24em]">XORTRON</div>
              <div className="mt-1.5 font-mono text-[9px] uppercase tracking-[0.18em] text-muted-foreground">
                Capital Optimizer
              </div>
            </div>
          </div>

          <nav className="mt-9 space-y-0.5">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    "group flex items-center gap-3 border-l-2 px-3 py-2.5 text-[13px] transition-colors duration-200",
                    isActive
                      ? "border-primary bg-primary/[0.06] text-foreground"
                      : "border-transparent text-muted-foreground hover:border-border hover:text-foreground"
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <item.icon className={cn("h-4 w-4", isActive ? "text-primary" : "text-muted-foreground")} strokeWidth={1.6} />
                    <span className="tracking-tight">{item.label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="space-y-3 px-2">
          <div className="rule" />
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />
            <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground">
              Autonomous Mode
            </span>
          </div>
          <p className="font-mono text-[9px] leading-relaxed tracking-[0.08em] text-muted-foreground/70">
            TRIPTYCH LINK ACTIVE
            <br />
            VAULT ENCRYPTED
          </p>
          <NavLink
            to="/vault"
            className="flex items-center gap-2 pt-1 font-mono text-[9px] uppercase tracking-[0.18em] text-muted-foreground hover:text-primary"
          >
            <Crosshair className="h-3 w-3" strokeWidth={1.6} /> Key custody
          </NavLink>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-border/70 bg-background/85 px-5 py-3 backdrop-blur-md lg:hidden">
          <div className="flex items-center gap-2.5">
            <span className="grid h-7 w-7 place-items-center border border-primary/40 bg-primary/10 font-mono text-[11px] text-primary">
              X
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.2em]">XORTRON</span>
          </div>
          <span className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" /> Live
          </span>
        </header>

        <nav className="flex gap-1 overflow-x-auto border-b border-border/70 px-3 py-2 lg:hidden">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  "whitespace-nowrap rounded-sm px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em]",
                  isActive ? "bg-primary/10 text-primary" : "text-muted-foreground"
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <main className="mx-auto w-full max-w-[1220px] px-4 pb-20 pt-7 sm:px-7">
          <Outlet />
        </main>
      </div>
    </div>
  );
}