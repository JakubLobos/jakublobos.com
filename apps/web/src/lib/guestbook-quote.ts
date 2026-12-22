/** The quote's type size: longer notes step down so 120 characters still fit the figure. */
export type QuoteSize = 'lg' | 'md' | 'sm';

export function quoteSize(length: number): QuoteSize {
  if (length < 34) return 'lg';
  return length < 70 ? 'md' : 'sm';
}
