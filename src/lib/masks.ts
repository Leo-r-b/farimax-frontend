/** Formata placa: ABC1234 → ABC-1234 or ABC1D23 → ABC-1D23 */
export function maskPlaca(value: string): string {
  const clean = value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 7);
  if (clean.length <= 3) return clean;
  return clean.slice(0, 3) + '-' + clean.slice(3);
}

/** Formata CPF: 12345678901 → 123.456.789-01 */
export function maskCpf(value: string): string {
  const clean = value.replace(/\D/g, '').slice(0, 11);
  if (clean.length <= 3) return clean;
  if (clean.length <= 6) return clean.slice(0, 3) + '.' + clean.slice(3);
  if (clean.length <= 9) return clean.slice(0, 3) + '.' + clean.slice(3, 6) + '.' + clean.slice(6);
  return clean.slice(0, 3) + '.' + clean.slice(3, 6) + '.' + clean.slice(6, 9) + '-' + clean.slice(9);
}

/** Formata NF: NF12345 → NF-12345 (aceita prefixo NF ou apenas números) */
export function maskNf(value: string): string {
  // Remove tudo que não é letra ou número
  const clean = value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  // Se começa com letras (NF, NFE, etc.)
  const letters = clean.match(/^[A-Z]+/)?.[0] ?? '';
  const digits = clean.slice(letters.length);
  if (!letters && !digits) return '';
  if (letters && !digits) return letters;
  if (!letters) return digits;
  return letters + '-' + digits;
}
