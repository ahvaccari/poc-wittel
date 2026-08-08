export function normalizeCpf(cpf: string): string {
  return cpf.replace(/\D/g, '');
}

function calculateCheckDigit(digits: string, weightStart: number): number {
  const sum = digits
    .split('')
    .reduce((acc, digit, index) => acc + Number(digit) * (weightStart - index), 0);
  const remainder = sum % 11;
  return remainder < 2 ? 0 : 11 - remainder;
}

export function isValidCpf(rawCpf: string): boolean {
  const cpf = normalizeCpf(rawCpf);

  if (cpf.length !== 11) {
    return false;
  }

  if (/^(\d)\1{10}$/.test(cpf)) {
    return false;
  }

  const firstCheckDigit = calculateCheckDigit(cpf.slice(0, 9), 10);
  const secondCheckDigit = calculateCheckDigit(cpf.slice(0, 10), 11);

  return cpf[9] === String(firstCheckDigit) && cpf[10] === String(secondCheckDigit);
}
