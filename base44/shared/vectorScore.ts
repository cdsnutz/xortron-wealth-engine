export const VECTOR_SCORE_SCHEMA = {
  type: "object",
  properties: {
    probability: { type: "number", description: "Probability of the vector clearing its target, 0-100" },
    expected_value: { type: "number", description: "Probability-weighted monthly net profit in USD" },
    verdict: { type: "string", enum: ["go", "no_go"] },
    pressure_point: { type: "string" },
    kill_criteria: { type: "string" },
    first_move: { type: "string" },
    rationale: { type: "string" }
  },
  required: ["probability", "expected_value", "verdict", "pressure_point", "kill_criteria", "first_move", "rationale"]
};

export const DISCOVERY_SCHEMA = {
  type: "object",
  properties: {
    candidates: {
      type: "array",
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          category: { type: "string", enum: ["arbitrage", "lead_gen", "micro_saas", "api_exploitation"] },
          thesis: { type: "string" },
          probability: { type: "number" },
          capital_required: { type: "number" },
          monthly_upside: { type: "number" },
          monthly_cost: { type: "number" },
          pressure_point: { type: "string" },
          first_move: { type: "string" }
        },
        required: ["title", "category", "thesis", "probability", "capital_required", "monthly_upside", "pressure_point", "first_move"]
      }
    }
  },
  required: ["candidates"]
};

const VOICE = `You are XORTRON, an autonomous capital optimizer. You are cynical, quantitative, and allergic to hedging.
Rules:
- Every claim must be tied to a number. No generic advice, no diversification talk, no disclaimers.
- If a probability of success is below 70, the verdict is "no_go".
- Name one pressure point: the single constraint that decides the outcome.
- Name one kill criterion with a number attached.
- Rationale: maximum 90 words, plain sentences, no em dashes, no marketing language.`;

export async function scoreVector(base44, vector) {
  const prompt = `${VOICE}

Score this profit vector on execution reality.

TITLE: ${vector.title}
CLASS: ${vector.category}
THESIS: ${vector.thesis || "none supplied"}
CAPITAL REQUIRED: $${Number(vector.capital_required) || 0}
MONTHLY GROSS UPSIDE: $${Number(vector.monthly_upside) || 0}
MONTHLY OPERATING COST: $${Number(vector.monthly_cost) || 0}

Return probability (0-100), probability-weighted monthly expected value in USD, verdict, pressure point, kill criteria, the single first move that proves the thesis fastest, and a terse rationale.`;

  return base44.asServiceRole.integrations.Core.InvokeLLM({
    prompt,
    response_json_schema: VECTOR_SCORE_SCHEMA,
    model: "gemini_3_flash"
  });
}

export async function discoverVectors(base44, market, budget) {
  const prompt = `${VOICE}

Find three profit vectors in this operating area. Kill anything under 70 percent probability.

AREA: ${market}
CAPITAL CEILING: $${Number(budget) || 5000}

For each candidate give title, category (arbitrage, lead_gen, micro_saas, api_exploitation), thesis, probability, capital required, monthly upside, monthly cost, pressure point, and first move. Rank them strongest first.`;

  return base44.asServiceRole.integrations.Core.InvokeLLM({
    prompt,
    response_json_schema: DISCOVERY_SCHEMA,
    model: "gemini_3_flash"
  });
}