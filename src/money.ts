export function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatCost(amount: number): string {
  if (amount === 0) return "$0.0000";
  return `$${amount.toFixed(4)}`;
}
