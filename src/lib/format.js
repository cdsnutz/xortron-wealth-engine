export const money = (n, opts = {}) => {
  const v = Number(n) || 0;
  const abs = Math.abs(v);
  const compact = opts.compact && abs >= 1000;
  return (
    (v < 0 ? "-$" : "$") +
    (compact
      ? new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(abs)
      : new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(abs))
  );
};

export const pct = (n, digits = 0) => `${(Number(n) || 0).toFixed(digits)}%`;

export const CATEGORY = {
  arbitrage: "Algorithmic Arbitrage",
  lead_gen: "Lead Generation",
  micro_saas: "Micro-SaaS",
  api_exploitation: "API Exploitation",
};

export const categoryLabel = (key) => CATEGORY[key] || "Unclassified";