// Keep the published currency and period separate from verified annual EUR pay.
const amount = String.raw`\b\d{1,3}(?:[., ]\d{3})+(?:[.,]\d{1,2})?|\b\d+(?:[.,]\d+)?[kK]?\b`;
const currency = String.raw`(?:[$€£]|\b(?:USD|EUR|GBP|RON|Lei|CAD|CHF|PLN)\b)`;
const value = `(?:${currency}\\s*)?(?:${amount})(?:\\s*${currency})?`;
const figures = new RegExp(
  `${value}(?:\\s*(?:[-–—]|to|and)\\s*${value})?`,
  "gi",
);
const salaryLabel =
  /\b(?:salary|salaries|compensation|comp|base pay|pay range|hourly rate|salariu(?:l)?)\b/i;

export function publishedPay(text: string): string | null {
  const compact = text.replace(/\s+/g, " ");
  for (const match of compact.matchAll(figures)) {
    const raw = match[0].trim();
    if (!new RegExp(currency, "i").test(raw)) continue;
    const before = compact.slice(Math.max(0, match.index - 110), match.index);
    const context = before.split(/[.!?;] /).pop()!;
    if (
      !salaryLabel.test(context) ||
      /\b(?:bonus|equity|budget|donations?|funding|allowance|stipend|match)\b/i.test(
        context,
      )
    )
      continue;
    const period = compact
      .slice(match.index + match[0].length)
      .match(/^\s*(?:\/\s*|per\s+)(?:hour|hr|month|year|annum|day)\b/i);
    return raw + (period?.[0] ?? "");
  }
  return null;
}
