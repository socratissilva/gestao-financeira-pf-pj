"use client";

import Link from "next/link";
import { CalendarDays, ChartPie, Filter } from "lucide-react";
import type { ReactNode } from "react";

type FilterType = "day" | "month" | "year";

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

interface UberDashboardLayoutProps {
  title: string;
  description: string;
  filterType: FilterType;
  selectedMonth: string;
  selectedYear: string;
  yearsAvailable: string[];
  startDate: string;
  endDate: string;
  onFilterTypeChange: (value: FilterType) => void;
  onMonthChange: (value: string) => void;
  onYearChange: (value: string) => void;
  onStartDateChange: (value: string) => void;
  onEndDateChange: (value: string) => void;
  actions?: ReactNode;
  toolbar?: ReactNode;
  children: ReactNode;
}

function getPeriodLabel(
  filterType: FilterType,
  selectedMonth: string,
  selectedYear: string,
  startDate: string,
  endDate: string,
) {
  if (filterType === "year") return selectedYear;
  if (filterType === "day") {
    const formatDate = (value: string) =>
      new Date(`${value}T12:00:00`).toLocaleDateString("pt-BR");
    return `${formatDate(startDate)} a ${formatDate(endDate)}`;
  }

  const [month, year] = selectedMonth.split("-").map(Number);
  if (!month || !year) return "Período selecionado";
  return new Date(year, month - 1).toLocaleDateString("pt-BR", {
    month: "long",
    year: "numeric",
  });
}

export default function UberDashboardLayout({
  title,
  description,
  filterType,
  selectedMonth,
  selectedYear,
  yearsAvailable,
  startDate,
  endDate,
  onFilterTypeChange,
  onMonthChange,
  onYearChange,
  onStartDateChange,
  onEndDateChange,
  actions,
  toolbar,
  children,
}: UberDashboardLayoutProps) {
  const years = Array.from(new Set([selectedYear, ...yearsAvailable])).sort(
    (first, second) => Number(second) - Number(first),
  );
  const periodLabel = getPeriodLabel(
    filterType,
    selectedMonth,
    selectedYear,
    startDate,
    endDate,
  );

  function selectYear(year: string) {
    onYearChange(year);
    const [month] = selectedMonth.split("-");
    onMonthChange(`${month || String(new Date().getMonth() + 1).padStart(2, "0")}-${year}`);
  }

  return (
    <div className="-m-6 flex min-h-screen bg-slate-100 text-slate-900">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col overflow-y-auto bg-slate-900 px-4 py-6 text-white lg:flex">
        <Link href="/uber" className="mb-8 flex items-center gap-3 px-1">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-300">
            <ChartPie size={22} />
          </span>
          <span className="text-sm font-bold leading-tight">
            Uber
            <span className="block text-slate-400">{title}</span>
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
                onClick={() => onFilterTypeChange(type)}
                aria-pressed={filterType === type}
                className={`rounded-md px-2 py-1.5 text-xs font-medium transition ${
                  filterType === type
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {type === "month" ? "Mês" : type === "year" ? "Ano" : "Período"}
              </button>
            ))}
          </div>
        </div>

        {filterType === "day" ? (
          <div className="space-y-3">
            <label className="block text-xs font-medium text-slate-400">
              Início
              <input
                type="date"
                value={startDate}
                onChange={(event) => onStartDateChange(event.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
              />
            </label>
            <label className="block text-xs font-medium text-slate-400">
              Fim
              <input
                type="date"
                value={endDate}
                onChange={(event) => onEndDateChange(event.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
              />
            </label>
          </div>
        ) : (
          <>
            <div className="mb-6">
              <div className="mb-2 flex items-center justify-between px-1">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500">Ano</p>
                <CalendarDays size={14} className="text-slate-500" />
              </div>
              <div className="flex max-h-36 flex-col gap-1 overflow-y-auto">
                {years.map((year) => (
                  <button
                    key={year}
                    type="button"
                    onClick={() => selectYear(year)}
                    aria-pressed={selectedYear === year}
                    className={`rounded-lg px-3 py-2 text-left text-sm transition ${
                      selectedYear === year
                        ? "bg-indigo-600 font-semibold text-white"
                        : "text-slate-400 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    {year}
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
                  {MONTHS.map((month, index) => {
                    const key = `${String(index + 1).padStart(2, "0")}-${selectedYear}`;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => onMonthChange(key)}
                        aria-pressed={selectedMonth === key}
                        className={`rounded-lg px-3 py-2 text-left text-sm capitalize transition ${
                          selectedMonth === key
                            ? "bg-indigo-600 font-semibold text-white"
                            : "text-slate-400 hover:bg-white/5 hover:text-white"
                        }`}
                      >
                        {month}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}

        <div className="mt-auto border-t border-white/10 pt-4">
          <p className="text-xs text-slate-500">Período selecionado</p>
          <p className="mt-1 font-semibold capitalize text-slate-200">{periodLabel}</p>
        </div>
      </aside>

      <main className="min-w-0 flex-1 p-4 sm:p-6 xl:p-7">
        <div className="mx-auto max-w-[1500px] space-y-5">
          <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600">Uber</p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
              <p className="mt-1 text-sm text-slate-500">{description} · <span className="capitalize">{periodLabel}</span></p>
            </div>
            {(toolbar || actions) && (
              <div className="flex flex-wrap items-center gap-2">
                {toolbar}
                {actions}
              </div>
            )}
          </header>

          <section className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:hidden">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600">Visualizar</span>
              <select
                value={filterType}
                onChange={(event) => onFilterTypeChange(event.target.value as FilterType)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="month">Por mês</option>
                <option value="year">Por ano</option>
                <option value="day">Por período</option>
              </select>
            </label>
            {filterType !== "day" && (
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-slate-600">Ano</span>
                <select
                  value={selectedYear}
                  onChange={(event) => selectYear(event.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  {years.map((year) => <option key={year} value={year}>{year}</option>)}
                </select>
              </label>
            )}
            {filterType === "month" && (
              <label className="col-span-2 block">
                <span className="mb-1 block text-xs font-semibold text-slate-600">Mês</span>
                <select
                  value={selectedMonth}
                  onChange={(event) => onMonthChange(event.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm capitalize text-slate-900"
                >
                  {MONTHS.map((month, index) => {
                    const key = `${String(index + 1).padStart(2, "0")}-${selectedYear}`;
                    return <option key={key} value={key}>{month}</option>;
                  })}
                </select>
              </label>
            )}
            {filterType === "day" && (
              <>
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold text-slate-600">Início</span>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(event) => onStartDateChange(event.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold text-slate-600">Fim</span>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(event) => onEndDateChange(event.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </label>
              </>
            )}
          </section>

          <div className="space-y-5">{children}</div>
        </div>
      </main>
    </div>
  );
}
