const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

/**
 * Os valores chegam da API em centavos (inteiros). Contas são feitas sempre em centavos;
 * só dividimos por 100 na hora de mostrar na tela. Ex.: 18990 -> "R$ 189,90".
 */
export function formatCents(cents: number): string {
  return brl.format(cents / 100);
}
