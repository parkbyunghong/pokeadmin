export function formatKRW(amount: number): string {
  return `${amount.toLocaleString('ko-KR')}원`;
}

export function formatPhoneMask(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 11) {
    return `${digits.slice(0, 3)}-${digits[3]}***-${digits.slice(7)}`;
  }
  return raw;
}

export function normalizeDigits(value: string): string {
  return value.replace(/\D/g, '');
}
