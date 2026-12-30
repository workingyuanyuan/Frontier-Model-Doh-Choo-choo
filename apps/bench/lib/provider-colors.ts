/**
 * One colour per provider, shared by the leaderboard and the cost charts so a
 * row and its chart point can be matched by eye.
 */
const PROVIDER_COLORS: Record<string, string> = {
  openai: '#2563eb',
  anthropic: '#c2410c',
  google: '#7c3aed',
  xai: '#111827',
  alibaba: '#0891b2',
  deepseek: '#059669',
  zai: '#db2777',
  minimax: '#ca8a04',
  meta: '#4f46e5',
  moonshot: '#0f766e',
  nvidia: '#65a30d',
  'thinking-machines': '#9333ea',
  xiaomi: '#e11d48',
};

export const providerColor = (providerId: string): string =>
  PROVIDER_COLORS[providerId] ?? '#64748b';
