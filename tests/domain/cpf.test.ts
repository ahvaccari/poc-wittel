import { isValidCpf, normalizeCpf } from '../../src/domain/cpf';

describe('isValidCpf', () => {
  it('aceita um CPF válido conhecido', () => {
    expect(isValidCpf('52998224725')).toBe(true);
  });

  it('aceita um CPF válido com máscara (pontos e traço)', () => {
    expect(isValidCpf('529.982.247-25')).toBe(true);
  });

  it('rejeita CPF com todos os dígitos iguais', () => {
    expect(isValidCpf('11111111111')).toBe(false);
    expect(isValidCpf('00000000000')).toBe(false);
  });

  it('rejeita CPF com dígito verificador incorreto', () => {
    expect(isValidCpf('52998224724')).toBe(false);
  });

  it('rejeita CPF com tamanho diferente de 11 dígitos', () => {
    expect(isValidCpf('1234567890')).toBe(false);
    expect(isValidCpf('123456789012')).toBe(false);
  });

  it('rejeita CPF vazio ou com caracteres não numéricos além da máscara', () => {
    expect(isValidCpf('')).toBe(false);
    expect(isValidCpf('abc.def.ghi-jk')).toBe(false);
  });
});

describe('normalizeCpf', () => {
  it('remove pontos e traço, mantendo apenas os dígitos', () => {
    expect(normalizeCpf('529.982.247-25')).toBe('52998224725');
  });

  it('mantém CPF já sem máscara inalterado', () => {
    expect(normalizeCpf('52998224725')).toBe('52998224725');
  });
});
