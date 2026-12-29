interface ReceitaRecebida {
  mesAno: Date | string;
  dataRecebimento?: Date | string | null;
  valorRecebido?: number | null;
}

interface DespesaPaga {
  mesAno: Date | string;
  dataPagamento?: Date | string | null;
  valorPago?: number | null;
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

export function gerarSobrasMesAnterior(
  receitas: readonly ReceitaRecebida[],
  despesas: readonly DespesaPaga[]
): SobraMesAnterior[] {
  const recebidosPorMes = new Map<string, number>();
  const pagosPorMes = new Map<string, number>();

  for (const receita of receitas) {
    const valorRecebido = Number(receita.valorRecebido ?? 0);
    if (valorRecebido <= 0) continue;

    const competencia =
      receita.dataRecebimento
        ? getMonthKey(receita.dataRecebimento)
        : getMonthKey(receita.mesAno);

    recebidosPorMes.set(
      competencia,
      (recebidosPorMes.get(competencia) ?? 0) + valorRecebido
    );
  }

  for (const despesa of despesas) {
    const valorPago = Number(despesa.valorPago ?? 0);
    if (valorPago <= 0) continue;

    const competencia = despesa.dataPagamento
      ? getMonthKey(despesa.dataPagamento)
      : getMonthKey(despesa.mesAno);

    pagosPorMes.set(
      competencia,
      (pagosPorMes.get(competencia) ?? 0) + valorPago
    );
  }

  const mesesComMovimentacao = [
    ...recebidosPorMes.keys(),
    ...pagosPorMes.keys(),
  ].map(getMonthIndex);

  if (!mesesComMovimentacao.length) return [];

  const primeiroMes = Math.min(...mesesComMovimentacao);
  const ultimoMes = Math.max(...mesesComMovimentacao) + 12;
  const saldos: Array<{ mesOrigem: number; valor: number }> = [];
  const sobras: SobraMesAnterior[] = [];

  for (let mesAtual = primeiroMes; mesAtual <= ultimoMes; mesAtual += 1) {
    const competencia = getMonthKeyFromIndex(mesAtual);

    for (let index = saldos.length - 1; index >= 0; index -= 1) {
      if (mesAtual - saldos[index].mesOrigem > 12 || saldos[index].valor <= 0) {
        saldos.splice(index, 1);
      }
    }

    const valorCarregado = saldos.reduce((total, saldo) => total + saldo.valor, 0);

    if (valorCarregado > 0) {
      const [year, month] = competencia.split("-").map(Number);

      sobras.push({
        _id: `sobra-mes-anterior-${competencia}`,
        mesAno: new Date(Date.UTC(year, month - 1, 1, 12)),
        categoria: "MES_ANTERIOR",
        valor: valorCarregado,
        valorRecebido: valorCarregado,
        dataRecebimento: null,
        observacao: "Saldo recebido menos despesas pagas do mês anterior",
        recorrente: false,
        isAutomatico: true,
      });
    }

    const valorRecebido = recebidosPorMes.get(competencia) ?? 0;
    if (valorRecebido > 0) {
      saldos.push({ mesOrigem: mesAtual, valor: valorRecebido });
    }

    let pagamentosRestantes = pagosPorMes.get(competencia) ?? 0;
    saldos.sort((a, b) => a.mesOrigem - b.mesOrigem);

    for (const saldo of saldos) {
      const valorAbatido = Math.min(saldo.valor, pagamentosRestantes);
      saldo.valor -= valorAbatido;
      pagamentosRestantes -= valorAbatido;
      if (pagamentosRestantes <= 0) break;
    }
  }

  return sobras;
}
