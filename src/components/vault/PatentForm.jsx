import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const EMPTY = { patent_number: "", title: "", claims_summary: "", keywords: "" };

export default function PatentForm({ onCreated }) {
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.patent_number.trim() || !form.title.trim()) return;
    setBusy(true);
    try {
      await base44.entities.Patent.create({
        patent_number: form.patent_number.trim(),
        title: form.title.trim(),
        claims_summary: form.claims_summary.trim(),
        keywords: form.keywords.trim(),
        status: "active",
      });
      setForm(EMPTY);
      onCreated();
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-2 sm:grid-cols-2">
      <Input value={form.patent_number} onChange={set("patent_number")} placeholder="US11234567B2" className="h-9 rounded-none font-mono text-[12px]" />
      <Input value={form.title} onChange={set("title")} placeholder="Patent title" className="h-9 rounded-none text-[12px]" />
      <Input value={form.keywords} onChange={set("keywords")} placeholder="Collision keywords, comma separated" className="h-9 rounded-none text-[12px]" />
      <Input value={form.claims_summary} onChange={set("claims_summary")} placeholder="What the claims cover" className="h-9 rounded-none text-[12px]" />
      <div className="sm:col-span-2">
        <Button type="submit" size="sm" disabled={busy} className="rounded-none font-mono text-[9.5px] uppercase tracking-[0.16em]">
          {busy ? "Sealing…" : "Log patent"}
        </Button>
      </div>
    </form>
  );
}