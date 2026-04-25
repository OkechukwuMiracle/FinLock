const CURRENCIES: Record<string, { symbol: string; code: string; locale: string }> = {
  USD: { symbol: '$', code: 'USD', locale: 'en-US' },
  EUR: { symbol: '€', code: 'EUR', locale: 'de-DE' },
  GBP: { symbol: '£', code: 'GBP', locale: 'en-GB' },
  NGN: { symbol: '₦', code: 'NGN', locale: 'en-NG' },
  CAD: { symbol: 'C$', code: 'CAD', locale: 'en-CA' },
  AUD: { symbol: 'A$', code: 'AUD', locale: 'en-AU' },
  JPY: { symbol: '¥', code: 'JPY', locale: 'ja-JP' },
  INR: { symbol: '₹', code: 'INR', locale: 'en-IN' },
};

export function formatCurrency(amount: number, currency = 'USD'): string {
  const cfg = CURRENCIES[currency] || CURRENCIES.USD;
  const absAmount = Math.abs(amount);
  const formatted = absAmount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${cfg.symbol}${formatted}`;
}

export function formatCompact(amount: number, currency = 'USD'): string {
  const cfg = CURRENCIES[currency] || CURRENCIES.USD;
  if (Math.abs(amount) >= 1000000) {
    return `${cfg.symbol}${(amount / 1000000).toFixed(1)}M`;
  }
  if (Math.abs(amount) >= 1000) {
    return `${cfg.symbol}${(amount / 1000).toFixed(1)}K`;
  }
  return formatCurrency(amount, currency);
}

export function getCurrencySymbol(currency = 'USD'): string {
  return (CURRENCIES[currency] || CURRENCIES.USD).symbol;
}

export const AVAILABLE_CURRENCIES = Object.keys(CURRENCIES).map((key) => ({
  code: key,
  symbol: CURRENCIES[key].symbol,
  locale: CURRENCIES[key].locale,
}));
