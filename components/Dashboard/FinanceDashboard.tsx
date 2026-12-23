"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import {
  ArrowUpRight,
  ChartPie,
  ChevronDown,
  ChevronRight,
  Moon,
  Plus,
  Sun,
  TrendingDown,
  Wallet,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { getCategoriaDespesaLabel } from "@/constants/categorias-despesas";
import { useTheme } from "@/app/providers";
import { formatCurrency } from "@/utils/formatCurrency";

type CategoryValue = { name: string; value: number };
type ValuesMode = "previstos" | "realizados";
type MonthlyRecord = {
  mes: string;
  receitaPrevista: number;
  receitaRecebida: number;
  receitaRealizada: number;
  despesaPrevista: number;
  despesaPaga: number;
};

interface DashboardData {
  mesesDisponiveis: string[];
  graficos: {
    receitaDespesaMes: MonthlyRecord[];
    gastosPorCategoria: CategoryValue[];
    gastosPagosPorCategoria: CategoryValue[];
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

const MONTHS = [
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
const CHART_COLORS = ["#625ce6", "#d34fba", "#f0b52e", "#36c389", "#e98e31", "#48a7d4"];
const money = (value: number) => formatCurrency(value);

function monthKey(year: string, month: number) {
  return `${year}-${String(month).padStart(2, "0")}`;
}

function formatMonth(value: string, year = false) {
  const [selectedYear, month] = value.split("-").map(Number);
  return new Date(selectedYear, month - 1, 1).toLocaleDateString("pt-BR", {
    month: year ? "short" : "long",
    ...(year ? { year: "2-digit" as const } : {}),
  });
}

function share(value: number, total: number) {
  return total > 0 ? Math.round((value / total) * 100) : 0;
}

export default function FinanceDashboard() {
  const { data: session } = useSession();
  const { theme, toggleTheme } = useTheme();
  const today = new Date();
  const currentYear = String(today.getFullYear());
  const currentMonth = monthKey(currentYear, today.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [valuesMode, setValuesMode] = useState<ValuesMode>("previstos");
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const dark = theme === "dark";

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(false);

    fetch(`/api/financeiro/dashboard?filterType=year&year=${selectedYear}`)
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) {
          throw new Error(result.message || "Não foi possível carregar o dashboard.");
        }
        return result as DashboardData;
      })
      .then((result) => {
        if (active) setData(result);
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedYear]);

  const monthsAvailable = useMemo(
    () => [...(data?.mesesDisponiveis ?? [])].sort((a, b) => a.localeCompare(b)),
    [data?.mesesDisponiveis],
  );
  const years = useMemo(
    () => [...new Set(monthsAvailable.map((month) => month.slice(0, 4)))].sort(
      (a, b) => Number(b) - Number(a),
    ),
    [monthsAvailable],
  );

  useEffect(() => {
    if (years.length && !years.includes(selectedYear)) {
      setSelectedYear(years[0]);
    }
  }, [selectedYear, years]);

  useEffect(() => {
    if (selectedMonth.slice(0, 4) === selectedYear) return;
    const monthsForYear = monthsAvailable.filter((month) => month.startsWith(`${selectedYear}-`));
    const fallbackMonth = selectedYear === currentYear
      ? currentMonth
      : `${selectedYear}-01`;
    setSelectedMonth(monthsForYear.at(-1) ?? fallbackMonth);
  }, [currentMonth, currentYear, monthsAvailable, selectedMonth, selectedYear]);

  const monthlyData = useMemo(() => {
    const records = new Map(
      (data?.graficos.receitaDespesaMes ?? []).map((item) => [item.mes, item]),
    );
    return MONTHS.map((month, index) => {
      const key = monthKey(selectedYear, index + 1);
      const item = records.get(key);
      const receitas = item
        ? valuesMode === "realizados"
          ? item.receitaRecebida
          : item.receitaPrevista
        : 0;
      const despesas = item
        ? valuesMode === "realizados"
          ? item.despesaPaga
          : item.despesaPrevista
        : 0;
      return {
        key,
        mes: formatMonth(key, true),
        receitas,
        despesas,
        saldo: receitas - despesas,
      };
    });
  }, [data?.graficos.receitaDespesaMes, selectedYear, valuesMode]);

  const selectedMonthData = monthlyData.find((item) => item.key === selectedMonth);
  const monthlyCategories = useMemo(() => {
    const categories = valuesMode === "realizados"
      ? data?.graficos.despesasPagasPorCategoriaMes ?? []
      : data?.graficos.despesasPorCategoriaMes ?? [];
    return categories
      .filter((item) => item.mes === selectedMonth)
      .map((item) => ({ name: item.categoria, value: item.valor }))
      .sort((a, b) => b.value - a.value);
  },
    [data?.graficos.despesasPagasPorCategoriaMes, data?.graficos.despesasPorCategoriaMes, selectedMonth, valuesMode],
  );
  const annualCategories = useMemo(
    () => [...(valuesMode === "realizados"
      ? data?.graficos.gastosPagosPorCategoria ?? []
      : data?.graficos.gastosPorCategoria ?? [])]
      .sort((a, b) => b.value - a.value),
    [data?.graficos.gastosPagosPorCategoria, data?.graficos.gastosPorCategoria, valuesMode],
  );
  const annualExpenses = annualCategories.reduce((total, item) => total + item.value, 0);
  const monthlyExpenses = monthlyCategories.reduce((total, item) => total + item.value, 0);
  const periodLabel = formatMonth(selectedMonth);

  if (loading && !data) return <DashboardSkeleton dark={dark} />;
  if (error || !data) {
    return (
      <section className="flex min-h-[70vh] items-center justify-center">
        <div className={`max-w-md rounded-2xl border p-8 text-center shadow-sm ${dark ? "border-slate-700 bg-[#202124]" : "border-slate-200 bg-white"}`}>
          <h1 className={`text-xl font-semibold ${dark ? "text-white" : "text-slate-900"}`}>
            Não foi possível carregar o dashboard
          </h1>
          <p className="mt-2 text-sm text-slate-500">Confira sua conexão e tente novamente.</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-6 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
          >
            Tentar novamente
          </button>
        </div>
      </section>
    );
  }

  const panelClass = dark
    ? "border-[#2a2b31] bg-[#202124]"
    : "border-slate-200 bg-white";
  const titleClass = dark ? "text-slate-100" : "text-slate-900";
  const mutedClass = dark ? "text-slate-400" : "text-slate-500";
  const axisColor = dark ? "#9ca3af" : "#64748b";
  const tooltipStyle = {
    backgroundColor: dark ? "#17181d" : "#ffffff",
    border: `1px solid ${dark ? "#363740" : "#e2e8f0"}`,
    borderRadius: "10px",
    color: dark ? "#e5e7eb" : "#0f172a",
  };

  return (
    <div className={`-m-6 flex min-h-screen ${dark ? "bg-[#111114] text-slate-100" : "bg-slate-100 text-slate-900"}`}>
      <aside className={`hidden w-48 shrink-0 flex-col px-4 py-7 lg:flex ${dark ? "bg-[#100f1e]" : "bg-slate-900"}`}>
        <Link href="/dashboard" className="mb-12 flex items-center gap-3 px-1">
          <ChartPie size={32} className="shrink-0 text-indigo-400" />
          <span className="text-sm font-bold leading-tight text-white">
            Dashboard
            <span className="block">Finanças Pessoais</span>
          </span>
        </Link>

        <p className="mb-3 px-1 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
          Ano
        </p>
        <div className="mb-8 flex flex-col gap-1">
          {(years.length ? years : [currentYear]).map((year) => (
            <button
              key={year}
              type="button"
              onClick={() => setSelectedYear(year)}
              aria-pressed={selectedYear === year}
              className={`rounded-md px-3 py-1.5 text-left text-sm transition-colors ${
                selectedYear === year
                  ? "bg-indigo-500 font-semibold text-white"
                  : "text-slate-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              {year}
            </button>
          ))}
        </div>

        <p className="mb-3 px-1 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
          Mês
        </p>
        <div className="flex flex-col gap-0.5">
          {MONTHS.map((month, index) => {
            const key = monthKey(selectedYear, index + 1);
            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedMonth(key)}
                aria-pressed={selectedMonth === key}
                className={`rounded-md px-3 py-1.5 text-left text-sm capitalize transition-colors ${
                  selectedMonth === key
                    ? "bg-indigo-500 font-semibold text-white"
                    : "text-slate-400 hover:bg-white/5 hover:text-white"
                }`}
              >
                {month}
              </button>
            );
          })}
        </div>
      </aside>

      <main className="min-w-0 flex-1 p-4 sm:p-6 xl:p-7">
        <header className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className={`text-xs font-semibold uppercase tracking-[0.16em] ${dark ? "text-indigo-300" : "text-indigo-600"}`}>
              Visão geral
            </p>
            <h1 className={`mt-1 text-2xl font-bold tracking-tight sm:text-3xl ${titleClass}`}>
              Olá, {session?.user?.name || "usuário"}
            </h1>
            <p className={`mt-1 text-sm capitalize ${mutedClass}`}>
              Acompanhe suas finanças em {periodLabel} de {selectedYear}.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className={`relative inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold ${
              dark
                ? "border-slate-700 bg-[#202124] text-slate-200"
                : "border-slate-200 bg-white text-slate-700"
            }`}>
              <span className="hidden sm:inline">Valores</span>
              <select
                aria-label="Tipo de valores do dashboard"
                value={valuesMode}
                onChange={(event) => setValuesMode(event.target.value === "realizados" ? "realizados" : "previstos")}
                className="appearance-none bg-transparent pr-5 text-sm font-semibold outline-none"
              >
                <option value="previstos">Previstos</option>
                <option value="realizados">Realizados</option>
              </select>
              <ChevronDown size={14} className="pointer-events-none absolute right-3 text-slate-400" />
            </label>
            <button
              type="button"
              onClick={toggleTheme}
              aria-pressed={dark}
              className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition-colors ${
                dark
                  ? "border-slate-700 bg-[#202124] text-slate-200 hover:bg-[#292a30]"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {dark ? <Sun size={16} /> : <Moon size={16} />}
              <span className="hidden sm:inline">{dark ? "Modo claro" : "Modo escuro"}</span>
            </button>
            <Link
              href="/financeiro/receitas-realizadas/novo"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-500"
            >
              <Plus size={16} /> <span className="hidden sm:inline">Nova receita</span>
            </Link>
            <Link
              href="/financeiro/despesas-previstas/novo"
              className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition-colors ${
                dark
                  ? "border-slate-700 bg-[#202124] text-slate-200 hover:bg-[#292a30]"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Plus size={16} /> <span className="hidden sm:inline">Nova despesa</span>
            </Link>
          </div>
        </header>

        <section className="mb-2 flex gap-2 overflow-x-auto pb-1 lg:hidden" aria-label="Selecionar ano">
          {(years.length ? years : [currentYear]).map((year) => (
            <button
              key={year}
              type="button"
              onClick={() => setSelectedYear(year)}
              aria-pressed={selectedYear === year}
              className={`shrink-0 rounded-lg px-3 py-2 text-xs font-semibold ${
                selectedYear === year
                  ? "bg-indigo-600 text-white"
                  : dark
                    ? "bg-[#202124] text-slate-400"
                    : "bg-white text-slate-600"
              }`}
            >
              {year}
            </button>
          ))}
        </section>
        <section className="mb-5 flex gap-2 overflow-x-auto pb-1 lg:hidden" aria-label="Selecionar mês">
          {MONTHS.map((month, index) => {
            const key = monthKey(selectedYear, index + 1);
            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedMonth(key)}
                aria-pressed={selectedMonth === key}
                className={`shrink-0 rounded-lg px-3 py-2 text-xs font-semibold capitalize ${
                  selectedMonth === key
                    ? "bg-indigo-600 text-white"
                    : dark
                      ? "bg-[#202124] text-slate-400"
                      : "bg-white text-slate-600"
                }`}
              >
                {month.slice(0, 3)}
              </button>
            );
          })}
        </section>

        {error && (
          <p role="status" className="mb-4 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-sm text-rose-300">
            Não foi possível atualizar os dados. Exibindo as informações carregadas anteriormente.
          </p>
        )}

        <div className={`space-y-5 transition-opacity ${loading ? "opacity-60" : "opacity-100"}`}>
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-4">
            <MetricCard
              title={valuesMode === "realizados" ? "Sobra do mês" : "Saldo previsto"}
              value={selectedMonthData?.saldo ?? 0}
              subtitle={selectedMonthData?.saldo !== undefined && selectedMonthData.saldo < 0 ? "Atenção ao equilíbrio do mês" : valuesMode === "realizados" ? "Recebido menos pago" : "Receitas previstas menos despesas"}
              icon={<Wallet size={19} />}
              tone="indigo"
              values={monthlyData.map((item) => item.saldo)}
              dark={dark}
            />
            <MetricCard
              title={valuesMode === "realizados" ? "Despesas pagas" : "Despesas previstas"}
              value={selectedMonthData?.despesas ?? 0}
              subtitle={`${valuesMode === "realizados" ? "Recebido" : "Receita prevista"}: ${money(selectedMonthData?.receitas ?? 0)}`}
              icon={<TrendingDown size={19} />}
              tone="pink"
              values={monthlyData.map((item) => item.despesas)}
              dark={dark}
            />
            <DonutCard
              title={valuesMode === "realizados" ? "Despesas pagas no mês" : "Despesas previstas no mês"}
              data={monthlyCategories}
              total={monthlyExpenses}
              colors={CHART_COLORS}
              dark={dark}
              panelClass={panelClass}
              titleClass={titleClass}
              mutedClass={mutedClass}
              tooltipStyle={tooltipStyle}
            />
            <DonutCard
              title={valuesMode === "realizados" ? "Despesas pagas no ano" : "Despesas previstas no ano"}
              data={annualCategories}
              total={annualExpenses}
              colors={CHART_COLORS}
              dark={dark}
              panelClass={panelClass}
              titleClass={titleClass}
              mutedClass={mutedClass}
              tooltipStyle={tooltipStyle}
            />
          </section>

          <section className="grid grid-cols-1 gap-5 2xl:grid-cols-[minmax(0,1.25fr)_minmax(320px,0.9fr)]">
            <article className={`min-w-0 rounded-2xl border p-4 shadow-sm sm:p-5 ${panelClass}`}>
              <PanelHeading title="Análise mensal" subtitle={`${valuesMode === "realizados" ? "Recebido e pago" : "Previsto"} em ${selectedYear}`} dark={dark} />
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={monthlyData} margin={{ top: 14, right: 4, left: -18, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke={dark ? "#303138" : "#e2e8f0"} />
                  <XAxis dataKey="mes" tick={{ fontSize: 11, fill: axisColor }} axisLine={false} tickLine={false} />
                  <YAxis
                    tick={{ fontSize: 10, fill: axisColor }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(value: number) => value === 0 ? "R$ 0" : `R$ ${Math.round(value / 1000)}k`}
                  />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(value) => money(Number(value))}
                    labelStyle={{ color: dark ? "#e5e7eb" : "#0f172a" }}
                  />
                  <Legend wrapperStyle={{ color: axisColor, fontSize: 12 }} />
                  <Bar dataKey="receitas" name="Receitas" fill="#625ce6" radius={[4, 4, 0, 0]} maxBarSize={18} />
                  <Bar dataKey="despesas" name="Despesas" fill="#d34fba" radius={[4, 4, 0, 0]} maxBarSize={18} />
                </BarChart>
              </ResponsiveContainer>
            </article>

            <article className={`rounded-2xl border p-4 shadow-sm sm:p-5 ${panelClass}`}>
              <PanelHeading title="Participação anual" subtitle={`Peso de cada categoria nas despesas ${valuesMode === "realizados" ? "pagas" : "previstas"}`} dark={dark} />
              {annualExpenses > 0 ? (
                <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-3">
                  {annualCategories.slice(0, 6).map((item, index) => (
                    <ParticipationRing
                      key={item.name}
                      name={getCategoriaDespesaLabel(item.name)}
                      percentage={share(item.value, annualExpenses)}
                      color={CHART_COLORS[index % CHART_COLORS.length]}
                      dark={dark}
                    />
                  ))}
                </div>
              ) : (
                <EmptyChart dark={dark} />
              )}
            </article>
          </section>

          <section className="grid grid-cols-1 gap-5 2xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <article className={`rounded-2xl border p-4 shadow-sm sm:p-5 ${panelClass}`}>
              <PanelHeading
                title="Detalhamento de despesas"
                subtitle={`Categorias com maior valor ${valuesMode === "realizados" ? "pago" : "previsto"} em ${periodLabel}`}
                dark={dark}
              />
              {monthlyCategories.length ? (
                <div className="space-y-4 pt-2">
                  {monthlyCategories.slice(0, 6).map((item, index) => (
                    <div key={item.name}>
                      <div className="mb-1.5 flex items-center justify-between gap-3 text-xs sm:text-sm">
                        <span className={`min-w-0 truncate ${mutedClass}`}>{getCategoriaDespesaLabel(item.name)}</span>
                        <span className={`shrink-0 font-semibold ${titleClass}`}>{money(item.value)}</span>
                      </div>
                      <div className={`h-2 overflow-hidden rounded-full ${dark ? "bg-[#14151a]" : "bg-slate-100"}`}>
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${share(item.value, monthlyCategories[0].value)}%`,
                            backgroundColor: CHART_COLORS[index % CHART_COLORS.length],
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyChart dark={dark} />
              )}
            </article>

            <article className={`min-w-0 rounded-2xl border p-4 shadow-sm sm:p-5 ${panelClass}`}>
              <PanelHeading title="Receitas e despesas" subtitle={`${valuesMode === "realizados" ? "Valores recebidos e pagos" : "Valores previstos"} em ${selectedYear}`} dark={dark} />
              <ResponsiveContainer width="100%" height={235}>
                <AreaChart data={monthlyData} margin={{ top: 12, right: 6, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#625ce6" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#625ce6" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="expenseFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#d34fba" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#d34fba" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke={dark ? "#303138" : "#e2e8f0"} />
                  <XAxis dataKey="mes" tick={{ fontSize: 10, fill: axisColor }} axisLine={false} tickLine={false} />
                  <YAxis
                    tick={{ fontSize: 10, fill: axisColor }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(value: number) => value === 0 ? "R$ 0" : `R$ ${Math.round(value / 1000)}k`}
                  />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(value) => money(Number(value))}
                    labelStyle={{ color: dark ? "#e5e7eb" : "#0f172a" }}
                  />
                  <Legend wrapperStyle={{ color: axisColor, fontSize: 12 }} />
                  <Area type="monotone" dataKey="receitas" name="Receitas" stroke="#625ce6" strokeWidth={2.5} fill="url(#revenueFill)" />
                  <Area type="monotone" dataKey="despesas" name="Despesas" stroke="#d34fba" strokeWidth={2.5} fill="url(#expenseFill)" />
                  <Line type="monotone" dataKey="saldo" name="Saldo" stroke="#f0b52e" strokeWidth={1.5} dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            </article>
          </section>

          <footer className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-5 py-4 ${panelClass}`}>
            <div>
              <p className={`font-semibold ${titleClass}`}>Quer analisar seus lançamentos?</p>
              <p className={`mt-1 text-sm ${mutedClass}`}>Acesse a visão financeira completa para filtrar e conferir os detalhes.</p>
            </div>
            <Link
              href="/financeiro/receitas-previstas"
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500"
            >
              Ver lançamentos financeiros <ArrowUpRight size={16} />
            </Link>
          </footer>
        </div>

        {loading && data && (
          <div className="pointer-events-none fixed right-8 top-8 flex items-center gap-2 rounded-full bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-lg">
            <span className="h-3 w-3 animate-spin rounded-full border-2 border-white/40 border-t-white" />
            Atualizando
          </div>
        )}
      </main>
    </div>
  );
}

function MetricCard({
  title,
  value,
  subtitle,
  icon,
  tone,
  values,
  dark,
}: {
  title: string;
  value: number;
  subtitle: string;
  icon: React.ReactNode;
  tone: "indigo" | "pink";
  values: number[];
  dark: boolean;
}) {
  const accent = tone === "indigo" ? "#625ce6" : "#d34fba";
  const colorClass = tone === "indigo" ? "text-indigo-400" : "text-pink-400";
  const path = sparklinePath(values);

  return (
    <article className={`relative min-h-36 overflow-hidden rounded-2xl border p-4 shadow-sm sm:p-5 ${dark ? "border-[#2a2b31] bg-[#202124]" : "border-slate-200 bg-white"}`}>
      <div className="relative z-10 flex items-start justify-between gap-2">
        <div>
          <p className={`text-sm ${dark ? "text-slate-300" : "text-slate-500"}`}>{title}</p>
          <p className={`mt-3 truncate text-xl font-bold tracking-tight sm:text-2xl ${dark ? "text-white" : "text-slate-900"}`}>{money(value)}</p>
          <p className={`mt-1.5 text-xs ${dark ? "text-slate-400" : "text-slate-500"}`}>{subtitle}</p>
        </div>
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${dark ? "bg-white/5" : "bg-slate-50"} ${colorClass}`}>
          {icon}
        </span>
      </div>
      <svg viewBox="0 0 100 42" preserveAspectRatio="none" aria-hidden="true" className="absolute bottom-0 right-0 h-14 w-1/2 opacity-70">
        <path d={`${path} L 100 42 L 0 42 Z`} fill={accent} fillOpacity={dark ? 0.17 : 0.1} />
        <path d={path} fill="none" stroke={accent} strokeWidth="2" />
      </svg>
    </article>
  );
}

function sparklinePath(values: number[]) {
  if (!values.length) return "M 0 30 L 100 30";
  const min = Math.min(...values);
  const range = Math.max(...values) - min || 1;
  return values.map((value, index) => {
    const x = values.length === 1 ? 50 : (index / (values.length - 1)) * 100;
    const y = 36 - ((value - min) / range) * 30;
    return `${index === 0 ? "M" : "L"} ${x} ${y}`;
  }).join(" ");
}

function DonutCard({
  title,
  data,
  total,
  colors,
  dark,
  panelClass,
  titleClass,
  mutedClass,
  tooltipStyle,
}: {
  title: string;
  data: CategoryValue[];
  total: number;
  colors: string[];
  dark: boolean;
  panelClass: string;
  titleClass: string;
  mutedClass: string;
  tooltipStyle: React.CSSProperties;
}) {
  const chartData = data.filter((item) => item.value > 0).slice(0, 6);
  const primaryShare = chartData.length ? share(chartData[0].value, total) : 0;
  return (
    <article className={`min-w-0 rounded-2xl border p-4 shadow-sm sm:p-5 ${panelClass}`}>
      <h2 className={`mb-2 truncate text-sm font-semibold ${titleClass}`}>{title}</h2>
      {chartData.length ? (
        <div className="flex items-center gap-1">
          <div className="relative h-32 min-w-0 flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={chartData} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="88%" paddingAngle={2} stroke="none">
                  {chartData.map((item, index) => (
                    <Cell key={item.name} fill={colors[index % colors.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(value) => money(Number(value))}
                  itemStyle={{ color: dark ? "#e5e7eb" : "#0f172a" }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className={`text-lg font-bold ${titleClass}`}>{primaryShare}%</span>
              <span className={`text-[9px] ${mutedClass}`}>do total</span>
            </div>
          </div>
          <ul className="min-w-0 flex-1 space-y-1.5">
            {chartData.slice(0, 5).map((item, index) => (
              <li key={item.name} className="flex min-w-0 items-center gap-1.5">
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: colors[index % colors.length] }} />
                <span className={`truncate text-[10px] ${mutedClass}`}>{getCategoriaDespesaLabel(item.name)}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className={`flex h-32 items-center justify-center text-xs ${mutedClass}`}>Sem despesas no período</div>
      )}
      {total > 0 && <p className={`mt-1 text-center text-xs ${mutedClass}`}>{money(total)}</p>}
    </article>
  );
}

function PanelHeading({ title, subtitle, dark }: { title: string; subtitle: string; dark: boolean }) {
  return (
    <div className="mb-3 flex items-start justify-between gap-3">
      <div>
        <h2 className={`text-base font-semibold ${dark ? "text-slate-100" : "text-slate-900"}`}>{title}</h2>
        <p className={`mt-0.5 text-xs ${dark ? "text-slate-400" : "text-slate-500"}`}>{subtitle}</p>
      </div>
      <ChevronRight size={17} className={`mt-1 shrink-0 ${dark ? "text-slate-500" : "text-slate-400"}`} />
    </div>
  );
}

function ParticipationRing({
  name,
  percentage,
  color,
  dark,
}: {
  name: string;
  percentage: number;
  color: string;
  dark: boolean;
}) {
  return (
    <div className="flex flex-col items-center gap-2 py-1">
      <div
        className="flex h-[68px] w-[68px] items-center justify-center rounded-full"
        style={{ background: `conic-gradient(${color} ${percentage}%, ${dark ? "#131419" : "#e2e8f0"} ${percentage}% 100%)` }}
      >
        <div className={`flex h-[52px] w-[52px] items-center justify-center rounded-full text-sm font-semibold ${dark ? "bg-[#202124] text-slate-100" : "bg-white text-slate-800"}`}>
          {percentage}%
        </div>
      </div>
      <span className={`max-w-full truncate text-center text-[10px] ${dark ? "text-slate-400" : "text-slate-500"}`}>
        {name}
      </span>
    </div>
  );
}

function EmptyChart({ dark }: { dark: boolean }) {
  return (
    <div className={`flex h-36 items-center justify-center text-sm ${dark ? "text-slate-500" : "text-slate-400"}`}>
      Nenhuma despesa encontrada no período.
    </div>
  );
}

function DashboardSkeleton({ dark }: { dark: boolean }) {
  const skeleton = dark ? "bg-[#292a30]" : "bg-slate-200";
  return (
    <div className={`-m-6 min-h-screen p-6 ${dark ? "bg-[#111114]" : "bg-slate-100"}`}>
      <div className="mx-auto max-w-[1500px] animate-pulse space-y-5">
        <div className={`h-20 rounded-2xl ${skeleton}`} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-4">
          {[1, 2, 3, 4].map((item) => <div key={item} className={`h-36 rounded-2xl ${skeleton}`} />)}
        </div>
        <div className={`h-72 rounded-2xl ${skeleton}`} />
        <div className={`h-64 rounded-2xl ${skeleton}`} />
      </div>
    </div>
  );
}
