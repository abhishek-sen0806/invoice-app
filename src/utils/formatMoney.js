import { getCurrencySymbol } from './authStorage';

export function formatMoney(amount, symbolOverride) {
  const sym = symbolOverride ?? getCurrencySymbol() ?? '$';
  const n = Number(amount);
  if (Number.isNaN(n)) return `${sym}0.00`;
  const formatted = n.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${sym}${formatted}`;
}
