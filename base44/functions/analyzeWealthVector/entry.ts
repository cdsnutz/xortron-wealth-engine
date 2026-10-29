import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { scoreVector } from '../../shared/vectorScore.ts';

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 160) : '';
    if (!title) return Response.json({ error: 'title is required' }, { status: 400 });

    const clamp = (n) => Math.max(0, Math.min(100000000, Number(n) || 0));
    const score = await scoreVector(base44, {
      title,
      category: typeof body.category === 'string' ? body.category.slice(0, 40) : 'arbitrage',
      thesis: typeof body.thesis === 'string' ? body.thesis.slice(0, 2000) : '',
      capital_required: clamp(body.capital_required),
      monthly_upside: clamp(body.monthly_upside),
      monthly_cost: clamp(body.monthly_cost)
    });

    return Response.json({ score });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}