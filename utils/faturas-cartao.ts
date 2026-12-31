type CartaoId = string | { _id?: string } | null | undefined;

type DespesaFatura = {
  mesAno: string | Date;
  valor: number;
  valorPago?: number | null;
  cartaoId?: CartaoId;
};

type PagamentoAntecipadoFatura = {
  mesAno: string | Date;
  valor: number;
  cartaoId?: CartaoId;
};

type DespesaPendente = DespesaFatura & {
  formaPagamento?: string;
  dataProjecao?: string | Date | null;
};

export function obterCompetenciaFatura(mesAno: string | Date): string {
  const data = new Date(mesAno);

  if (Number.isNaN(data.getTime())) {
    throw new Error("Competência da fatura inválida.");
  }

  return `${data.getUTCFullYear()}-${String(data.getUTCMonth() + 1).padStart(2, "0")}`;
}

function obterIdCartao(cartaoId: CartaoId): string {
  if (cartaoId && typeof cartaoId === "object") {
    return String(cartaoId._id || "");
  }

  return String(cartaoId || "");
}

export function calcularSaldoFaturasCartao(
  despesas: DespesaFatura[],
  pagamentosAntecipados: PagamentoAntecipadoFatura[]
): number {
  const totaisPorCompetencia = new Map<string, number>();

  for (const despesa of despesas) {
    const competencia = obterCompetenciaFatura(despesa.mesAno);
    const chave = `${competencia}:${obterIdCartao(despesa.cartaoId)}`;
    const saldo = Math.max(
      Number(despesa.valor || 0) - Number(despesa.valorPago || 0),
      0
    );

    totaisPorCompetencia.set(
      chave,
      (totaisPorCompetencia.get(chave) || 0) + saldo
    );
  }

  for (const pagamento of pagamentosAntecipados) {
    const competencia = obterCompetenciaFatura(pagamento.mesAno);
    const chave = `${competencia}:${obterIdCartao(pagamento.cartaoId)}`;
    const total = totaisPorCompetencia.get(chave);

    if (total !== undefined) {
      totaisPorCompetencia.set(
        chave,
        Math.max(total - Number(pagamento.valor || 0), 0)
      );
    }
  }

  return [...totaisPorCompetencia.values()].reduce(
    (total, saldo) => total + saldo,
    0
  );
}

export function calcularTotalAntecipadoFaturas(
  despesas: DespesaPendente[],
  pagamentosAntecipados: PagamentoAntecipadoFatura[]
): number {
  const competenciasComFatura = new Set(
    despesas
      .filter(
        (despesa) =>
          despesa.formaPagamento === "CREDITO" && obterIdCartao(despesa.cartaoId)
      )
      .map((despesa) => {
        const competencia = obterCompetenciaFatura(
          despesa.dataProjecao || despesa.mesAno
        );
        return `${competencia}:${obterIdCartao(despesa.cartaoId)}`;
      })
  );

  return pagamentosAntecipados.reduce((total, pagamento) => {
    const chave = `${obterCompetenciaFatura(pagamento.mesAno)}:${obterIdCartao(pagamento.cartaoId)}`;
    return competenciasComFatura.has(chave)
      ? total + Number(pagamento.valor || 0)
      : total;
  }, 0);
}

export function calcularSaldoDespesasPendentes(
  despesas: DespesaPendente[],
  pagamentosAntecipados: PagamentoAntecipadoFatura[]
): number {
  const despesasDeCartao = despesas.filter(
    (despesa) => despesa.formaPagamento === "CREDITO" && obterIdCartao(despesa.cartaoId)
  );
  const outrasDespesas = despesas.filter(
    (despesa) => !(despesa.formaPagamento === "CREDITO" && obterIdCartao(despesa.cartaoId))
  );

  const saldoOutrasDespesas = outrasDespesas.reduce(
    (saldo, despesa) => {
      if (Number(despesa.valorPago || 0) > 0) {
        return saldo;
      }

      return saldo + Number(despesa.valor || 0);
    },
    0
  );
  const saldoFaturas = calcularSaldoFaturasCartao(
    despesasDeCartao.map((despesa) => ({
      ...despesa,
      mesAno: despesa.dataProjecao || despesa.mesAno,
    })),
    pagamentosAntecipados
  );

  return saldoOutrasDespesas + saldoFaturas;
}
