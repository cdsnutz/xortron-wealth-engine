import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { secrets } from 'base44:runtime';

const INTENT_KEYWORDS = [
  'wish there was',
  'why is there no',
  'i hate it when',
  'alternative to',
  'too expensive for',
  'missing feature',
];

const ACTORS = [
  { id: 'automation-lab/reddit-scraper', channel: 'reddit' },
  { id: 'automation-lab/google-play-scraper', channel: 'google_play' },
  { id: 'automation-lab/apple-app-store-scraper', channel: 'app_store' },
];

const PRICE_MONTHLY = 19;
const CAPTURE_RATE = 0.005;
const RUN_COST = 120;
const GATE = 70;
const TEXT_KEYS = ['title', 'body', 'text', 'selftext', 'content', 'description', 'comment', 'review', 'reviewText', 'summary', 'subtitle', 'name'];
const URL_KEYS = ['url', 'link', 'permalink', 'reviewUrl', 'postUrl'];
const STOP = new Set(['with', 'that', 'this', 'from', 'have', 'when', 'their', 'there', 'about', 'would', 'could', 'should', 'into', 'your', 'they', 'them', 'than', 'then', 'because', 'which', 'what', 'some', 'very', 'much', 'more', 'most', 'also', 'just', 'only', 'like', 'need', 'make', 'want', 'thing', 'things', 'using', 'use']);

function actorInput(channel, queries, limit, appleTerm) {
  if (channel === 'reddit') {
    return {
      urls: queries.map((q) => `https://www.reddit.com/search/?q=${encodeURIComponent('"' + q + '"')}&type=post`),
      sort: 'relevance',
      timeFilter: 'month',
      maxPostsPerSource: limit,
      deduplicatePosts: true,
    };
  }
  if (channel === 'google_play') {
    return { mode: 'search', searchTerms: queries, maxResults: limit, country: 'US', language: 'en' };
  }
  return { mode: 'search', searchTerm: appleTerm, maxItems: limit, country: 'us' };
}

function harvestText(item, depth = 0) {
  const out = [];
  if (depth > 2 || !item || typeof item !== 'object') return out;
  for (const [key, value] of Object.entries(item)) {
    if (typeof value === 'string' && value.length > 12 && TEXT_KEYS.includes(key)) out.push(value);
    else if (value && typeof value === 'object') out.push(...harvestText(value, depth + 1));
  }
  return out;
}

function harvestUrl(item) {
  for (const key of URL_KEYS) {
    if (typeof item?.[key] === 'string' && item[key].startsWith('http')) return item[key];
  }
  return '';
}

async function runActor(actor, input) {
  const token = secrets.get('APIFY_API_KEY');
  const slug = encodeURIComponent(actor.id.replace('/', '~'));
  const url = `https://api.apify.com/v2/acts/${slug}/run-sync-get-dataset-items?token=${token}&timeout=110`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
    signal: AbortSignal.timeout(130000),
  });
  if (!res.ok) throw new Error(`${actor.id} ${res.status}: ${(await res.text()).slice(0, 180)}`);
  const items = await res.json();
  return Array.isArray(items) ? items : [];
}

function tokens(text) {
  const set = new Set();
  String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, ' ')
    .split(/\s+/)
    .forEach((word) => {
      if (word.length > 4 && !STOP.has(word)) set.add(word);
    });
  return set;
}

function patentHit(gapText, patents) {
  const gap = tokens(gapText);
  for (const patent of patents) {
    const claim = tokens(`${patent.title} ${patent.claims_summary} ${patent.keywords}`);
    let hits = 0;
    for (const token of claim) if (gap.has(token)) hits += 1;
    if (hits >= 2) return `${patent.patent_number} · ${patent.title}`;
  }
  return '';
}

