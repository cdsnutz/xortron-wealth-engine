import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { discoverVectors } from '../../shared/vectorScore.ts';

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const market = typeof body.market === 'string' ? body.market.trim().slice(0, 300) : '';
    if (!market) return Response.json({ error: 'market is required' }, { status: 400 });

    const budget = Math.max(0, Math.min(10000000, Number(body.budget) || 5000));
    const result = await discoverVectors(base44, market, budget);
    const candidates = Array.isArray(result?.candidates) ? result.candidates.slice(0, 3) : [];

    return Response.json({ candidates });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}