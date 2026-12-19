export function normalizePhone(input) {
  if (typeof input !== 'string' || !/^\+?[0-9 ()-]{10,22}$/.test(input.trim())) return null;
  let digits = input.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}
