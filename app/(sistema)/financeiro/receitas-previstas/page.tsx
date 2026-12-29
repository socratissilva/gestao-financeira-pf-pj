
//app/%28sistema%29/financeiro/receitas-previstas/page.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  Check,
  Edit,
  Filter,
  Plus,
  TrendingUp,
  Trash2,
  CheckCircle,
  Clock3,
} from "lucide-react";
import { CATEGORIAS_LABEL } from "@/constants/categorias-receitas";
import { gerarSobrasMesAnterior } from "@/lib/financeiro/sobras-mes-anterior";
import toast from "react-hot-toast";

function getCompetenciaKey(date: Date | string) {
  const d = new Date(date);

  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, "0");

  return `${year}-${month}`;
}

function getCompetenciaReceita(receita: any) {
  if (
    Number(receita.valorRecebido || 0) > 0 &&
    receita.dataRecebimento
  ) {
    return getCompetenciaKey(receita.dataRecebimento);
  }

  return getCompetenciaKey(receita.mesAno);
}

function getValorProvisionado(receita: { valor: number }) {
  return Number(receita.valor);
}

const NOMES_MESES = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

function formatCurrency(value: number) {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function formatReceiptDate(value?: string | Date | null) {
  if (!value) return null;

  return new Date(value).toLocaleDateString("pt-BR", {
    timeZone: "UTC",
  });
}

function formatMonthFilter(value: string) {
  const [month, year] = value.split("-");
  if (!month || !year) return value;
  return new Date(Number(year), Number(month) - 1).toLocaleDateString("pt-BR", {
    month: "long",
    year: "numeric",
  });
}

function formatMonthInput(value: string) {
  const [year, month] = value.split("-");
  if (!month || !year) return value;
  return formatMonthFilter(`${month}-${year}`);
}

export default function ReceitasPage() {

  function toUTCDate(dateValue: string | Date) {
    const d = new Date(dateValue);

    return {
      mes: d.getUTCMonth() + 1,
      ano: d.getUTCFullYear(),
      data: new Date(
        d.getUTCFullYear(),
        d.getUTCMonth(),
        1
      ),
    };
  }


  const hoje = new Date();
  const anoAtual = String(hoje.getFullYear());
  const mesAtualNumero = String(hoje.getMonth() + 1).padStart(2, "0");
  const [receitas, setReceitas] = useState<any[]>([]);
  const [despesas, setDespesas] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [filterType, setFilterType] = useState<
    "month" | "year" | "day"
  >("month");

  const [selectedMonth, setSelectedMonth] = useState(`${mesAtualNumero}-${anoAtual}`);
  const [selectedYear, setSelectedYear] = useState(anoAtual);

  const [startMonth, setStartMonth] = useState(`${anoAtual}-${mesAtualNumero}`);
  const [endMonth, setEndMonth] = useState(`${anoAtual}-${mesAtualNumero}`);

  useEffect(() => {
    let ignore = false;

    async function load() {
      if (ignore) return;
      await carregarDados();
    }

    load();

    return () => {
      ignore = true;
    };
  }, []);

  async function carregarDados() {
    try {
      const [receitasResponse, despesasResponse] = await Promise.all([
        fetch("/api/financeiro/receitas-previstas"),
        fetch("/api/financeiro/despesas-previstas"),
      ]);

      const [receitasData, despesasData] = await Promise.all([
        receitasResponse.json(),
        despesasResponse.json(),
      ]);

      if (!receitasResponse.ok || !despesasResponse.ok) {
        throw new Error("Erro ao buscar receitas e despesas");
      }

      setReceitas(receitasData.receitas_previstas || []);
      setDespesas(despesasData.despesas_previstas || []);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  function excluirReceita(id: string) {
    toast((t) => (
      <div className="flex min-w-[280px] flex-col gap-3">
        <p className="font-medium text-slate-900">
          Excluir receita provisionada?
        </p>

        <p className="text-sm text-slate-500">
          Todas as projeções futuras vinculadas a esta receita também serão removidas.
        </p>

        <div className="flex justify-end gap-2 pt-2">
          <button
            onClick={() => toast.dismiss(t.id)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-50"
          >
            Cancelar
          </button>

          <button
            onClick={async () => {
              toast.dismiss(t.id);
              await excluirReceitaConfirmado(id);
            }}
            className="rounded-lg bg-red-600 px-3 py-1.5 text-sm text-white hover:bg-red-700"
          >
            Excluir
          </button>
        </div>
      </div>
    ), {
      duration: 10000,
    });
  }

  async function excluirReceitaConfirmado(id: string) {
    try {
      const response = await fetch(
        `/api/financeiro/receitas-previstas/${id}`,
        {
          method: "DELETE",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message);
      }

      toast.success("Receita excluída com sucesso!");

      carregarDados();

    } catch (error) {
      console.error(error);

      toast.error("Erro ao excluir receita.");
    }
  }

  const receitasUnicas = useMemo(() => {
    const map = new Map();

    for (const r of receitas) {
      const key = `${r._id}`;
      map.set(key, r);
    }

    const receitasBase = Array.from(map.values());
    return [...receitasBase, ...gerarSobrasMesAnterior(receitasBase, despesas)];
  }, [receitas, despesas]);



  const mesesDisponiveis = useMemo(() => {
    const meses = receitasUnicas.map((r) => {
      const data = new Date(
        getCompetenciaReceita(r) + "-01T12:00:00"
      );

      return `${String(
        data.getUTCMonth() + 1
      ).padStart(2, "0")}-${data.getUTCFullYear()}`;
    });

    return [...new Set(meses)].sort((a, b) => {
      const [mesA, anoA] = a.split("-");
      const [mesB, anoB] = b.split("-");

      return (
        new Date(Number(anoA), Number(mesA) - 1).getTime() -
        new Date(Number(anoB), Number(mesB) - 1).getTime()
      );
    });
  }, [receitasUnicas]);

  const anosDisponiveis = useMemo(() => {
    const anos = receitasUnicas.map((r) => {
      const info = toUTCDate(
        getCompetenciaReceita(r) + "-01T12:00:00"
      );

      return info.ano.toString();
    });

    return [...new Set(anos)].sort(
      (a, b) => Number(b) - Number(a)
    );
  }, [receitasUnicas]);

  useEffect(() => {
    if (!mesesDisponiveis.length) return;

    const mesAtual = `${String(
      hoje.getUTCMonth() + 1
    ).padStart(2, "0")}-${hoje.getUTCFullYear()}`;

    if (mesesDisponiveis.includes(mesAtual)) {
      setSelectedMonth(mesAtual);
      return;
    }

    const ordenadoPorProximidade = [...mesesDisponiveis].sort(
      (a, b) => {
        const [ma, ya] = a.split("-");
        const [mb, yb] = b.split("-");

        const da = new Date(
          Number(ya),
          Number(ma) - 1
        ).getTime();

        const db = new Date(
          Number(yb),
          Number(mb) - 1
        ).getTime();

        return (
          Math.abs(da - hoje.getTime()) -
          Math.abs(db - hoje.getTime())
        );
      }
    );

    setSelectedMonth(ordenadoPorProximidade[0]);
  }, [mesesDisponiveis]);

  useEffect(() => {
    if (!selectedYear || !selectedMonth) return;
    const [month, monthYear] = selectedMonth.split("-");
    if (monthYear === selectedYear) return;

    const monthsForYear = mesesDisponiveis.filter((key) => key.endsWith(`-${selectedYear}`));
    const preferredMonth = `${month}-${selectedYear}`;
    setSelectedMonth(
      monthsForYear.includes(preferredMonth)
        ? preferredMonth
        : monthsForYear.at(-1) ?? preferredMonth
    );
  }, [mesesDisponiveis, selectedMonth, selectedYear]);

  const receitasFiltradas = useMemo(() => {
    return receitasUnicas.filter((receita) => {
      const dataInfo = toUTCDate(
        getCompetenciaReceita(receita) + "-01T12:00:00"
      );

      if (filterType === "month") {
        const chave = `${String(
          dataInfo.mes
        ).padStart(2, "0")}-${dataInfo.ano}`;

        return chave === selectedMonth;
      }

      if (filterType === "year") {
        return (
          dataInfo.ano.toString() === selectedYear
        );
      }

      if (
        filterType === "day" &&
        startMonth &&
        endMonth
      ) {
        const competencia = `${dataInfo.ano}-${String(
          dataInfo.mes
        ).padStart(2, "0")}`;

        return (
          competencia >= startMonth &&
          competencia <= endMonth
        );
      }

      return true;
    });
  }, [
    receitasUnicas,
    filterType,
    selectedMonth,
    selectedYear,
    startMonth,
    endMonth,
  ]);

  useEffect(() => {
    if (!anosDisponiveis.length) return;

    if (anosDisponiveis.includes(anoAtual)) {
      setSelectedYear(anoAtual);
      return;
    }

    const ordenadoPorProximidade = [...anosDisponiveis].sort(
      (a, b) =>
        Math.abs(Number(a) - Number(anoAtual)) -
        Math.abs(Number(b) - Number(anoAtual))
    );

    setSelectedYear(ordenadoPorProximidade[0]);
  }, [anosDisponiveis]);

  function selecionarAno(ano: string) {
    setSelectedYear(ano);
    if (filterType === "year") return;
    const [mes] = selectedMonth.split("-");
    const mesAno = `${mes}-${ano}`;
    const mesesDoAno = mesesDisponiveis.filter((item) => item.endsWith(`-${ano}`));
    setSelectedMonth(
      mesesDoAno.includes(mesAno)
        ? mesAno
        : mesesDoAno.at(-1) ?? mesAno
    );
  }

  function selecionarTipoFiltro(tipo: "month" | "year" | "day") {
    setFilterType(tipo);
    if (tipo === "day") {
      const [mes, ano] = selectedMonth.split("-");
      const competenciaSelecionada = `${ano}-${mes}`;
      setStartMonth(competenciaSelecionada);
      setEndMonth(competenciaSelecionada);
    }
  }

  const totalReceitas = useMemo(() => {
    return receitasFiltradas.reduce(
      (acc, item) => acc + getValorProvisionado(item),
      0
    );
  }, [receitasFiltradas]);

  const totalRecebido = useMemo(() => {
    return receitasFiltradas.reduce(
      (acc, item) => acc + Number(item.valorRecebido || 0),
      0
    );
  }, [receitasFiltradas]);

  const receitasAgrupadas = useMemo(() => {
    const grupos: Record<string, any[]> = {};

    receitasFiltradas.forEach((receita) => {
      const chave = getCompetenciaKey(
      getCompetenciaReceita(receita) + "-01T12:00:00"
      );

      if (!grupos[chave]) grupos[chave] = [];

      grupos[chave].push(receita);
    });

    Object.values(grupos).forEach((receitasMes) => {
      receitasMes.sort((a, b) => {
        const aProvisionado = getValorProvisionado(a);
        const bProvisionado = getValorProvisionado(b);
        const aRecebido = aProvisionado > 0 && Number(a.valorRecebido || 0) >= aProvisionado;
        const bRecebido = bProvisionado > 0 && Number(b.valorRecebido || 0) >= bProvisionado;

        if (aRecebido !== bRecebido) return aRecebido ? -1 : 1;

        return String(a.observacao || "").localeCompare(
          String(b.observacao || ""),
          "pt-BR",
          { sensitivity: "base" }
        );
      });
    });

    return Object.entries(grupos).sort(([a], [b]) => {
      const [ya, ma] = a.split("-").map(Number);
      const [yb, mb] = b.split("-").map(Number);

      return new Date(ya, ma - 1).getTime() -
        new Date(yb, mb - 1).getTime();
    });
  }, [receitasFiltradas]);

  const filtroPeriodoLabel = filterType === "month"
    ? formatMonthFilter(selectedMonth)
    : filterType === "year"
      ? selectedYear
      : `${formatMonthInput(startMonth)} a ${formatMonthInput(endMonth)}`;

  if (loading) {
    return (
      <div className="-m-6 min-h-full bg-slate-50 p-5 sm:p-7">
        <div className="mx-auto max-w-[1500px] animate-pulse space-y-6">
          <div className="h-24 rounded-2xl bg-slate-200" />
          <div className="h-28 rounded-2xl bg-slate-200" />
          <div className="grid gap-4 sm:grid-cols-3">
            {[1, 2, 3].map((item) => <div key={item} className="h-28 rounded-2xl bg-slate-200" />)}
          </div>
          <div className="h-80 rounded-2xl bg-slate-200" />
        </div>
      </div>
    );
  }

  return (
    <div className="-m-6 flex min-h-full bg-slate-50 text-slate-900">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col overflow-y-auto bg-slate-900 px-4 py-6 text-white lg:flex">
        <Link href="/financeiro/receitas-previstas" className="mb-8 flex items-center gap-3 px-1">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-600/15 text-green-600">
            <TrendingUp size={21} />
          </span>
          <span className="text-sm font-bold leading-tight">
            Financeiro
            <span className="block text-slate-400">Gestão de Receitas</span>
          </span>
        </Link>

        <div className="mb-6 rounded-xl border border-white/10 bg-white/5 p-3">
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <Filter size={14} /> Período
          </div>
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-black/20 p-1">
            {(["month", "year", "day"] as const).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => selecionarTipoFiltro(type)}
                aria-pressed={filterType === type}
                className={`rounded-md px-2 py-1.5 text-xs font-medium transition ${
                  filterType === type
                    ? "bg-green-600 text-white shadow-sm"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {type === "month" ? "Mês" : type === "year" ? "Ano" : "Período"}
              </button>
            ))}
          </div>
        </div>

        <div className="mb-6">
          <div className="mb-2 flex items-center justify-between px-1">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500">Ano</p>
            <CalendarDays size={14} className="text-slate-500" />
          </div>
          <div className="flex max-h-36 flex-col gap-1 overflow-y-auto">
            {(anosDisponiveis.length ? anosDisponiveis : [anoAtual]).map((ano) => (
              <button
                key={ano}
                type="button"
                onClick={() => selecionarAno(ano)}
                aria-pressed={selectedYear === ano}
                className={`rounded-lg px-3 py-2 text-left text-sm transition ${
                  selectedYear === ano
                    ? "bg-green-600 font-semibold text-white"
                    : "text-slate-400 hover:bg-white/5 hover:text-white"
                }`}
              >
                {ano}
              </button>
            ))}
          </div>
        </div>

        {filterType === "month" && (
          <div className="mb-4">
            <p className="mb-2 px-1 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500">
              Mês de {selectedYear}
            </p>
            <div className="flex max-h-[42vh] flex-col gap-0.5 overflow-y-auto">
              {NOMES_MESES.map((nomeMes, index) => {
                const mes = String(index + 1).padStart(2, "0");
                const chave = `${mes}-${selectedYear}`;
                return (
                  <button
                    key={chave}
                    type="button"
                    onClick={() => setSelectedMonth(chave)}
                    aria-pressed={selectedMonth === chave}
                    className={`rounded-lg px-3 py-2 text-left text-sm capitalize transition ${
                      selectedMonth === chave
                        ? "bg-green-600 font-semibold text-white"
                        : "text-slate-400 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    {nomeMes}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {filterType === "day" && (
          <div className="space-y-3">
            <label className="block text-xs font-medium text-slate-400">
              Início
              <input
                type="month"
                value={startMonth}
                onChange={(event) => setStartMonth(event.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
              />
            </label>
            <label className="block text-xs font-medium text-slate-400">
              Fim
              <input
                type="month"
                value={endMonth}
                onChange={(event) => setEndMonth(event.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
              />
            </label>
          </div>
        )}

        <div className="mt-auto border-t border-white/10 pt-4">
          <p className="text-xs text-slate-500">Período selecionado</p>
          <p className="mt-1 font-semibold capitalize text-slate-200">{filtroPeriodoLabel}</p>
        </div>
      </aside>

      <main className="min-w-0 flex-1 p-4 pb-6 sm:p-6 xl:p-8">
        <div className="mx-auto max-w-[1500px] space-y-6">
          <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-green-600">Financeiro</p>
              <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                Gestão de Receitas
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Receitas previstas e recebidas em {filtroPeriodoLabel}.
              </p>
            </div>
            <Link
              href="/financeiro/receitas-previstas/novo"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-green-600 hover:shadow-md"
            >
              <Plus className="h-4 w-4" />
              Nova Receita
            </Link>
          </header>

          <section className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:hidden">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600">Visualizar</span>
              <select
                value={filterType}
                onChange={(event) => {
                  const value = event.target.value;
                  selecionarTipoFiltro(value === "year" ? "year" : value === "day" ? "day" : "month");
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="month">Por mês</option>
                <option value="year">Por ano</option>
                <option value="day">Por período</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600">Ano</span>
              <select
                value={selectedYear}
                onChange={(event) => selecionarAno(event.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                {(anosDisponiveis.length ? anosDisponiveis : [anoAtual]).map((ano) => (
                  <option key={ano} value={ano}>{ano}</option>
                ))}
              </select>
            </label>
            {filterType === "month" && (
              <label className="col-span-2 block">
                <span className="mb-1 block text-xs font-semibold text-slate-600">Mês</span>
                <select
                  value={selectedMonth}
                  onChange={(event) => setSelectedMonth(event.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm capitalize text-slate-900"
                >
                  {NOMES_MESES.map((nomeMes, index) => {
                    const key = `${String(index + 1).padStart(2, "0")}-${selectedYear}`;
                    return <option key={key} value={key}>{nomeMes}</option>;
                  })}
                </select>
              </label>
            )}
            {filterType === "day" && (
              <>
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold text-slate-600">Início</span>
                  <input
                    type="month"
                    value={startMonth}
                    onChange={(event) => setStartMonth(event.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold text-slate-600">Fim</span>
                  <input
                    type="month"
                    value={endMonth}
                    onChange={(event) => setEndMonth(event.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </label>
              </>
            )}
          </section>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <article className="rounded-2xl border border-green-100 bg-white p-5 shadow-sm transition hover:shadow-md">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-slate-500">Total provisionado</p>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{formatCurrency(totalReceitas)}</p>
                  <p className="mt-1 text-xs text-slate-500">Receitas previstas no período</p>
                </div>
                <span className="rounded-xl bg-green-50 p-3 text-green-600">
                  <TrendingUp size={20} />
                </span>
              </div>
            </article>
            <article className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm transition hover:shadow-md">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-slate-500">Total recebido</p>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-emerald-700">{formatCurrency(totalRecebido)}</p>
                  <p className="mt-1 text-xs text-slate-500">Valores já confirmados</p>
                </div>
                <span className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
                  <CheckCircle size={20} />
                </span>
              </div>
            </article>
            <article className="rounded-2xl border border-amber-100 bg-white p-5 shadow-sm transition hover:shadow-md sm:col-span-2 xl:col-span-1">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-slate-500">A receber</p>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-amber-700">{formatCurrency(Math.max(totalReceitas - totalRecebido, 0))}</p>
                  <p className="mt-1 text-xs text-slate-500">Diferença entre provisionado e recebido</p>
                </div>
                <span className="rounded-xl bg-amber-50 p-3 text-amber-600">
                  <Clock3 size={20} />
                </span>
              </div>
            </article>
          </section>

          <section className="space-y-4" aria-label="Lançamentos de receitas">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Lançamentos</h2>
                <p className="mt-0.5 text-sm text-slate-500">
                  {receitasFiltradas.length} {receitasFiltradas.length === 1 ? "receita encontrada" : "receitas encontradas"}
                </p>
              </div>
            </div>

            {receitasAgrupadas.length ? receitasAgrupadas.map(([mesAno, receitasMes]) => {
              const [ano, mes] = mesAno.split("-");
              const nomeMes = new Date(Number(ano), Number(mes) - 1).toLocaleDateString("pt-BR", {
                month: "long",
              });
              const totalMes = receitasMes.reduce(
                (acc, item) => acc + getValorProvisionado(item),
                0,
              );

              return (
                <section key={mesAno} className="overflow-hidden rounded-2xl border border-slate-200 bg-transparent">
                  <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-300 bg-slate-200 px-4 py-4 sm:px-5">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-100 text-green-600">
                        <CalendarDays size={19} />
                      </span>
                      <div>
                        <h3 className="font-bold capitalize text-slate-900">{nomeMes} {ano}</h3>
                      </div>
                    </div>
                    <div className="text-left sm:text-right">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-700">Total</p>
                      <p className="font-bold text-green-600">{formatCurrency(totalMes)}</p>
                    </div>
                  </header>

                  <div className="space-y-3 p-3 sm:p-4">
                    {receitasMes.map((receita) => {
                      const provisionado = getValorProvisionado(receita);
                      const recebido = Number(receita.valorRecebido || 0);
                      const recebidoIntegralmente = provisionado > 0 && recebido >= provisionado;
                      const recebidoParcialmente = recebido > 0 && !recebidoIntegralmente;

                      return (
                        <article
                          key={`${receita._id}-${receita.mesAno}`}
                          className="credit-card-row grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-green-100 hover:shadow-md sm:grid-cols-2 xl:grid-cols-[minmax(150px,1.4fr)_minmax(125px,0.8fr)_minmax(125px,0.9fr)_220px]"
                        >
                          <div className="block min-w-0 p-3">
                            <p className="font-semibold text-slate-900">
                              {CATEGORIAS_LABEL[receita.categoria] ?? receita.categoria}
                            </p>
                            <p className="mt-0.5 truncate text-sm text-slate-500">
                              {receita.observacao || "Sem descrição"}
                            </p>
                          </div>

                          <div className="block rounded-xl bg-slate-50/80 p-3">
                            <span className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-slate-400">Provisionado</span>
                            <span className="font-medium text-slate-800">{formatCurrency(provisionado)}</span>
                          </div>

                          <div className="block p-3">
                            <span className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-slate-400">Recebido</span>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                                recebidoIntegralmente
                                  ? "bg-emerald-50 text-emerald-700"
                                  : recebidoParcialmente
                                    ? "bg-sky-50 text-sky-700"
                                    : "bg-amber-50 text-amber-700"
                              }`}>
                                {recebidoIntegralmente
                                  ? <CheckCircle size={14} />
                                  : recebidoParcialmente
                                    ? <Check size={14} />
                                    : <Clock3 size={14} />}
                                {recebidoIntegralmente ? "Recebido" : recebidoParcialmente ? "Parcial" : "Pendente"}
                              </span>
                              <span className="text-sm font-semibold text-slate-700">{formatCurrency(recebido)}</span>
                            </div>
                            {receita.dataRecebimento && recebido > 0 && (
                              <p className="mt-2 text-xs text-slate-500">
                                Recebido em {formatReceiptDate(receita.dataRecebimento)}
                              </p>
                            )}
                          </div>

                          <div className="block self-center p-2 text-center">
                            <div className="flex items-center justify-start gap-2 xl:justify-end">
                              {receita.isAutomatico ? (
                                <span className="text-xs font-medium text-slate-500">
                                  Automático
                                </span>
                              ) : (
                                <>
                                  <Link
                                    href={`/financeiro/receitas-previstas/${receita._id}`}
                                    aria-label={`Editar receita ${CATEGORIAS_LABEL[receita.categoria] ?? receita.categoria}`}
                                    title="Editar receita"
                                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-green-200 hover:bg-green-50 hover:text-green-700"
                                  >
                                    <Edit className="h-4 w-4" />
                                  </Link>
                                  <button
                                    type="button"
                                    onClick={() => excluirReceita(receita._id)}
                                    aria-label={`Excluir receita ${CATEGORIAS_LABEL[receita.categoria] ?? receita.categoria}`}
                                    title="Excluir receita"
                                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>
              );
            }) : (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center shadow-sm">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
                  <TrendingUp size={22} />
                </span>
                <h3 className="mt-4 font-semibold text-slate-900">Nenhuma receita neste período</h3>
                <p className="mt-1 text-sm text-slate-500">Escolha outro mês ou cadastre uma nova receita prevista.</p>
                <Link
                  href="/financeiro/receitas-previstas/novo"
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-green-600"
                >
                  <Plus size={16} /> Nova receita
                </Link>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
