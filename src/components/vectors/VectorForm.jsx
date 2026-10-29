import { useState } from "react";
import { Plus } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Field from "@/components/ui-kit/Field";
import { CATEGORY } from "@/lib/format";

const EMPTY = { title: "", category: "arbitrage", thesis: "", capital_required: "", monthly_upside: "", monthly_cost: "" };

export default function VectorForm({ onCreated }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async () => {
    if (!form.title.trim()) {
      setError("A vector needs a name.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const created = await base44.entities.WealthVector.create({
        title: form.title.trim(),
        category: form.category,
        thesis: form.thesis.trim(),
        capital_required: Number(form.capital_required) || 0,
        monthly_upside: Number(form.monthly_upside) || 0,
        monthly_cost: Number(form.monthly_cost) || 0,
        probability: 0,
        verdict: "pending",
        stage: "discovery",
      });
      setForm(EMPTY);
      setOpen(false);
      onCreated?.(created);
    } catch (e) {
      setError(e?.message || "Write failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2 rounded-none bg-primary font-mono text-[10px] uppercase tracking-[0.18em] text-primary-foreground hover:bg-primary/90">
          <Plus className="h-3.5 w-3.5" strokeWidth={2} /> New vector
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg border-border bg-card">
        <DialogHeader>
          <DialogTitle className="display-xl text-2xl">Log a wealth vector</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pt-2">
          <Field label="Vector name">
            <Input value={form.title} onChange={set("title")} placeholder="Perp funding spread — SOL/BTC" className="rounded-none border-input bg-background/60" />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Class">
              <Select value={form.category} onValueChange={(v) => setForm((f) => ({ ...f, category: v }))}>
                <SelectTrigger className="rounded-none border-input bg-background/60">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(CATEGORY).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Capital required ($)">
              <Input type="number" value={form.capital_required} onChange={set("capital_required")} placeholder="15000" className="rounded-none border-input bg-background/60" />
            </Field>
          </div>
          <Field label="Thesis" hint="What inefficiency is being extracted, and why does it persist?">
            <Textarea value={form.thesis} onChange={set("thesis")} rows={3} className="rounded-none border-input bg-background/60" />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Monthly upside ($)">
              <Input type="number" value={form.monthly_upside} onChange={set("monthly_upside")} className="rounded-none border-input bg-background/60" />
            </Field>
            <Field label="Monthly cost ($)">
              <Input type="number" value={form.monthly_cost} onChange={set("monthly_cost")} className="rounded-none border-input bg-background/60" />
            </Field>
          </div>
          {error && <p className="font-mono text-[10px] text-destructive">{error}</p>}
          <Button onClick={submit} disabled={busy} className="w-full rounded-none font-mono text-[10px] uppercase tracking-[0.2em]">
            {busy ? "Writing…" : "Commit to queue"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}