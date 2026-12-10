import { describe, expect, it } from 'vitest';
import { centsToInput, formatCents, parseReaisToCents } from '@/lib/money';

describe('formatCents', () => {
  it('formata centavos em reais', () => {
    // O Intl usa um espaço especial (não separável) depois do "R$".
    expect(formatCents(18990).replace(/\s/g, ' ')).toBe('R$ 189,90');
    expect(formatCents(10 + 20).replace(/\s/g, ' ')).toBe('R$ 0,30');
  });
});

describe('parseReaisToCents', () => {
  it.each([
    ['189,90', 18990],
    ['R$ 1.234,56', 123456],
    ['10', 1000],
    ['0,1', 10],
    ['0,30', 30],
    ['189.90', 18990],
    ['1.234', 123400],
  ])('"%s" vira %i centavos', (text, cents) => {
    expect(parseReaisToCents(text)).toBe(cents);
  });

  it.each(['', 'abc', '-5', '1,234', '10,5,0'])('"%s" é inválido', (text) => {
    expect(parseReaisToCents(text)).toBeNull();
  });
});

describe('centsToInput', () => {
  it('faz o caminho de volta para o campo do formulário', () => {
    expect(centsToInput(18990)).toBe('189,90');
    expect(centsToInput(5)).toBe('0,05');
  });
});
