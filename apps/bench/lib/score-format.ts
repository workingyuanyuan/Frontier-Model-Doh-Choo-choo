export const formatScore = (value: number | null | undefined): string =>
  value == null ? 'N/A' : value.toFixed(1);
