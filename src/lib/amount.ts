/** Decimal places of a currency: 2 for PLN, 0 for JPY. */
export function currencyDigits(currency: string): number {
  try {
    return new Intl.NumberFormat('pl-PL', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2;
  } catch {
    return 2;
  }
}

/**
 * Turns what a person typed ("1 234,50") into the text sent to the backend ("1234.50").
 * Null when it is not an amount. Works on text, because 0.1 + 0.2 is not 0.3 for a computer.
 */
export function parseAmount(text: string, currency: string, allowNegative = false): string | null {
  const value = text.replace(/[\s\u00a0\u202f]/g, '').replace('\u2212', '-').replace(',', '.');
  const match = /^(-?)(\d{1,15})(?:\.(\d+))?$/.exec(value);
  if (!match || (match[1] && !allowNegative)) return null;
  if ((match[3]?.length ?? 0) > currencyDigits(currency)) return null;
  return /[1-9]/.test(value) ? value : null;
}
