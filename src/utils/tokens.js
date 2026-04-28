import { SYSTEM_PROMPT } from './api.js';

/** Rough token estimate: ~1 token per 4 characters (English text). */
export function estimateTokens(text) {
  if (!text) return 0;
  return Math.ceil(text.length / 4);
}

/**
 * Estimate the total input tokens for an analysis request.
 * Works with raw rows + column mapping.
 */
export function estimateInputTokens(initialPrompt, rows = [], columns = [], columnMapping = {}) {
  const systemTokens = estimateTokens(SYSTEM_PROMPT);
  const promptTokens = estimateTokens(initialPrompt);

  const activeCols = columns.filter((c) => columnMapping[c] && columnMapping[c] !== 'ignore');
  const tableOverhead = 80 + activeCols.length * 8; // header row overhead per column
  const rowTokens = rows.reduce((sum, row) => {
    const text = activeCols.map((c) => row[c] || '').join(' ');
    return sum + estimateTokens(text) + activeCols.length * 3; // pipe chars
  }, 0);

  return systemTokens + promptTokens + tableOverhead + rowTokens;
}

/**
 * Calculate estimated cost in USD.
 * @param {number} inputTokens
 * @param {number} outputTokens
 * @param {{ inputCost: number, outputCost: number } | null} model — cost per 1M tokens
 */
export function estimateCost(inputTokens, outputTokens, model) {
  if (!model) return null;
  const inputCost  = (inputTokens  / 1_000_000) * model.inputCost;
  const outputCost = (outputTokens / 1_000_000) * model.outputCost;
  return inputCost + outputCost;
}

export function formatCost(usd) {
  if (usd === null || usd === undefined) return '—';
  if (usd < 0.00001) return '< $0.00001';
  if (usd < 0.001)   return `$${usd.toFixed(5)}`;
  return `$${usd.toFixed(4)}`;
}
