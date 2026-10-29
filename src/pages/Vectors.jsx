import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import PageHeader from "@/components/ui-kit/PageHeader";
import VectorCard from "@/components/vectors/VectorCard";
import VectorForm from "@/components/vectors/VectorForm";
import ScanPanel from "@/components/vectors/ScanPanel";
import { CATEGORY } from "@/lib/format";
import { cn } from "@/lib/utils";

const VERDICTS = [
  ["all", "All"],
  ["go", "Go"],
  ["no_go", "No-Go"],
  ["pending", "Ungated"],
];

export default function Vectors() {
  const queryClient = useQueryClient();
  const [category, setCategory] = useState("all");
  const [verdict, setVerdict] = useState("all");

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["vectors"] });

  const { data: gates = {} } = useQuery({
    queryKey: ["vector-gates"],
    queryFn: async () => {
      const [go, noGo, pending] = await Promise.all([
        base44.entities.WealthVector.count({ verdict: "go" }),
        base44.entities.WealthVector.count({ verdict: "no_go" }),
        base44.entities.WealthVector.count({ verdict: "pending" }),
      ]);
      return { go, noGo, pending };
    },
  });

  const { data: vectors = [], isLoading } = useQuery({
    queryKey: ["vectors", category, verdict],
    queryFn: async () => {
      const query = {};
      if (category !== "all") query.category = category;
      if (verdict !== "all") query.verdict = verdict;
      const page = await base44.entities.WealthVector.filter(query, { sort: "-created_date", limit: 120 });
      return page.items;
    },
  });

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Search · Vector Registry"
        title="Wealth Vectors"
        subtitle="Every opportunity is a claim on future cash flow. It lives here until the numbers kill it or capital is committed."
        actions={
          <>
            <ScanPanel onAdopted={refresh} />
            <VectorForm onCreated={refresh} />
          </>
        }
      />

      <div className="grid grid-cols-3 divide-x divide-border/60 border-y border-border/60">
        {[
          ["Cleared gate", gates.go ?? 0, "text-primary"],
          ["Killed", gates.noGo ?? 0, "text-destructive"],
          ["Awaiting analysis", gates.pending ?? 0, ""],
        ].map(([label, value, tone]) => (
          <div key={label} className="px-4 py-4 first:pl-0">
            <div className="label-xs">{label}</div>
            <div className={cn("num mt-2 text-xl", tone)}>{String(value).padStart(2, "0")}</div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <div className="flex flex-wrap gap-1">
          {[["all", "All classes"], ...Object.entries(CATEGORY)].map(([k, l]) => (
            <button
              key={k}
              onClick={() => setCategory(k)}
              className={cn(
                "border px-2.5 py-1.5 font-mono text-[9px] uppercase tracking-[0.14em] transition-colors",
                category === k ? "border-primary/50 bg-primary/10 text-primary" : "border-border text-muted-foreground hover:text-foreground"
              )}
            >
              {l}
            </button>
          ))}
        </div>
        <div className="ml-auto flex gap-1">
          {VERDICTS.map(([k, l]) => (
            <button
              key={k}
              onClick={() => setVerdict(k)}
              className={cn(
                "px-2 py-1 font-mono text-[9px] uppercase tracking-[0.14em]",
                verdict === k ? "text-primary" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      {isLoading && <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Loading registry…</p>}

      {!isLoading && vectors.length === 0 && (
        <div className="panel grain relative px-6 py-16 text-center">
          <div className="display-xl text-[26px]">No vectors on file.</div>
          <p className="mx-auto mt-3 max-w-sm text-[13px] leading-relaxed text-muted-foreground">
            Run an asymmetry sweep to surface candidates, or log one you already know about.
          </p>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {vectors.map((v) => (
          <VectorCard key={v.id} vector={v} />
        ))}
      </div>
    </div>
  );
}