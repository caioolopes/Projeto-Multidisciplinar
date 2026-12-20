interface Transacao {
  somaValoresReceber: number;
  somaValoresPagar: number;
}

export function balanceSheet(transacoes: Transacao[]): number {
  const totalReceber = transacoes.reduce(
    (total, transacao) => total + transacao.somaValoresReceber,
    0,
  );

  const totalPagar = transacoes.reduce(
    (total, transacao) => total + transacao.somaValoresPagar,
    0,
  );

  return totalReceber - totalPagar;
}
