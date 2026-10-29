import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { discoverVectors } from '../../shared/vectorScore.ts';

const DEFAULT_MARKET =
  'open cross-market sweep: crypto perpetual funding spreads, prediction-market mispricing, micro-SaaS gaps, and API arbitrage';

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const market =
      typeof body.market === 'string' && body.market.trim()
        ? body.market.trim().slice(0, 300)
        : DEFAULT_MARKET;
    const budget = Math.max(0, Math.min(10000000, Number(body.budget) || 5000));

    const result = await discoverVectors(base44, market, budget);
    const candidates = Array.isArray(result?.candidates) ? result.candidates.slice(0, 3) : [];

    const existing = await base44.asServiceRole.entities.WealthVector.list('-created_date', 300);
    const seen = new Set(existing.map((v) => String(v.title || '').toLowerCase().trim()));
    const fresh = candidates.filter((c) => c?.title && !seen.has(String(c.title).toLowerCase().trim()));

    if (!fresh.length) {
      return Response.json({ created: 0, skipped: candidates.length, market });
    }

    const made = await base44.asServiceRole.entities.WealthVector.bulkCreate(
      fresh.map((c) => ({
        title: String(c.title),
        category: c.category,
        thesis: c.thesis || '',
        probability: Number(c.probability) || 0,
        capital_required: Number(c.capital_required) || 0,
        monthly_upside: Number(c.monthly_upside) || 0,
        monthly_cost: Number(c.monthly_cost) || 0,
        pressure_point: c.pressure_point || '',
        first_move: c.first_move || '',
        verdict: (Number(c.probability) || 0) >= 70 ? 'go' : 'no_go',
        stage: 'discovery',
        last_analyzed: new Date().toISOString()
      }))
    );

    return Response.json({
      created: made.length,
      skipped: candidates.length - fresh.length,
      market,
      titles: fresh.map((c) => c.title)
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}