"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import PageHeader from "@/components/PageHeader/PageHeader";
import { KPICard } from "@/components/Dashboard/KPICard";
import { ReceitaDespesaChart } from "@/components/Dashboard/ReceitaDespesaChart";
import { DashboardPieChart } from "@/components/Dashboard/DashboardPieChart";
import { DashboardRevenueSourcesChart } from "@/components/Dashboard/DashboardRevenueSourcesChart";
import { DashboardCategoryEvolutionChart } from "@/components/Dashboard/DashboardCategoryEvolutionChart";
import { CategoriasList } from "@/components/Dashboard/CategoriasList";
import { SaldoChart } from "@/components/Dashboard/SaldoChart";
import { CATEGORIAS_LABEL } from "@/constants/categorias-receitas";
import { formatCurrency } from "@/utils/formatCurrency";
import toast from "react-hot-toast";
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
} from "lucide-react";

interface DashboardData {
  mesesDisponiveis: string[];

  resumo: {
    totalReceitaPrevista: number;
    totalReceitaRecebida: number;
    totalReceitaRealizada: number;
    totalDespesaPrevista: number;
    totalDespesaPaga: number;
    saldoEstimado: number;
    saldoRealizado: number;
    periodo: {
      inicio: string;
      fim: string;
      filterType: string;
    };
  };

  graficos: {
    receitaDespesaMes: Array<{
      receitaRecebida: number;
      mes: string;
      receitaPrevista: number;
      receitaRealizada: number;
      despesaPrevista: number;
      despesaPaga: number;
    }>;

    gastosPorCategoria: Array<{
      name: string;
      value: number;
    }>;

    gastosPagosPorCategoria: Array<{
      name: string;
      value: number;
    }>;

    receitasPorCategoria: Array<{
      name: string;
      value: number;
    }>;

    receitasRecebidasPorCategoria: Array<{
      name: string;
      value: number;
    }>;

    receitasPorCategoriaComparativo: Array<{
      name: string;
      prevista: number;
      realizada: number;
    }>;

    metodosPagamento: Array<{
      name: string;
      value: number;
    }>;

    metodosPagamentoPagos: Array<{
      name: string;
      value: number;
    }>;

    topCategorias: Array<{
      name: string;
      value: number;
    }>;

    topCategoriasPagas: Array<{
      name: string;
      value: number;
    }>;

    despesasPorCategoriaMes: Array<{
      categoria: string;
      mes: string;
      valor: number;
    }>;

    despesasPagasPorCategoriaMes: Array<{
      categoria: string;
      mes: string;
      valor: number;
    }>;
  };
}

function listarMesesDoPeriodo(inicio: string, fim: string): string[] {
  const formatoMesValido = /^\d{4}-(0[1-9]|1[0-2])$/;

  if (
    !formatoMesValido.test(inicio) ||
    !formatoMesValido.test(fim) ||
    inicio > fim
  ) {
    return [];
  }

  const meses: string[] = [];
  const [anoFim, mesFim] = fim.split("-").map(Number);
  let [ano, mes] = inicio.split("-").map(Number);

  while (ano < anoFim || (ano === anoFim && mes <= mesFim)) {
    meses.push(`${ano}-${String(mes).padStart(2, "0")}`);
    mes += 1;
    if (mes > 12) {
      ano += 1;
      mes = 1;
    }
  }

  return meses;
}

