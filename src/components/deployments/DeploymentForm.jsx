import { useState } from "react";
import { Plus } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Field from "@/components/ui-kit/Field";

const KINDS = [
  ["bot", "Bot"],
  ["scraper", "Scraper"],
  ["api_bridge", "API bridge"],
  ["saas_worker", "SaaS worker"],
  ["manual", "Manual"],
];

export default function DeploymentForm({ vectors = [], presetVector, onCreated }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", vector_id: presetVector?.id || "", kind: "bot", capital_deployed: "", stop_loss: "", pivot_point: "", notes: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async () => {
    if (!form.name.trim() || !form.vector_id) {
      setError("Name the asset and bind it to a vector.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const vector = vectors.find((v) => v.id === form.vector_id) || presetVector;
      await base44.entities.Deployment.create({
        name: form.name.trim(),
        vector_id: form.vector_id,
        vector_title: vector?.title || "",
        kind: form.kind,
        status: "queued",
        capital_deployed: Number(form.capital_deployed) || 0,
        stop_loss: Number(form.stop_loss) || 0,
        pivot_point: form.pivot_point.trim(),
        notes: form.notes.trim(),
        run_count: 0,
      });
      setOpen(false);
      setForm({ name: "", vector_id: presetVector?.id || "", kind: "bot", capital_deployed: "", stop_loss: "", pivot_point: "", notes: "" });
      onCreated?.();
    } catch (e) {
      setError(e?.message || "Deployment failed to register.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2 rounded-none bg-primary font-mono text-[10px] uppercase tracking-[0.18em] text-primary-foreground hover:bg-primary/90">
          <Plus className="h-3.5 w-3.5" strokeWidth={2} /> Deploy asset
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg border-border bg-card">
        <DialogHeader>
          <DialogTitle className="display-xl text-2xl">Deploy an asset</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pt-2">
          <Field label="Asset name">
            <Input value={form.name} onChange={set("name")} placeholder="funding-arb-executor" className="rounded-none border-input bg-background/60" />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Bound vector">
              <Select value={form.vector_id} onValueChange={(v) => setForm((f) => ({ ...f, vector_id: v }))}>
                <SelectTrigger className="rounded-none border-input bg-background/60"><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  {vectors.map((v) => <SelectItem key={v.id} value={v.id}>{v.title}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Type">
              <Select value={form.kind} onValueChange={(v) => setForm((f) => ({ ...f, kind: v }))}>
                <SelectTrigger className="rounded-none border-input bg-background/60"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {KINDS.map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Capital deployed ($)">
              <Input type="number" value={form.capital_deployed} onChange={set("capital_deployed")} className="rounded-none border-input bg-background/60" />
            </Field>
            <Field label="Hard stop-loss ($)">
              <Input type="number" value={form.stop_loss} onChange={set("stop_loss")} className="rounded-none border-input bg-background/60" />
            </Field>
          </div>
          <Field label="Pivot point" hint="The condition that forces a strategy change.">
            <Input value={form.pivot_point} onChange={set("pivot_point")} placeholder="Spread < 0.015% for 3 sessions" className="rounded-none border-input bg-background/60" />
          </Field>
          <Field label="Notes">
            <Textarea value={form.notes} onChange={set("notes")} rows={2} className="rounded-none border-input bg-background/60" />
          </Field>
          {error && <p className="font-mono text-[10px] text-destructive">{error}</p>}
          <Button onClick={submit} disabled={busy} className="w-full rounded-none font-mono text-[10px] uppercase tracking-[0.2em]">
            {busy ? "Deploying…" : "Arm and deploy"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}