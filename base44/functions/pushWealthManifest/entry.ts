import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const HOUR_MS = 60 * 60 * 1000;

const statusFor = (vector) => {
  if (vector.stage === 'scaling') return 'Scaling';
  if (vector.stage === 'execution') return 'Executing';
  if (vector.stage === 'killed') return 'Killed';
  return 'Discovery';
};

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const sr = base44.asServiceRole;
    const [vectors, entries, manifests] = await Promise.all([
      sr.entities.WealthVector.list('-created_date', 60),
      sr.entities.LedgerEntry.list('-created_date', 500),
      sr.entities.WealthManifest.list('-captured_at', 200)
    ]);

    const existingByVector = new Map(manifests.map((m) => [m.vector_id, m]));
    const now = Date.now();
    const updates = [];
    const creates = [];
    let totalProfit = 0;
    let hourlyDelta = 0;

    for (const vector of vectors) {
      const rows = entries.filter((e) => e.vector_id === vector.id);
      const signed = (e) => (Number(e.amount) || 0) * (e.kind === 'revenue_in' ? 1 : -1);
      const profit = Number(rows.reduce((s, e) => s + signed(e), 0).toFixed(2));
      const delta = Number(
        rows
          .filter((e) => now - new Date(e.created_date).getTime() < HOUR_MS)
          .reduce((s, e) => s + signed(e), 0)
          .toFixed(2)
      );

      totalProfit += profit;
      hourlyDelta += delta;

      const status = statusFor(vector);
      const record = {
        vector_id: vector.id,
        vector: vector.title,
        profit,
        hourly_profit: delta,
        status,
        snapshot: JSON.stringify({ vector: vector.title, profit, status, hourly_profit: delta }),
        captured_at: new Date(now).toISOString()
      };

      const existing = existingByVector.get(vector.id);
      if (existing) updates.push({ id: existing.id, ...record });
      else creates.push(record);
    }

    if (updates.length) await sr.entities.WealthManifest.bulkUpdate(updates);
    if (creates.length) await sr.entities.WealthManifest.bulkCreate(creates);

    return Response.json({
      pushed: updates.length + creates.length,
      total_profit: Number(totalProfit.toFixed(2)),
      hourly_delta: Number(hourlyDelta.toFixed(2)),
      captured_at: new Date(now).toISOString()
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}