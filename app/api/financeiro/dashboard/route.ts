//api/financeiro/dashboard/route.ts
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import ReceitaPrevista from "@/models/ReceitaPrevista";
import ReceitaRealizada from "@/models/ReceitaRealizada";
import DespesaPrevista from "@/models/DespesaPrevista";
import PagamentoAntecipadoFatura from "@/models/PagamentoAntecipadoFatura";
import { criarChaveCategoriaDespesa } from "@/constants/categorias-despesas";
import { gerarSobrasMesAnterior } from "@/lib/financeiro/sobras-mes-anterior";
import {
  calcularSaldoDespesasPendentes,
  calcularTotalAntecipadoFaturas,
} from "@/utils/faturas-cartao";

export const runtime = "nodejs";

function getMesAnoFormatted(date: Date): string {
  const d = new Date(date);

  // força "meio-dia UTC" para evitar rollback de timezone
  d.setUTCHours(12, 0, 0, 0);

  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, "0");

  return `${year}-${month}`;
}

function getValorReceitaPrevista(receita: {
  valor: number;
}) {
  return Number(receita.valor ?? 0);
}

function getValorReceitaRecebida(receita: {
  valorRecebido?: number | null;
}) {
  return Number(receita.valorRecebido ?? 0);
}

function getCompetenciaReceitaRecebida(receita: {
  mesAno: Date;
  dataRecebimento?: Date | string | null;
  valorRecebido?: number | null;
}) {
  if (
    Number(receita.valorRecebido ?? 0) > 0 &&
    receita.dataRecebimento
  ) {
    return getMesAnoFormatted(new Date(receita.dataRecebimento));
  }

  return getMesAnoFormatted(receita.mesAno);
}

function getValorDespesaPrevista(despesa: {
  valor: number;
}) {
  return Number(despesa.valor ?? 0);
}

