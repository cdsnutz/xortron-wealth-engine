import { useState } from "react";
import { Plus } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Field from "@/components/ui-kit/Field";

const KINDS = [
  ["revenue_in", "Revenue in"],
  ["capital_out", "Capital out"],
  ["loss", "Loss"],
];

export default function EntryForm({ vectors = [], presetVector, onCreated }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ kind: "revenue_in", amount: "", memo: "", vector_id: presetVector?.id || "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    const amount = Number(form.amount);
    if (!amount || amount <= 0) {
      setError("Amount must be a positive number.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const vector = vectors.find((v) => v.id === form.vector_id) || presetVector;
      await base44.entities.LedgerEntry.create({
        kind: form.kind,
        amount,
        memo: form.memo.trim(),
        vector_id: form.vector_id,
        vector_title: vector?.title || "",
        occurred: new Date().toISOString().slice(0, 10),
      });
      setOpen(false);
      setForm({ kind: "revenue_in", amount: "", memo: "", vector_id: presetVector?.id || "" });
      onCreated?.();
    } catch (e) {
      setError(e?.message || "Entry rejected.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2 rounded-none bg-primary font-mono text-[10px] uppercase tracking-[0.18em] text-primary-foreground hover:bg-primary/90">
          <Plus className="h-3.5 w-3.5" strokeWidth={2} /> Book entry
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md border-border bg-card">
        <DialogHeader>
          <DialogTitle className="display-xl text-2xl">Book a ledger entry</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pt-2">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Direction">
              <Select value={form.kind} onValueChange={(v) => setForm((f) => ({ ...f, kind: v }))}>
                <SelectTrigger className="rounded-none border-input bg-background/60"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {KINDS.map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Amount ($)">
              <Input type="number" value={form.amount} onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))} placeholder="4800" className="rounded-none border-input bg-background/60" />
            </Field>
          </div>
          <Field label="Attributed vector">
            <Select value={form.vector_id} onValueChange={(v) => setForm((f) => ({ ...f, vector_id: v }))}>
              <SelectTrigger className="rounded-none border-input bg-background/60"><SelectValue placeholder="Unattributed" /></SelectTrigger>
              <SelectContent>
                {vectors.map((v) => <SelectItem key={v.id} value={v.id}>{v.title}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Memo">
            <Input value={form.memo} onChange={(e) => setForm((f) => ({ ...f, memo: e.target.value }))} placeholder="Week 12 settlement" className="rounded-none border-input bg-background/60" />
          </Field>
          {error && <p className="font-mono text-[10px] text-destructive">{error}</p>}
          <Button onClick={submit} disabled={busy} className="w-full rounded-none font-mono text-[10px] uppercase tracking-[0.2em]">
            {busy ? "Booking…" : "Record"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}