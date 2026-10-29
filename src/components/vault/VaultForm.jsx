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
  ["api_key", "API key"],
  ["wallet", "Wallet"],
  ["dataset", "Dataset"],
  ["contract", "Contract"],
];

export default function VaultForm({ onCreated }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ label: "", provider: "", kind: "api_key", identifier: "", notes: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async () => {
    if (!form.label.trim()) {
      setError("Every entry needs a handle.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await base44.entities.VaultEntry.create({
        label: form.label.trim(),
        provider: form.provider.trim(),
        kind: form.kind,
        identifier: form.identifier.trim(),
        status: "active",
        last_rotated: new Date().toISOString().slice(0, 10),
        notes: form.notes.trim(),
      });
      setOpen(false);
      setForm({ label: "", provider: "", kind: "api_key", identifier: "", notes: "" });
      onCreated?.();
    } catch (e) {
      setError(e?.message || "Vault write refused.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2 rounded-none bg-primary font-mono text-[10px] uppercase tracking-[0.18em] text-primary-foreground hover:bg-primary/90">
          <Plus className="h-3.5 w-3.5" strokeWidth={2} /> Register asset
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md border-border bg-card">
        <DialogHeader>
          <DialogTitle className="display-xl text-2xl">Vault entry</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pt-2">
          <Field label="Handle">
            <Input value={form.label} onChange={set("label")} placeholder="VENUE_A_EXECUTION" className="rounded-none border-input bg-background/60" />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Provider">
              <Input value={form.provider} onChange={set("provider")} placeholder="Kraken" className="rounded-none border-input bg-background/60" />
            </Field>
            <Field label="Kind">
              <Select value={form.kind} onValueChange={(v) => setForm((f) => ({ ...f, kind: v }))}>
                <SelectTrigger className="rounded-none border-input bg-background/60"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {KINDS.map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
          </div>
          <Field label="Public identifier" hint="Wallet address, key prefix, or reference. Never the raw secret.">
            <Input value={form.identifier} onChange={set("identifier")} placeholder="0x8f2c…a41b" className="num rounded-none border-input bg-background/60 text-[12px]" />
          </Field>
          <Field label="Notes">
            <Textarea value={form.notes} onChange={set("notes")} rows={2} className="rounded-none border-input bg-background/60" />
          </Field>
          {error && <p className="font-mono text-[10px] text-destructive">{error}</p>}
          <Button onClick={submit} disabled={busy} className="w-full rounded-none font-mono text-[10px] uppercase tracking-[0.2em]">
            {busy ? "Sealing…" : "Seal entry"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}