export async function GET(req: Request) {
  try {
    await connectDB();

    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json(
        {
          success: false,
          message: "Usuário não autenticado",
        },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);

    const filterType = searchParams.get("filterType") || "month";

    const month = searchParams.get("month");
    const year = searchParams.get("year");
    const startMonth = searchParams.get("startMonth");
    const endMonth = searchParams.get("endMonth");

    let filtroMesAno: any = {};
    let dataInicio: Date;
    let dataFim: Date;

    // =========================
    // FILTRO MENSAL
    // =========================

    if (filterType === "month" && month) {
      const [ano, mes] = month.split("-").map(Number);

      dataInicio = new Date(Date.UTC(ano, mes - 1, 1, 0, 0, 0, 0));

      dataFim = new Date(Date.UTC(ano, mes, 0, 23, 59, 59, 999));

      filtroMesAno = {
        $gte: dataInicio,
        $lte: dataFim,
      };
    }

    // =========================
    // FILTRO ANUAL
    // =========================

    else if (filterType === "year" && year) {
      dataInicio = new Date(Date.UTC(Number(year), 0, 1));

      dataFim = new Date(
        Date.UTC(Number(year), 11, 31, 23, 59, 59, 999)
      );

      filtroMesAno = {
        $gte: dataInicio,
        $lte: dataFim,
      };
    }

    // =========================
    // FILTRO PERÍODO
    // =========================

    else if (
      filterType === "day" &&
      startMonth &&
      endMonth
    ) {
      const [anoInicio, mesInicio] =
        startMonth.split("-").map(Number);

      const [anoFim, mesFim] =
        endMonth.split("-").map(Number);

      dataInicio = new Date(
        Date.UTC(anoInicio, mesInicio - 1, 1)
      );

      dataFim = new Date(
        Date.UTC(
          anoFim,
          mesFim - 1,
          new Date(
            Date.UTC(anoFim, mesFim, 0)
          ).getUTCDate(),
          23,
          59,
          59,
          999
        )
      );

      filtroMesAno = {
        $gte: dataInicio,
        $lte: dataFim,
      };
    }

    // =========================
    // PADRÃO
    // =========================

    else {
      dataFim = new Date();

      dataInicio = new Date();
      dataInicio.setMonth(dataInicio.getMonth() - 6);

      filtroMesAno = {
        $gte: dataInicio,
        $lte: dataFim,
      };
    }

    // =========================
    // BUSCA DADOS
    // =========================

    const query = {
      userId: session.user.id,
      mesAno: filtroMesAno,
    };

    console.log("Filtro utilizado:");
    console.log(JSON.stringify(query, null, 2));

    const receitasPrevistasQuery = {
      userId: session.user.id,
      $or: [
        { mesAno: filtroMesAno },
        { dataRecebimento: filtroMesAno },
      ],
    };

    const [
      receitasPrevistasPeriodo,
      receitas_realizadas,
      despesas_previstas,
      todasReceitasPrevistas,
      todasDespesasPrevistas,
      pagamentos_antecipados,
    ] = await Promise.all([
      ReceitaPrevista.find(receitasPrevistasQuery),
      ReceitaRealizada.find(query),
      DespesaPrevista.find(query),
      ReceitaPrevista.find({ userId: session.user.id }),
      DespesaPrevista.find({ userId: session.user.id }),
      PagamentoAntecipadoFatura.find({
        userId: session.user.id,
        mesAno: filtroMesAno,
      }),
    ]);

    const sobrasMesAnterior = gerarSobrasMesAnterior(
      todasReceitasPrevistas,
      todasDespesasPrevistas
    );
    const inicioMesFiltro = getMesAnoFormatted(dataInicio);
    const fimMesFiltro = getMesAnoFormatted(dataFim);
    const sobrasNoPeriodo = sobrasMesAnterior.filter((sobra) => {
      const competencia = getMesAnoFormatted(sobra.mesAno);
      return competencia >= inicioMesFiltro && competencia <= fimMesFiltro;
    });
    const receitas_previstas = [
      ...receitasPrevistasPeriodo,
      ...sobrasNoPeriodo,
    ];

    console.log(
      despesas_previstas.map((d) => ({
        id: d._id.toString(),
        valor: getValorDespesaPrevista(d),
        mesAno: d.mesAno,
        ativa: d.ativa,
        recorrente: d.recorrente,
        categoria: d.categoria,
        observacao: d.observacao,
      }))
    );

    console.log(
      "DESPESAS DE JULHO",
      despesas_previstas
        .filter((d) => getMesAnoFormatted(d.mesAno) === "2026-07")
        .map((d) => ({
          id: d._id.toString(),
          valor: getValorDespesaPrevista(d),
          categoria: d.categoria,
          vencimento: d.dataVencimento,
          mesAno: d.mesAno,
        }))
    );

    console.log(
      "TOTAL JULHO:",
      despesas_previstas
        .filter((d) => getMesAnoFormatted(d.mesAno) === "2026-07")
        .reduce((s, d) => s + getValorDespesaPrevista(d), 0)
    );

    console.log(
      receitas_previstas.map((r) => ({
        id: r._id,
        valor: r.valor,
        mesAno: r.mesAno,
        mesFormatado: getMesAnoFormatted(r.mesAno),
      }))
    );

    console.log(
      "TOTAL RECEITA PREVISTA:",
      receitas_previstas.reduce(
        (s, r) => s + getValorReceitaPrevista(r),
        0
      )
    );

    // =========================
    // TOTAIS
    // =========================

    const totalReceitaPrevista = receitas_previstas.reduce(
      (acc, r) => {
        const mesReceita = getMesAnoFormatted(r.mesAno);
        if (
          mesReceita >= getMesAnoFormatted(dataInicio) &&
          mesReceita <= getMesAnoFormatted(dataFim)
        ) {
          return acc + getValorReceitaPrevista(r);
        }
        return acc;
      },
      0
    );

    const totalReceitaRecebida = receitas_previstas.reduce(
      (acc, r) => {
        if (
          getCompetenciaReceitaRecebida(r) >= getMesAnoFormatted(dataInicio) &&
          getCompetenciaReceitaRecebida(r) <= getMesAnoFormatted(dataFim)
        ) {
          return acc + getValorReceitaRecebida(r);
        }
        return acc;
      },
      0
    );

    const totalReceitaRealizada =
      receitas_realizadas.reduce(
        (acc, r) => acc + r.valor,
        0
      );

    const despesasParaCalculo = despesas_previstas.map((despesa) => ({
      mesAno: despesa.mesAno,
      valor: Number(despesa.valor || 0),
      valorPago: despesa.valorPago,
      formaPagamento: despesa.formaPagamento,
      cartaoId: despesa.cartaoId ? String(despesa.cartaoId) : null,
    }));
    const pagamentosAntecipadosParaCalculo = pagamentos_antecipados.map(
      (pagamento) => ({
        mesAno: pagamento.mesAno,
        valor: Number(pagamento.valor || 0),
        cartaoId: String(pagamento.cartaoId),
      })
    );
    const totalDespesaAntecipada = calcularTotalAntecipadoFaturas(
      despesasParaCalculo,
      pagamentosAntecipadosParaCalculo
    );
    const totalDespesaPaga = despesas_previstas
      .filter((d) => d.valorPago)
      .reduce(
        (acc, d) => acc + (d.valorPago || 0),
        0
      ) + totalDespesaAntecipada;
      const totalDespesaPendente = calcularSaldoDespesasPendentes(
        despesasParaCalculo,
        pagamentosAntecipadosParaCalculo
      );
      const totalDespesaPrevista = totalDespesaPaga + totalDespesaPendente;
    // =========================
    // GRÁFICO
    // =========================

    const dadosPorMes: Record<string, any> = {};

    const initMes = (mesAno: string) => {
      if (!dadosPorMes[mesAno]) {
        dadosPorMes[mesAno] = {
          mes: mesAno,
          receitaPrevista: 0,
          receitaRecebida: 0,
          receitaRealizada: 0,
          despesaPrevista: 0,
          despesaPaga: 0,
        };
      }
    };

    receitas_previstas.forEach((r) => {
      const mesAno = getMesAnoFormatted(r.mesAno);
      if (
        mesAno >= getMesAnoFormatted(dataInicio) &&
        mesAno <= getMesAnoFormatted(dataFim)
      ) {
        initMes(mesAno);
        dadosPorMes[mesAno].receitaPrevista += getValorReceitaPrevista(r);
      }

      const competenciaRecebida =
        getCompetenciaReceitaRecebida(r);
      initMes(competenciaRecebida);
      dadosPorMes[competenciaRecebida].receitaRecebida +=
        getValorReceitaRecebida(r);
    });

    receitas_realizadas.forEach((r) => {
      const mesAno = getMesAnoFormatted(r.mesAno);

      initMes(mesAno);

      dadosPorMes[mesAno].receitaRealizada += r.valor;
    });

    despesas_previstas.forEach((d) => {
      const mesAno = getMesAnoFormatted(d.mesAno);

      initMes(mesAno);

      if (d.valorPago != null) {
        dadosPorMes[mesAno].despesaPaga += Number(d.valorPago);
      }
    });

    Object.keys(dadosPorMes).forEach((mesAno) => {
      const despesasDoMes = despesasParaCalculo.filter(
        (despesa) => getMesAnoFormatted(new Date(despesa.mesAno)) === mesAno
      );
      const pagamentosDoMes = pagamentosAntecipadosParaCalculo.filter(
        (pagamento) => getMesAnoFormatted(new Date(pagamento.mesAno)) === mesAno
      );

      dadosPorMes[mesAno].despesaPaga += calcularTotalAntecipadoFaturas(
        despesasDoMes,
        pagamentosDoMes
      );
      dadosPorMes[mesAno].despesaPrevista =
        dadosPorMes[mesAno].despesaPaga +
        calcularSaldoDespesasPendentes(despesasDoMes, pagamentosDoMes);
    });

    const dadosGraficoMes = Object.values(
      dadosPorMes
    ).sort((a, b) => a.mes.localeCompare(b.mes));

    // =========================
    // MESES DISPONÍVEIS
    // =========================

    const receitasPrevistasMeses =
      await ReceitaPrevista.distinct(
        "mesAno",
        { userId: session.user.id }
      );

    const receitasRealizadasMeses =
      await ReceitaRealizada.distinct(
        "mesAno",
        { userId: session.user.id }
      );

    const despesasPrevistasMeses =
      await DespesaPrevista.distinct(
        "mesAno",
        { userId: session.user.id }
      );

    const mesesDisponiveis = [
      ...new Set(
        [
          ...receitasPrevistasMeses,
          ...receitasRealizadasMeses,
          ...despesasPrevistasMeses,
          ...sobrasMesAnterior.map((sobra) => sobra.mesAno),
        ]
          .filter(Boolean)
          .map((data) => {
            if (typeof data === "string") {
              const [ano, mes] = data.split("-");
              return `${ano}-${String(mes).padStart(2, "0")}`;
            }

            return getMesAnoFormatted(new Date(data));
          })
      ),
    ].sort((a, b) => b.localeCompare(a));

    // =========================
    // CATEGORIAS
    // =========================

    const gastosPorCategoria: Record<string, number> = {};
    const gastosPorCategoriaMes: Record<string, Record<string, number>> = {};
    const gastosPagosPorCategoria: Record<string, number> = {};
    const gastosPagosPorCategoriaMes: Record<string, Record<string, number>> = {};
    const receitasPorCategoria: Record<string, number> = {};
    const receitasRecebidasPorCategoria: Record<string, number> = {};
    const receitasRealizadasPorCategoria: Record<string, number> = {};
    const metodosPagamento: Record<string, number> = {};
    const metodosPagamentoPagos: Record<string, number> = {};

    despesas_previstas.forEach((d) => {
      const valor = getValorDespesaPrevista(d);
      const mesAno = getMesAnoFormatted(d.mesAno);
      const categoria = criarChaveCategoriaDespesa(
        d.categoria,
        d.subcategoria || ""
      );

      gastosPorCategoria[categoria] =
        (gastosPorCategoria[categoria] || 0) +
        valor;

      if (!gastosPorCategoriaMes[categoria]) {
        gastosPorCategoriaMes[categoria] = {};
      }

      gastosPorCategoriaMes[categoria][mesAno] =
        (gastosPorCategoriaMes[categoria][mesAno] || 0) + valor;

      metodosPagamento[d.formaPagamento] =
        (metodosPagamento[d.formaPagamento] || 0) +
        valor;

      const valorPago = Number(d.valorPago ?? 0);
      if (valorPago > 0) {
        gastosPagosPorCategoria[categoria] =
          (gastosPagosPorCategoria[categoria] || 0) + valorPago;

        if (!gastosPagosPorCategoriaMes[categoria]) {
          gastosPagosPorCategoriaMes[categoria] = {};
        }

        gastosPagosPorCategoriaMes[categoria][mesAno] =
          (gastosPagosPorCategoriaMes[categoria][mesAno] || 0) +
          valorPago;

        metodosPagamentoPagos[d.formaPagamento] =
          (metodosPagamentoPagos[d.formaPagamento] || 0) +
          valorPago;
      }
    });

    receitas_previstas.forEach((r) => {
      const mesReceita = getMesAnoFormatted(r.mesAno);
      if (
        mesReceita >= getMesAnoFormatted(dataInicio) &&
        mesReceita <= getMesAnoFormatted(dataFim)
      ) {
        receitasPorCategoria[r.categoria] =
          (receitasPorCategoria[r.categoria] || 0) +
          getValorReceitaPrevista(r);
      }

      const valorRecebido = getValorReceitaRecebida(r);
      const competenciaRecebida =
        getCompetenciaReceitaRecebida(r);
      if (
        valorRecebido > 0 &&
        competenciaRecebida >= getMesAnoFormatted(dataInicio) &&
        competenciaRecebida <= getMesAnoFormatted(dataFim)
      ) {
        receitasRecebidasPorCategoria[r.categoria] =
          (receitasRecebidasPorCategoria[r.categoria] || 0) +
          valorRecebido;
      }
    });

    receitas_realizadas.forEach((r) => {
      receitasRealizadasPorCategoria[r.categoria] =
        (receitasRealizadasPorCategoria[r.categoria] || 0) +
        r.valor;
    });

    const dadosCategoria = Object.entries(
      gastosPorCategoria
    ).map(([name, value]) => ({ name, value }));

    const dadosGastosPagosCategoria = Object.entries(
      gastosPagosPorCategoria
    ).map(([name, value]) => ({ name, value }));

    const dadosReceitasCategoria = Object.entries(
      receitasPorCategoria
    ).map(([name, value]) => ({ name, value }));

    const dadosReceitasRecebidasCategoria = Object.entries(
      receitasRecebidasPorCategoria
    ).map(([name, value]) => ({ name, value }));

    const categoriasReceita = new Set([
      ...Object.keys(receitasPorCategoria),
      ...Object.keys(receitasRealizadasPorCategoria),
    ]);

    const dadosReceitasCategoriaComparativo = [...categoriasReceita].map(
      (name) => ({
        name,
        prevista: receitasPorCategoria[name] || 0,
        realizada: receitasRealizadasPorCategoria[name] || 0,
      })
    );

    const dadosMetodos = Object.entries(
      metodosPagamento
    ).map(([name, value]) => ({ name, value }));

    const dadosMetodosPagos = Object.entries(
      metodosPagamentoPagos
    ).map(([name, value]) => ({ name, value }));

    const topCategorias = [...dadosCategoria]
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);

    const topCategoriasPagas = [...dadosGastosPagosCategoria]
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);

    const dadosDespesasPorCategoriaMes = Object.entries(
      gastosPorCategoriaMes
    ).flatMap(([categoria, valoresPorMes]) =>
      Object.entries(valoresPorMes).map(([mes, valor]) => ({
        categoria,
        mes,
        valor,
      }))
    );

    const dadosDespesasPagasPorCategoriaMes = Object.entries(
      gastosPagosPorCategoriaMes
    ).flatMap(([categoria, valoresPorMes]) =>
      Object.entries(valoresPorMes).map(([mes, valor]) => ({
        categoria,
        mes,
        valor,
      }))
    );

    return NextResponse.json(
      {
        success: true,

        mesesDisponiveis,

        resumo: {
          totalReceitaPrevista,
          totalReceitaRecebida,
          totalReceitaRealizada,
          totalDespesaPrevista,
          totalDespesaPaga,
          saldoEstimado: totalReceitaPrevista - totalDespesaPrevista,
          saldoRealizado:
            totalReceitaRealizada -
            totalDespesaPaga,
          periodo: {
            inicio: dataInicio,
            fim: dataFim,
            filterType,
          },
        },

        graficos: {
          receitaDespesaMes: dadosGraficoMes,
          gastosPorCategoria: dadosCategoria,
          gastosPagosPorCategoria: dadosGastosPagosCategoria,
          receitasPorCategoria:
            dadosReceitasCategoria,
          receitasRecebidasPorCategoria:
            dadosReceitasRecebidasCategoria,
          receitasPorCategoriaComparativo:
            dadosReceitasCategoriaComparativo,
          metodosPagamento: dadosMetodos,
          metodosPagamentoPagos: dadosMetodosPagos,
          topCategorias,
          topCategoriasPagas,
          despesasPorCategoriaMes: dadosDespesasPorCategoriaMes,
          despesasPagasPorCategoriaMes:
            dadosDespesasPagasPorCategoriaMes,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Erro no dashboard:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          "Erro ao buscar dados do dashboard",
      },
      { status: 500 }
    );
  }
}