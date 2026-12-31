interface ReceitaRecebida {
  mesAno: Date | string;
  valor?: number | null;
}

interface DespesaPaga {
  mesAno: Date | string;
  valor?: number | null;
}

export interface SobraMesAnterior {
  _id: string;
  mesAno: Date;
  categoria: "MES_ANTERIOR";
  valor: number;
  valorRecebido: number;
  dataRecebimento: null;
  observacao: string;
  recorrente: false;
  isAutomatico: true;
}

function getMonthKey(dateValue: Date | string) {
  const date = new Date(dateValue);
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");

  return `${year}-${month}`;
}

function getMonthIndex(monthKey: string) {
  const [year, month] = monthKey.split("-").map(Number);
  return year * 12 + month - 1;
}

function getMonthKeyFromIndex(index: number) {
  const year = Math.floor(index / 12);
  const month = (index % 12) + 1;

  return `${year}-${String(month).padStart(2, "0")}`;
}

function toCents(value: number | null | undefined) {
  return Math.round(Number(value ?? 0) * 100);
}

export function gerarSobrasMesAnterior(
  receitas: readonly ReceitaRecebida[],
  despesas: readonly DespesaPaga[]
): SobraMesAnterior[] {
  const receitasPrevistasPorMes = new Map<string, number>();
  const despesasPrevistasPorMes = new Map<string, number>();

  for (const receita of receitas) {
    const competencia = getMonthKey(receita.mesAno);

    receitasPrevistasPorMes.set(
      competencia,
      (receitasPrevistasPorMes.get(competencia) ?? 0) + toCents(receita.valor)
    );
  }

  for (const despesa of despesas) {
    const competencia = getMonthKey(despesa.mesAno);

    despesasPrevistasPorMes.set(
      competencia,
      (despesasPrevistasPorMes.get(competencia) ?? 0) + toCents(despesa.valor)
    );
  }

  const mesesComMovimentacao = [
    ...receitasPrevistasPorMes.keys(),
    ...despesasPrevistasPorMes.keys(),
  ].map(getMonthIndex);

  if (!mesesComMovimentacao.length) return [];

  const primeiroMes = Math.min(...mesesComMovimentacao);
  const ultimoMes = Math.max(...mesesComMovimentacao) + 12;
  const sobras: SobraMesAnterior[] = [];
  let saldoAcumulado = 0;

  for (let mesAtual = primeiroMes; mesAtual <= ultimoMes; mesAtual += 1) {
    const competencia = getMonthKeyFromIndex(mesAtual);

    if (saldoAcumulado !== 0) {
      const [year, month] = competencia.split("-").map(Number);

      sobras.push({
        _id: `sobra-mes-anterior-${competencia}`,
        mesAno: new Date(Date.UTC(year, month - 1, 1, 12)),
        categoria: "MES_ANTERIOR",
        valor: saldoAcumulado / 100,
        valorRecebido: Math.max(0, saldoAcumulado) / 100,
        dataRecebimento: null,
        observacao: "Saldo recebido menos despesas pagas do mês anterior",
        recorrente: false,
        isAutomatico: true,
      });
    }

    saldoAcumulado +=
      (receitasPrevistasPorMes.get(competencia) ?? 0) -
      (despesasPrevistasPorMes.get(competencia) ?? 0);
  }

  return sobras;
}