function valuate(confidence, userBase, mentions) {
  const upside = Math.round((userBase || 5000) * CAPTURE_RATE * PRICE_MONTHLY);
  const probability = Math.max(0, Math.min(100, Number(confidence) || 0));
  const ev = Math.round((upside - RUN_COST) * (probability / 100) * (1 + Math.min(mentions, 20) / 20));
  return { monthly_upside: upside, monthly_cost: RUN_COST, probability, ev_score: ev };
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const queries = Array.isArray(body.queries) && body.queries.length
      ? body.queries.slice(0, 8).map((q) => String(q).slice(0, 120))
      : INTENT_KEYWORDS;
    const perActor = Math.max(5, Math.min(50, Number(body.per_actor) || 25));

    const appleTerm = String(body.app_store_term || 'productivity').slice(0, 80);
    const runs = await Promise.allSettled(
      ACTORS.map((actor) => runActor(actor, actorInput(actor.channel, queries, perActor, appleTerm)))
    );
    const failures = [];
    const signals = [];
    const seen = new Set();

    runs.forEach((result, index) => {
      const actor = ACTORS[index];
      if (result.status === 'rejected') {
        failures.push({ actor: actor.id, error: String(result.reason?.message || result.reason).slice(0, 200) });
        return;
      }
      result.value.forEach((item) => {
        const text = harvestText(item).join(' \n ');
        if (!text) return;
        const haystack = text.toLowerCase();
        const keyword = INTENT_KEYWORDS.find((k) => haystack.includes(k));
        if (!keyword) return;
        const sentences = text.split(/(?<=[.!?])\s+/);
        const quote = (sentences.find((s) => s.toLowerCase().includes(keyword)) || text).trim().slice(0, 700);
        const dedupe = quote.toLowerCase().slice(0, 160);
        if (seen.has(dedupe)) return;
        seen.add(dedupe);
        signals.push({ channel: actor.channel, actor: actor.id, keyword, quote, url: harvestUrl(item) });
      });
    });

    if (signals.length === 0) {
      return Response.json({ ok: true, scanned_actors: ACTORS.length, signals: 0, created: 0, failures });
    }

    const corpus = signals.slice(0, 40).map((s, i) => `[${i + 1}] (${s.channel}) ${s.quote}`).join('\n\n');
    const prompt = `You are a market gap analyst for a profit engine. Below are verbatim user complaints scraped from Reddit, Google Play and the App Store. Each was matched on a pain-intent phrase.

Cluster them into at most 6 distinct product gaps. For each gap return:
- title: 6 words or fewer, concrete product name of the gap
- pain_summary: 2 sentences on what users cannot do today
- gap_validated: true only if the complaint is a real unmet need with willing-to-pay demand, not a rant, a support question, or a request for a free feature
- confidence: 0-100 probability that a paid product closes this gap
- user_base_estimate: integer estimate of how many people share this pain
- rationale: one hard-eyed sentence on the asymmetry and what would kill it
- evidence: up to 3 of the numbered complaints that prove it, quoted verbatim

Be ruthless: reject anything vague, one-off, or already solved by a dominant incumbent.

COMPLAINTS:
${corpus}`;

    const schema = {
      type: 'object',
      properties: {
        gaps: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              pain_summary: { type: 'string' },
              gap_validated: { type: 'boolean' },
              confidence: { type: 'number' },
              user_base_estimate: { type: 'number' },
              rationale: { type: 'string' },
              evidence: { type: 'array', items: { type: 'string' } },
            },
            required: ['title', 'pain_summary', 'gap_validated', 'confidence', 'user_base_estimate'],
          },
        },
      },
      required: ['gaps'],
    };

    const analysis = await base44.asServiceRole.integrations.Core.InvokeLLM({ prompt, response_json_schema: schema });
    const gaps = Array.isArray(analysis?.gaps) ? analysis.gaps.slice(0, 6) : [];

    const { items: patents } = await base44.asServiceRole.entities.Patent.filter({}, { limit: 300 });
    const { items: existing } = await base44.asServiceRole.entities.PotentialOpportunity.filter({}, { limit: 300 });
    const known = new Set(existing.map((o) => String(o.title).toLowerCase().trim()));

    const records = [];
    gaps.forEach((gap) => {
      const title = String(gap.title || '').trim().slice(0, 120);
      if (!title || known.has(title.toLowerCase())) return;
      const mentions = signals.filter((s) => (gap.evidence || []).some((e) => String(e).includes(s.quote.slice(0, 60)))).length || 1;
      const patent = patentHit(`${title} ${gap.pain_summary} ${gap.rationale || ''}`, patents);
      const money = valuate(gap.confidence, gap.user_base_estimate, mentions);
      const validated = gap.gap_validated === true;
      const status = patent ? 'patent_blocked' : validated ? 'pending_mvp' : 'rejected';
      const verdict = !validated ? 'no_go' : money.probability >= GATE && !patent ? 'go' : 'pending';
      const first = (gap.evidence && gap.evidence[0]) || '';
      const sourceSignal = signals.find((s) => first && first.includes(s.quote.slice(0, 40))) || signals[0];
      records.push({
        title,
        pain_summary: String(gap.pain_summary || '').slice(0, 1200),
        source_channel: 'mixed',
        source_actor: sourceSignal?.actor || 'apify',
        verbatim_quote: String(first || sourceSignal?.quote || '').slice(0, 900),
        intent_keyword: sourceSignal?.keyword || '',
        mention_count: mentions,
        evidence: (gap.evidence || []).slice(0, 3).map((e) => String(e).slice(0, 400)),
        user_base_estimate: Math.round(Number(gap.user_base_estimate) || 0),
        confidence: money.probability,
        gap_validated: validated,
        validation_note: String(gap.rationale || '').slice(0, 900),
        patent_block: Boolean(patent),
        patent_match: patent,
        ...money,
        verdict,
        status,
        captured_at: new Date().toISOString(),
      });
      known.add(title.toLowerCase());
    });

    const created = records.length
      ? await base44.asServiceRole.entities.PotentialOpportunity.bulkCreate(records)
      : [];

    return Response.json({
      ok: true,
      scanned_actors: ACTORS.length,
      signals: signals.length,
      gaps_found: gaps.length,
      created: created.length,
      blocked: records.filter((r) => r.patent_block).map((r) => r.patent_match),
      queued: records.filter((r) => r.status === 'pending_mvp').length,
      failures,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}