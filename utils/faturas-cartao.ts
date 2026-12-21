type DespesaFatura = {
  mesAno: string | Date;
  valor: number;
  valorPago?: number | null;
};

type PagamentoAntecipadoFatura = {
  mesAno: string | Date;
  valor: number;
};

export function obterCompetenciaFatura(mesAno: string | Date): string {
  const data = new Date(mesAno);

  if (Number.isNaN(data.getTime())) {
    throw new Error("Competência da fatura inválida.");
  }

  return `${data.getUTCFullYear()}-${String(data.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function calcularSaldoFaturasCartao(
  despesas: DespesaFatura[],
  pagamentosAntecipados: PagamentoAntecipadoFatura[]
): number {
  const totaisPorCompetencia = new Map<string, number>();

  for (const despesa of despesas) {
    const competencia = obterCompetenciaFatura(despesa.mesAno);
    const saldo = Math.max(
      Number(despesa.valor || 0) - Number(despesa.valorPago || 0),
      0
    );

    totaisPorCompetencia.set(
      competencia,
      (totaisPorCompetencia.get(competencia) || 0) + saldo
    );
  }

  for (const pagamento of pagamentosAntecipados) {
    const competencia = obterCompetenciaFatura(pagamento.mesAno);
    const total = totaisPorCompetencia.get(competencia);

    if (total !== undefined) {
      totaisPorCompetencia.set(
        competencia,
        Math.max(total - Number(pagamento.valor || 0), 0)
      );
    }
  }

  return [...totaisPorCompetencia.values()].reduce(
    (total, saldo) => total + saldo,
    0
  );
}
