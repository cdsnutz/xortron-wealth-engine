import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Scale, Trash2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import PatentForm from "@/components/vault/PatentForm";
import { Button } from "@/components/ui/button";

export default function PatentRegistry() {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["patents"] });

  const { data: patents = [] } = useQuery({
    queryKey: ["patents"],
    queryFn: async () => (await base44.entities.Patent.filter({}, { sort: "-created_date", limit: 120 })).items,
  });

  const destroy = async (id) => {
    if (!window.confirm("Remove this patent from the sovereignty registry?")) return;
    await base44.entities.Patent.delete(id);
    refresh();
  };

  return (
    <section className="panel grain relative overflow-hidden">
      <header className="flex items-center gap-2 border-b border-border/60 px-5 py-3.5">
        <Scale className="h-3.5 w-3.5 text-primary" strokeWidth={1.6} />
        <span className="label-xs">Patent Registry · Sovereignty Check</span>
      </header>

      <div className="border-b border-border/50 px-5 py-4">
        <PatentForm onCreated={refresh} />
      </div>

      {patents.length === 0 ? (
        <p className="px-5 py-8 text-[12.5px] leading-relaxed text-muted-foreground">
          No patents on file. Every mined gap passes through this registry first — an unlisted patent is a gap that reaches
          the MVP queue unchallenged.
        </p>
      ) : (
        <div className="divide-y divide-border/50">
          {patents.map((p) => (
            <div key={p.id} className="flex items-start justify-between gap-3 px-5 py-3.5">
              <div className="min-w-0">
                <div className="num text-[12px]">
                  {p.patent_number} <span className="text-muted-foreground">· {p.status}</span>
                </div>
                <div className="mt-1 truncate text-[12.5px]">{p.title}</div>
                {p.keywords && (
                  <div className="mt-1 truncate font-mono text-[8.5px] uppercase tracking-[0.14em] text-muted-foreground">
                    {p.keywords}
                  </div>
                )}
              </div>
              <Button variant="ghost" size="icon" className="h-7 w-7 rounded-none text-muted-foreground hover:text-destructive" onClick={() => destroy(p.id)}>
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
              </Button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}