export default function VisaoGeralFinanceiro() {
  const { data: session } = useSession();
  const [dados, setDados] = useState<DashboardData | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [categoriaDespesaSelecionada, setCategoriaDespesaSelecionada] =
    useState("");
  const [modoGrafico, setModoGrafico] =
    useState<"previstos" | "reais">("previstos");

  const hoje = new Date();

  const mesesDisponiveis = dados?.mesesDisponiveis || [];


  const anosDisponiveis = Array.from(
    new Set(
      mesesDisponiveis.map((m) => m.split("-")[0])
    )
  ).sort((a, b) => Number(b) - Number(a));


  const mesAtual = `${hoje.getFullYear()}-${String(
    hoje.getMonth() + 1
  ).padStart(2, "0")}`;

  const [filterType, setFilterType] = useState<
    "month" | "year" | "day"
  >("month");

  const [selectedMonth, setSelectedMonth] = useState<string>("");

  const [selectedYear, setSelectedYear] =
    useState(String(hoje.getFullYear()));

  const [startMonth, setStartMonth] =
    useState(mesAtual);

  const [endMonth, setEndMonth] =
    useState(mesAtual);


  console.log("REQUEST PARAMS:", {
    filterType,
    selectedMonth,
    selectedYear,
    startMonth,
    endMonth,
  });


  useEffect(() => {
    let ativo = true;

    async function load() {
      setCarregando(true);

      const params = new URLSearchParams();
      params.append("filterType", filterType);

      if (filterType === "month") {
        params.append("month", selectedMonth);
      }

      if (filterType === "year") {
        params.append("year", selectedYear);
      }

      if (filterType === "day") {
        params.append("startMonth", startMonth);
        params.append("endMonth", endMonth);
      }

      const res = await fetch(`/api/financeiro/dashboard?${params.toString()}`);
      const data = await res.json();

      if (!res.ok) throw new Error(data.message);

      if (ativo) {
        setDados(data);
        setCarregando(false);
      }
    }

    load();

    return () => {
      ativo = false;
    };
  }, [filterType, selectedMonth, selectedYear, startMonth, endMonth]);

  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    if (!dados?.mesesDisponiveis?.length) return;
    if (initialized) return;

    const hoje = new Date();
    const mesAtual = `${hoje.getFullYear()}-${String(
      hoje.getMonth() + 1
    ).padStart(2, "0")}`;

    const mesesOrdenados = [...dados.mesesDisponiveis].sort((a, b) => {
      const [ay, am] = a.split("-").map(Number);
      const [by, bm] = b.split("-").map(Number);
      return new Date(ay, am - 1).getTime() - new Date(by, bm - 1).getTime();
    });

    setSelectedMonth(
      mesesOrdenados.includes(mesAtual)
        ? mesAtual
        : mesesOrdenados[0]
    );

    setInitialized(true);
  }, [dados?.mesesDisponiveis]);

  useEffect(() => {
    if (
      anosDisponiveis.length > 0 &&
      !anosDisponiveis.includes(selectedYear)
    ) {
      setSelectedYear(anosDisponiveis[0]);
    }
  }, [anosDisponiveis, selectedYear]);

  async function buscarDados() {
    try {
      setCarregando(true);

      const params = new URLSearchParams();

      params.append("filterType", filterType);

      if (filterType === "month") {
        params.append("month", selectedMonth);
      }

      if (filterType === "year") {
        params.append("year", selectedYear);
      }

      if (filterType === "day") {
        params.append("startMonth", startMonth);
        params.append("endMonth", endMonth);
      }

      const response = await fetch(
        `/api/financeiro/dashboard?${params.toString()}`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Erro ao buscar dados");
      }

      setDados(data);
    } catch (error) {
      console.error(error);
      toast.error("Erro ao carregar dashboard");
    } finally {
      setCarregando(false);
    }
  }

  if (carregando) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-7xl mx-auto">
          <PageHeader
            title="Visão Geral Financeira"
            subtitle="Análise completa da sua situação financeira"
          />
          <div className="mt-8 flex justify-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!dados) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-7xl mx-auto">
          <PageHeader
            title="Visão Geral Financeira"
            subtitle="Análise completa da sua situação financeira"
          />
          <div className="mt-8 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <p className="text-yellow-800">Nenhum dado disponível</p>
          </div>
        </div>
      </div>
    );
  }

  const { resumo, graficos } = dados;

  const mesAtualRef = `${hoje.getFullYear()}-${String(
    hoje.getMonth() + 1
  ).padStart(2, "0")}`;

  function isFuturo(mes: string) {
    const [y, m] = mes.split("-").map(Number);
    const [cy, cm] = mesAtualRef.split("-").map(Number);

    return new Date(y, m - 1).getTime() > new Date(cy, cm - 1).getTime();
  }
  const mesesDoPeriodo =
    filterType === "year"
      ? Array.from(
          { length: 12 },
          (_, index) => `${selectedYear}-${String(index + 1).padStart(2, "0")}`
        )
      : filterType === "day"
        ? listarMesesDoPeriodo(startMonth, endMonth)
        : selectedMonth
          ? [selectedMonth]
          : [];
  const dadosPorMes = new Map(
    graficos.receitaDespesaMes.map((item) => [item.mes, item])
  );
  const mesesDoGrafico =
    mesesDoPeriodo.length > 0
      ? mesesDoPeriodo
      : graficos.receitaDespesaMes.map((item) => item.mes);
  const dadosGrafico = mesesDoGrafico.map((mes) => {
    const item = dadosPorMes.get(mes);
    const receitas =
      modoGrafico === "previstos"
        ? item?.receitaPrevista ?? 0
        : item?.receitaRecebida ?? 0;
    const despesas =
      modoGrafico === "previstos"
        ? item?.despesaPrevista ?? 0
        : item?.despesaPaga ?? 0;

    return {
      mes,
      receitas,
      despesas,
      resultado: receitas - despesas,
    };
  });

  const resultadoEstimado =
    resumo.totalReceitaPrevista - resumo.totalDespesaPrevista;
  const resultadoReal =
    resumo.totalReceitaRecebida - resumo.totalDespesaPaga;

  console.log("Resumo:", resumo);
  console.log("Gráfico:", graficos.receitaDespesaMes);
  const gastosPorCategoriaSelecionados =
    modoGrafico === "previstos"
      ? graficos.gastosPorCategoria
      : graficos.gastosPagosPorCategoria;
  const receitasPorCategoriaSelecionadas =
    modoGrafico === "previstos"
      ? graficos.receitasPorCategoria
      : graficos.receitasRecebidasPorCategoria;
  const metodosPagamentoSelecionados =
    modoGrafico === "previstos"
      ? graficos.metodosPagamento
      : graficos.metodosPagamentoPagos;
  const topCategoriasSelecionadas =
    modoGrafico === "previstos"
      ? graficos.topCategorias
      : graficos.topCategoriasPagas;
  const despesasPorCategoriaMesSelecionadas =
    modoGrafico === "previstos"
      ? graficos.despesasPorCategoriaMes
      : graficos.despesasPagasPorCategoriaMes;
  const valoresDespesaPorMes = new Map(
    despesasPorCategoriaMesSelecionadas
      .filter(
        (item) => item.categoria === categoriaDespesaSelecionada
      )
      .map((item) => [item.mes, item.valor])
  );
  const dadosEvolucaoDespesa = mesesDoPeriodo.map((mes) => ({
    mes,
    valor: valoresDespesaPorMes.get(mes) ?? 0,
  }));
  const categoriaDespesaDisponivel = gastosPorCategoriaSelecionados.some(
    (item) => item.name === categoriaDespesaSelecionada
  );
  const exibirEvolucaoDespesa =
    categoriaDespesaDisponivel &&
    (filterType === "year" ||
      (filterType === "day" && mesesDoPeriodo.length > 1));

  function getValorReceitaEfetiva(receita: {
    valor: number;
    valorRecebido?: number | null;
  }) {
    return receita.valorRecebido != null
      ? receita.valorRecebido
      : receita.valor;
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto">
        <PageHeader
          title="Visão Geral Financeira"
          subtitle="Análise completa da sua situação financeira"
        />

        {/* FILTROS */}
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">

            <div className="flex flex-wrap items-center gap-5">

              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="filterType"
                  value="month"
                  checked={filterType === "month"}
                  onChange={() => setFilterType("month")}
                  className="h-4 w-4 cursor-pointer"
                />
                <span className="text-sm font-medium text-slate-700">
                  Por Mês
                </span>
              </label>

              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="filterType"
                  value="year"
                  checked={filterType === "year"}
                  onChange={() => setFilterType("year")}
                  className="h-4 w-4 cursor-pointer"
                />
                <span className="text-sm font-medium text-slate-700">
                  Por Ano
                </span>
              </label>

              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="filterType"
                  value="day"
                  checked={filterType === "day"}
                  onChange={() => setFilterType("day")}
                  className="h-4 w-4 cursor-pointer"
                />
                <span className="text-sm font-medium text-slate-700">
                  Por Período
                </span>
              </label>

            </div>

            {filterType === "month" ? (

              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                {[...mesesDisponiveis]
                  .sort((a, b) => {
                    const [ay, am] = a.split("-").map(Number);
                    const [by, bm] = b.split("-").map(Number);

                    return new Date(ay, am - 1).getTime() - new Date(by, bm - 1).getTime();
                  })
                  .map((mes) => {
                    const [ano, numeroMes] = mes.split("-");

                    const nomeMes = new Date(
                      Number(ano),
                      Number(numeroMes) - 1
                    ).toLocaleDateString("pt-BR", {
                      month: "long",
                    });

                    return (
                      <option key={mes} value={mes}>
                        {nomeMes.charAt(0).toUpperCase() + nomeMes.slice(1)} {ano}
                      </option>
                    );
                  })}
              </select>

            ) : filterType === "year" ? (

              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                {anosDisponiveis.map((ano) => (
                  <option key={ano} value={ano}>
                    {ano}
                  </option>
                ))}
              </select>

            ) : (

              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  type="month"
                  value={startMonth}
                  onChange={(e) => setStartMonth(e.target.value)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm"
                />

                <input
                  type="month"
                  value={endMonth}
                  onChange={(e) => setEndMonth(e.target.value)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm"
                />
              </div>

            )}
          </div>
        </div>

        {/* KPIs - Linha 1 */}
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          <KPICard
            titulo="Receita Prevista"
            valor={resumo.totalReceitaPrevista}
            tipo="positivo"
            icon={<TrendingUp />}
          />
          <KPICard
            titulo="Despesa Prevista"
            valor={resumo.totalDespesaPrevista}
            tipo="negativo"
            icon={<TrendingDown />}
          />
          <KPICard
            titulo="Resultado Estimado"
            valor={resultadoEstimado}
            tipo={resultadoEstimado >= 0 ? "positivo" : "negativo"}
            icon={<DollarSign />}
          />
        </div>

        {/* Detalhes de realização */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-lg p-6 border border-gray-200">
            <h3 className="text-lg font-bold text-gray-800 mb-4">Taxa de Realização</h3>
            <div className="space-y-3">
              <div>
                <div className="flex justify-between items-center mb-1">
                  <span className="text-sm text-gray-600">Receita Recebida</span>
                  <span className="text-sm font-bold text-green-600">
                    {(
                      (resumo.totalReceitaRecebida / resumo.totalReceitaPrevista) *
                      100
                    ).toFixed(1)}
                    %
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-green-500 h-2 rounded-full"
                    style={{
                      width: `${Math.min(
                        100,
                        (resumo.totalReceitaRecebida / resumo.totalReceitaPrevista) *
                        100
                      )}%`,
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <span className="text-sm text-gray-600">Despesa Paga</span>
                  <span className="text-sm font-bold text-red-600">
                    {(
                      (resumo.totalDespesaPaga / resumo.totalDespesaPrevista) *
                      100
                    ).toFixed(1)}
                    %
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-red-500 h-2 rounded-full"
                    style={{
                      width: `${Math.min(
                        100,
                        (resumo.totalDespesaPaga / resumo.totalDespesaPrevista) * 100
                      )}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg p-6 border border-gray-200">
            <h3 className="text-lg font-bold text-gray-800 mb-4">Receita Recebida</h3>
            <p className="text-2xl font-bold text-green-600 mb-2">
              {formatCurrency(resumo.totalReceitaRecebida)}
            </p>
            <p className="text-sm text-gray-600">
              De {formatCurrency(resumo.totalReceitaPrevista)} previsto
            </p>
            {resumo.totalReceitaRealizada > resumo.totalReceitaPrevista && (
              <p className="text-xs text-green-600 mt-2">
                ✓ Acima da previsão
              </p>
            )}
          </div>

          <div className="bg-white rounded-lg p-6 border border-gray-200">
            <h3 className="text-lg font-bold text-gray-800 mb-4">Despesa Paga</h3>
            <p className="text-2xl font-bold text-red-600 mb-2">
              {formatCurrency(resumo.totalDespesaPaga)}
            </p>
            <p className="text-sm text-gray-600">
              De {formatCurrency(resumo.totalDespesaPrevista)} previsto
            </p>
            {resumo.totalDespesaPaga < resumo.totalDespesaPrevista && (
              <p className="text-xs text-green-600 mt-2">
                ✓ Abaixo da previsão
              </p>
            )}
          </div>
        </div>

        {/* Estatísticas finais */}
        <div className="mt-8">
          <div
            className={`rounded-lg py-4 px-6 text-white flex flex-col items-center text-center ${resultadoReal < 0
              ? "bg-gradient-to-r from-red-500 to-red-600"
              : "bg-gradient-to-r from-blue-500 to-blue-600"
              }`}
          >
            <h3 className="text-base font-semibold">Resultado Real</h3>

            <p className="text-2xl font-bold mt-1">
              {formatCurrency(resultadoReal)}
            </p>

            <p
              className={`text-xs mt-1 ${resultadoReal < 0 ? "text-red-100" : "text-blue-100"
                }`}
            >
              Receita Recebida - Despesa Paga
            </p>
          </div>
        </div>

        {/* Gráficos principais - Linha 2 */}
        <div className="mt-8 flex flex-wrap items-center justify-end gap-3">
          <label
            htmlFor="modo-valores-graficos"
            className="text-sm font-medium text-slate-700"
          >
            Valores exibidos nos gráficos
          </label>
          <select
            id="modo-valores-graficos"
            value={modoGrafico}
            onChange={(event) =>
              setModoGrafico(event.target.value as typeof modoGrafico)
            }
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
          >
            <option value="previstos">Previstos</option>
            <option value="reais">Reais (recebidos e pagos)</option>
          </select>
        </div>

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <ReceitaDespesaChart data={dadosGrafico} />
          </div>

          <div>
            <SaldoChart data={dadosGrafico} />
          </div>
        </div>

        {/* Gráficos de categoria - Linha 3 */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <DashboardPieChart
            data={gastosPorCategoriaSelecionados}
            title={
              modoGrafico === "previstos"
                ? "Despesas Previstas por Categoria"
                : "Despesas Pagas por Categoria"
            }
            legendLimit={5}
          />
          <DashboardRevenueSourcesChart
            data={receitasPorCategoriaSelecionadas}
            categoryLabels={CATEGORIAS_LABEL}
            mode={modoGrafico}
          />
        </div>

        {/* Análises detalhadas - Linha 4 */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <CategoriasList
            dados={topCategoriasSelecionadas}
            opcoesFiltro={gastosPorCategoriaSelecionados}
            titulo={
              modoGrafico === "previstos"
                ? "Top 5 Categorias de Despesa Prevista"
                : "Top 5 Categorias de Despesa Paga"
            }
            limite={5}
            categoriaSelecionada={categoriaDespesaSelecionada}
            onCategoriaSelecionadaChange={setCategoriaDespesaSelecionada}
          />
          <CategoriasList
            dados={metodosPagamentoSelecionados}
            titulo={
              modoGrafico === "previstos"
                ? "Despesas Previstas por Método de Pagamento"
                : "Despesas Pagas por Método de Pagamento"
            }
            limite={5}
          />
          {exibirEvolucaoDespesa && (
            <div className="lg:col-span-2">
              <DashboardCategoryEvolutionChart
                categoria={categoriaDespesaSelecionada}
                data={dadosEvolucaoDespesa}
                mode={modoGrafico}
              />
            </div>
          )}
        </div>



        {/* Estatísticas finais */}
        {/* <div className="mt-8 w-full">
          <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg p-6 text-white">
            <h3 className="text-lg font-bold mb-2">Diferença Estimada</h3>
            <p className="text-3xl font-bold">
              {formatCurrency(
                resumo.totalReceitaPrevista - resumo.totalDespesaPrevista
              )}
            </p>
            <p className="text-blue-100 text-sm mt-2">
              Receita Prevista - Despesa Prevista
            </p>
          </div> */}

      </div>
    </div>
  );
}