const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

/**
 * Os valores chegam da API em centavos (inteiros). Contas são feitas sempre em centavos;
 * só dividimos por 100 na hora de mostrar na tela. Ex.: 18990 -> "R$ 189,90".
 */
export function formatCents(cents: number): string {
  return brl.format(cents / 100);
}

/**
 * Converte o texto digitado no formulário ("189,90", "R$ 1.234,56", "10") em centavos,
 * sem passar por número decimal (evita erro de ponto flutuante).
 * Devolve null se o texto não for um valor válido.
 */
export function parseReaisToCents(text: string): number | null {
  let value = text.replace(/\s|R\$/g, '');
  if (value.includes(',')) {
    value = value.replace(/\./g, '').replace(',', '.'); // "1.234,56" -> "1234.56"
  } else if (!/^\d+\.\d{1,2}$/.test(value)) {
    value = value.replace(/\./g, ''); // "1.234" -> "1234" (ponto de milhar)
  }
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(value);
  if (!match) return null;
  const [, reais, centavos = ''] = match;
  return Number(reais) * 100 + Number(centavos.padEnd(2, '0'));
}

/** Centavos para o texto do campo de preço: 18990 -> "189,90". */
export function centsToInput(cents: number): string {
  return `${Math.floor(cents / 100)},${String(cents % 100).padStart(2, '0')}`;
}
