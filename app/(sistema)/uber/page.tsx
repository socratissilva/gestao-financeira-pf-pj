//app/(sistema)/uber/page.tsx
"use client";
import Link from "next/link";

import {
    CalendarDays,
    ChartPie,
    Filter,
    TrendingUp,
    Fuel,
    Wallet,
    Target,
    Car,
    Clock3,
} from "lucide-react";

import {
    ResponsiveContainer,
    BarChart,
    Bar,
    CartesianGrid,
    XAxis,
    YAxis,
    Tooltip,
    Legend,
    LineChart,
    Line,
} from "recharts";

import { useEffect, useMemo, useState } from "react";

interface Ganho {
    data: string;
    valorBruto: number;
    horasTrabalhadas: number;
    kmRodados: number;
}

interface Combustivel {
    data: string;
    valor: number;
    litros: number;
    km: number;
    tipoCombustivel?: "Gasolina" | "Etanol";
    tipoVeiculo?: "Carro" | "Moto";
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

export default function UberOverview() {
    const [filterType, setFilterType] =
        useState<"day" | "month" | "year">("month");
    const [fuelFilter, setFuelFilter] =
        useState<"Todos" | "Gasolina" | "Etanol">("Todos");
    const [vehicleFilter, setVehicleFilter] =
        useState<"Todos" | "Carro" | "Moto">("Todos");

    const hoje = new Date();
    const anoAtual = String(hoje.getFullYear());
    const mesAtual = `${String(hoje.getMonth() + 1).padStart(2, "0")}-${anoAtual}`;

    const formatDateInput = (date: Date) => {
        const year = date.getFullYear();
        const month = String(
            date.getMonth() + 1
        ).padStart(2, "0");
        const day = String(
            date.getDate()
        ).padStart(2, "0");

        return `${year}-${month}-${day}`;
    };

    const parseDate = (value: string) => {
        // evita shift de timezone
        const [y, m, d] = value.split("T")[0].split("-").map(Number);
        return new Date(y, m - 1, d);
    };

    const [selectedMonth, setSelectedMonth] = useState(mesAtual);

    const [startDate, setStartDate] = useState(() => {
        const hoje = new Date();

        return formatDateInput(
            new Date(
                hoje.getFullYear(),
                hoje.getMonth(),
                1
            )
        );
    });
    useState(
        formatDateInput(
            new Date(
                hoje.getFullYear(),
                hoje.getMonth(),
                1
            )
        )
    );

    const [endDate, setEndDate] = useState(() => {
        const hoje = new Date();

        return formatDateInput(
            new Date(
                hoje.getFullYear(),
                hoje.getMonth() + 1,
                0
            )
        );
    });
    useState(
        formatDateInput(
            new Date(
                hoje.getFullYear(),
                hoje.getMonth() + 1,
                0
            )
        )
    );

    // NOVOS STATES
    const [ganhos, setGanhos] =
        useState<Ganho[]>([]);

    const [combustiveis, setCombustiveis] =
        useState<Combustivel[]>([]);

    const [loading, setLoading] =
        useState(true);

    useEffect(() => {
        const carregarDados = async () => {
            try {
                setLoading(true);

                const [
                    ganhosRes,
                    combustivelRes,
                ] = await Promise.all([
                    fetch("/api/uber/ganhos"),
                    fetch("/api/uber/combustivel"),
                ]);

                const ganhosData = await ganhosRes.json();
                const combustivelData = await combustivelRes.json();

                setGanhos(ganhosData.ganhos || []);
                setCombustiveis(
                    combustivelData.abastecimentos || []
                );
            } catch (error) {
                console.error(error);
            } finally {
                setLoading(false);
            }
        };

        carregarDados();
    }, []);

    const [selectedYear, setSelectedYear] =
        useState(
            new Date().getFullYear().toString()
        );

    const ganhosFiltrados = useMemo(() => {
        return ganhos.filter((item) => {
            const data = parseDate(item.data);
            if (filterType === "month") {
                const [mes, ano] = selectedMonth.split("-");

                const dataMes = data.getMonth() + 1;
                const dataAno = data.getFullYear();

                return (
                    dataMes === Number(mes) &&
                    dataAno === Number(ano)
                );
            }

            if (filterType === "year") {
                return (
                    data.getUTCFullYear() === Number(selectedYear)
                );
            }

            if (filterType === "day") {
                return (
                    data >= new Date(startDate) &&
                    data <= new Date(endDate)
                );
            }

            return true;
        });
    }, [
        ganhos,
        filterType,
        selectedMonth,
        selectedYear,
        startDate,
        endDate,
    ]);

    const combustiveisFiltrados = useMemo(() => {
        return combustiveis.filter((item) => {
            const data = parseDate(item.data);

            if (filterType === "month") {
                const [mes, ano] = selectedMonth.split("-");

                const dataMes = data.getMonth() + 1;
                const dataAno = data.getFullYear();

                return (
                    dataMes === Number(mes) &&
                    dataAno === Number(ano) &&
                    (fuelFilter === "Todos" || item.tipoCombustivel === fuelFilter) &&
                    (vehicleFilter === "Todos" || item.tipoVeiculo === vehicleFilter)
                );
            }

            if (filterType === "year") {
                return (
                    data.getUTCFullYear() === Number(selectedYear) &&
                    (fuelFilter === "Todos" || item.tipoCombustivel === fuelFilter) &&
                    (vehicleFilter === "Todos" || item.tipoVeiculo === vehicleFilter)
                );
            }

            if (filterType === "day") {
                return (
                    data >= new Date(startDate) &&
                    data <= new Date(endDate) &&
                    (fuelFilter === "Todos" || item.tipoCombustivel === fuelFilter) &&
                    (vehicleFilter === "Todos" || item.tipoVeiculo === vehicleFilter)
                );
            }

            return (
                (fuelFilter === "Todos" || item.tipoCombustivel === fuelFilter) &&
                (vehicleFilter === "Todos" || item.tipoVeiculo === vehicleFilter)
            );
        });
    }, [
        combustiveis,
        fuelFilter,
        vehicleFilter,
        filterType,
        selectedMonth,
        selectedYear,
        startDate,
        endDate,
    ]);

    const consumoPorCategoria = useMemo(() => {
        return (["Carro", "Moto"] as const).flatMap((veiculo) =>
            (["Gasolina", "Etanol"] as const).map((combustivel) => {
                const abastecimentos = combustiveisFiltrados.filter(
                    (item) =>
                        item.tipoVeiculo === veiculo &&
                        item.tipoCombustivel === combustivel
                );
                const litros = abastecimentos.reduce(
                    (total, item) => total + Number(item.litros || 0),
                    0
                );
                const km = abastecimentos.reduce(
                    (total, item) => total + Number(item.km || 0),
                    0
                );

                return {
                    veiculo,
                    combustivel,
                    consumo: litros > 0 ? km / litros : null,
                    quantidade: abastecimentos.length,
                };
            })
        );
    }, [combustiveisFiltrados]);

    const totalGanhos = useMemo(() => {
        return ganhosFiltrados.reduce(
            (acc, item) => acc + Number(item.valorBruto || 0),
            0
        );
    }, [ganhosFiltrados]);

    const totalCombustivel = useMemo(() => {
        return combustiveisFiltrados.reduce(
            (acc, item) => acc + Number(item.valor || 0),
            0
        );
    }, [combustiveisFiltrados]);

    const lucroLiquido =
        totalGanhos -
        totalCombustivel;

    const formatMoney = (value: number) =>
        value.toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL",
        });

    const stats = [
        {
            label: "Ganhos Totais",
            value: formatMoney(totalGanhos),
            percentage: "",
            icon: TrendingUp,
            color: "bg-green-50",
            text: "text-green-600",
        },

        {
            label: "Combustível",
            value: formatMoney(totalCombustivel),
            percentage:
                totalGanhos > 0
                    ? `${(
                        (totalCombustivel / totalGanhos) *
                        100
                    ).toFixed(1)}% da receita`
                    : "0%",
            icon: Fuel,
            color: "bg-orange-50",
            text: "text-orange-600",
        },

    ];

    const totalHoras = useMemo(() => {
        return ganhosFiltrados.reduce(
            (acc, item) => acc + Number(item.horasTrabalhadas || 0),
            0
        );
    }, [ganhosFiltrados]);

    const totalKm = useMemo(() => {
        return ganhosFiltrados.reduce(
            (acc, item) => acc + Number(item.kmRodados || 0),
            0
        );
    }, [ganhosFiltrados]);

    const ganhoPorHora =
        totalHoras > 0
            ? totalGanhos / totalHoras
            : 0;

    const ganhoPorKm =
        totalKm > 0
            ? totalGanhos / totalKm
            : 0;

    const margemLucro =
        totalGanhos > 0
            ? (lucroLiquido / totalGanhos) * 100
            : 0;

    const percentualCombustivel =
        totalGanhos > 0
            ? (totalCombustivel / totalGanhos) * 100
            : 0;

    const scoreSaude = Math.round(
        (
            margemLucro * 0.4 +
            (100 - percentualCombustivel) * 0.3 +
            Math.min((ganhoPorHora / 50) * 100, 100) * 0.1
        ) / 0.8
    );

    const classificacaoSaude =
        scoreSaude >= 90
            ? "Excelente"
            : scoreSaude >= 75
                ? "Muito Boa"
                : scoreSaude >= 60
                    ? "Boa"
                    : scoreSaude >= 40
                        ? "Regular"
                        : "Crítica";

    const corSaude =
        scoreSaude >= 75
            ? "text-green-700"
            : scoreSaude >= 50
                ? "text-yellow-600"
                : "text-red-600";

    const chartData = useMemo(() => {
        const meses: Record<
            string,
            {
                mes: string;
                ordem: number;
                ganhos: number;
                despesas: number;
                lucro: number;
            }
        > = {};

        ganhosFiltrados.forEach((item) => {
            const data = parseDate(item.data);

            const chave = `${String(data.getMonth() + 1).padStart(2, "0")}-${data.getFullYear()}`;

            if (!meses[chave]) {
                meses[chave] = {
                    mes: chave,
                    ordem: data.getFullYear() * 100 + (data.getMonth() + 1),
                    ganhos: 0,
                    despesas: 0,
                    lucro: 0,
                };
            }

            meses[chave].ganhos += Number(item.valorBruto || 0);
        });

        combustiveisFiltrados.forEach((item) => {
            const data = parseDate(item.data);

            const chave = `${String(data.getMonth() + 1).padStart(2, "0")}-${data.getFullYear()}`;

            if (!meses[chave]) {
                meses[chave] = {
                    mes: chave,
                    ordem: data.getFullYear() * 100 + (data.getMonth() + 1),
                    ganhos: 0,
                    despesas: 0,
                    lucro: 0,
                };
            }

            meses[chave].despesas += Number(item.valor || 0);
        });

        return Object.values(meses)
            .sort((a, b) => a.ordem - b.ordem)
            .map((item) => {
                const [mes, ano] = item.mes.split("-");

                const nomeMes = new Date(Number(ano), Number(mes) - 1)
                    .toLocaleDateString("pt-BR", { month: "short" });

                return {
                    ...item,
                    mes: `${nomeMes} ${ano}`,
                    lucro: item.ganhos - item.despesas,
                };
            });
    }, [ganhosFiltrados, combustiveisFiltrados]);

    const indicadores = [
        {
            label: "Horas Trabalhadas",
            value: `${totalHoras.toFixed(1)}h`,
            icon: Clock3,
            color: "text-slate-500",
        },
        {
            label: "KM Rodados",
            value: `${totalKm.toLocaleString("pt-BR")} km`,
            icon: Car,
            color: "text-slate-500",
        },
        {
            label: "Ganho por Hora",
            value: `${formatMoney(ganhoPorHora)}/h`,
            icon: TrendingUp,
            color: "text-green-600",
        },
        {
            label: "Ganho por KM",
            value: `${formatMoney(ganhoPorKm)}/km`,
            icon: Fuel,
            color: "text-blue-600",
        },
        {
            label: "Saúde Financeira",
            value: `${scoreSaude}/100 ${classificacaoSaude}`,
            icon: Target,
            color: corSaude,
            badge: true,
        },
    ];

    const mesesDisponiveis = useMemo(() => {
        const meses = new Set<string>();

        ganhos.forEach((item) => {
            const data = parseDate(item.data);

            const mes = String(data.getMonth() + 1).padStart(2, "0");
            const ano = data.getFullYear();

            meses.add(`${mes}-${ano}`);
        });

        return Array.from(meses).sort((a, b) => {
            const [mesA, anoA] = a.split("-").map(Number);
            const [mesB, anoB] = b.split("-").map(Number);

            return anoB * 100 + mesB - (anoA * 100 + mesA);
        });
    }, [ganhos]);


    const anosDisponiveis = useMemo(() => {
        const anos = new Set<string>();

        ganhos.forEach((item) => {
            anos.add(
                String(
                    new Date(item.data).getFullYear()
                )
            );
        });

        return Array.from(anos).sort(
            (a, b) => Number(b) - Number(a)
        );
    }, [ganhos]);

    useEffect(() => {
        if (mesesDisponiveis.length > 0) {
            setSelectedMonth((mesAtual) => {
                // Se o mês atual ainda existe na lista, mantém a seleção
                if (
                    mesAtual &&
                    mesesDisponiveis.includes(mesAtual)
                ) {
                    return mesAtual;
                }

                // Caso contrário, usa o mês mais recente com dados
                return mesesDisponiveis[0];
            });
        }
    }, [mesesDisponiveis]);

    useEffect(() => {
        if (
            anosDisponiveis.length > 0 &&
            !anosDisponiveis.includes(selectedYear)
        ) {
            setSelectedYear(
                anosDisponiveis[0]
            );
        }
    }, [anosDisponiveis, selectedYear]);

    function selecionarAno(ano: string) {
        setSelectedYear(ano);

        if (filterType !== "month") return;

        const [mes] = selectedMonth.split("-");
        const mesAnoAtual = `${mes}-${ano}`;
        const mesesDoAno = mesesDisponiveis.filter((item) => item.endsWith(`-${ano}`));

        setSelectedMonth(
            mesesDoAno.includes(mesAnoAtual)
                ? mesAnoAtual
                : mesesDoAno[0] ?? `${String(hoje.getMonth() + 1).padStart(2, "0")}-${ano}`
        );
    }

    function selecionarTipoFiltro(tipo: "day" | "month" | "year") {
        setFilterType(tipo);
        if (tipo === "month") {
            const [month, year] = selectedMonth.split("-");
            if (year !== selectedYear) {
                const mesAnoPreferido = `${month}-${selectedYear}`;
                const mesesDoAno = mesesDisponiveis.filter((item) => item.endsWith(`-${selectedYear}`));
                setSelectedMonth(
                    mesesDoAno.includes(mesAnoPreferido)
                        ? mesAnoPreferido
                        : mesesDoAno[0] ?? `${String(hoje.getMonth() + 1).padStart(2, "0")}-${selectedYear}`
                );
            }
        }
        if (tipo === "day") {
            setStartDate(formatDateInput(new Date(hoje.getFullYear(), hoje.getMonth(), 1)));
            setEndDate(formatDateInput(new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0)));
        }
    }

    const periodoLabel = filterType === "month"
        ? (() => {
            const [month, year] = selectedMonth.split("-").map(Number);
            return new Date(year, month - 1).toLocaleDateString("pt-BR", {
                month: "long",
                year: "numeric",
            });
        })()
        : filterType === "year"
            ? selectedYear
            : `${parseDate(startDate).toLocaleDateString("pt-BR")} a ${parseDate(endDate).toLocaleDateString("pt-BR")}`;

    const anosFiltro = anosDisponiveis.length ? anosDisponiveis : [anoAtual];

    return (
        <div className="-m-6 flex min-h-screen bg-slate-100 text-slate-900">
            <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col overflow-y-auto bg-slate-900 px-4 py-6 text-white lg:flex">
                <Link href="/uber" className="mb-8 flex items-center gap-3 px-1">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-300">
                        <ChartPie size={22} />
                    </span>
                    <span className="text-sm font-bold leading-tight">
                        Uber
                        <span className="block text-slate-400">Visão Geral</span>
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
                                        ? "bg-indigo-600 text-white shadow-sm"
                                        : "text-slate-400 hover:text-white"
                                }`}
                            >
                                {type === "month" ? "Mês" : type === "year" ? "Ano" : "Período"}
                            </button>
                        ))}
                    </div>
                </div>

                {filterType !== "day" && (
                    <>
                        <div className="mb-6">
                            <div className="mb-2 flex items-center justify-between px-1">
                                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500">Ano</p>
                                <CalendarDays size={14} className="text-slate-500" />
                            </div>
                            <div className="flex max-h-36 flex-col gap-1 overflow-y-auto">
                                {anosFiltro.map((ano) => (
                                    <button
                                        key={ano}
                                        type="button"
                                        onClick={() => selecionarAno(ano)}
                                        aria-pressed={selectedYear === ano}
                                        className={`rounded-lg px-3 py-2 text-left text-sm transition ${
                                            selectedYear === ano
                                                ? "bg-indigo-600 font-semibold text-white"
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
                                    {NOMES_MESES.map((mes, index) => {
                                        const chave = `${String(index + 1).padStart(2, "0")}-${selectedYear}`;
                                        return (
                                            <button
                                                key={chave}
                                                type="button"
                                                onClick={() => setSelectedMonth(chave)}
                                                aria-pressed={selectedMonth === chave}
                                                className={`rounded-lg px-3 py-2 text-left text-sm capitalize transition ${
                                                    selectedMonth === chave
                                                        ? "bg-indigo-600 font-semibold text-white"
                                                        : "text-slate-400 hover:bg-white/5 hover:text-white"
                                                }`}
                                            >
                                                {mes}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </>
                )}

                {filterType === "day" && (
                    <div className="space-y-3">
                        <label className="block text-xs font-medium text-slate-400">
                            Início
                            <input
                                type="date"
                                value={startDate}
                                onChange={(event) => setStartDate(event.target.value)}
                                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
                            />
                        </label>
                        <label className="block text-xs font-medium text-slate-400">
                            Fim
                            <input
                                type="date"
                                value={endDate}
                                onChange={(event) => setEndDate(event.target.value)}
                                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
                            />
                        </label>
                    </div>
                )}

                <div className="mt-auto border-t border-white/10 pt-4">
                    <p className="text-xs text-slate-500">Período selecionado</p>
                    <p className="mt-1 font-semibold capitalize text-slate-200">{periodoLabel}</p>
                </div>
            </aside>

            <main className="min-w-0 flex-1 p-4 sm:p-6 xl:p-7">
                <div className="mx-auto max-w-[1500px] space-y-5">
                    <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600">Visão geral</p>
                            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Uber</h1>
                            <p className="mt-1 text-sm capitalize text-slate-500">
                                Desempenho financeiro e operacional em {periodoLabel}.
                            </p>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm">
                                <Fuel className="h-4 w-4 shrink-0 text-orange-600" />
                                <span className="sr-only">Combustível</span>
                                <select
                                    aria-label="Filtrar por combustível"
                                    value={fuelFilter}
                                    onChange={(event) => setFuelFilter(event.target.value as typeof fuelFilter)}
                                    className="min-w-0 bg-transparent outline-none"
                                >
                                    <option value="Todos">Todos</option>
                                    <option value="Gasolina">Gasolina</option>
                                    <option value="Etanol">Etanol</option>
                                </select>
                            </label>
                            <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm">
                                <Car className="h-4 w-4 shrink-0 text-blue-600" />
                                <span className="sr-only">Veículo</span>
                                <select
                                    aria-label="Filtrar por veículo"
                                    value={vehicleFilter}
                                    onChange={(event) => setVehicleFilter(event.target.value as typeof vehicleFilter)}
                                    className="min-w-0 bg-transparent outline-none"
                                >
                                    <option value="Todos">Todos</option>
                                    <option value="Carro">Carro</option>
                                    <option value="Moto">Moto</option>
                                </select>
                            </label>
                        </div>
                    </header>

                    <section className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:hidden">
                        <label className="block">
                            <span className="mb-1 block text-xs font-semibold text-slate-600">Visualizar</span>
                            <select
                                value={filterType}
                                onChange={(event) => selecionarTipoFiltro(event.target.value as typeof filterType)}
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
                                    onChange={(event) => selecionarAno(event.target.value)}
                                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                                >
                                    {anosFiltro.map((ano) => <option key={ano} value={ano}>{ano}</option>)}
                                </select>
                            </label>
                        )}
                        {filterType === "month" && (
                            <label className="col-span-2 block">
                                <span className="mb-1 block text-xs font-semibold text-slate-600">Mês</span>
                                <select
                                    value={selectedMonth}
                                    onChange={(event) => setSelectedMonth(event.target.value)}
                                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm capitalize text-slate-900"
                                >
                                    {NOMES_MESES.map((mes, index) => {
                                        const chave = `${String(index + 1).padStart(2, "0")}-${selectedYear}`;
                                        return <option key={chave} value={chave}>{mes}</option>;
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
                                        onChange={(event) => setStartDate(event.target.value)}
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                                    />
                                </label>
                                <label className="block">
                                    <span className="mb-1 block text-xs font-semibold text-slate-600">Fim</span>
                                    <input
                                        type="date"
                                        value={endDate}
                                        onChange={(event) => setEndDate(event.target.value)}
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                                    />
                                </label>
                            </>
                        )}
                    </section>

                    {loading && (
                        <p role="status" className="rounded-lg bg-indigo-50 px-4 py-2 text-sm font-medium text-indigo-700">
                            Atualizando dados do Uber...
                        </p>
                    )}

                    <div className="space-y-5">
            {/* Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-4">

                {/* Receita Líquida */}
                <div className="rounded-2xl bg-indigo-600 p-5 text-white shadow-sm sm:p-6 lg:col-span-2">
                    <div className="mb-5 flex items-center justify-between">

                        <div>
                            <p className="text-sm text-blue-100">
                                Receita Líquida
                            </p>

                            <h2 className="mt-2 text-4xl font-bold">
                                {formatMoney(lucroLiquido)}
                            </h2>
                        </div>

                        <Wallet className="h-10 w-10 text-blue-100" />
                    </div>

                    <div className="flex items-center justify-between text-sm">
                        <span>
                            {margemLucro.toFixed(1)}% de margem de lucro
                        </span>

                        <span className="rounded-full bg-blue-500 px-3 py-1">
                            Dados Reais
                        </span>
                    </div>
                </div>

                {/* Cards menores */}
                {stats.map((stat, idx) => {
                    const Icon = stat.icon;

                    return (
                        <div
                            key={idx}
                            className={`rounded-2xl border border-slate-200 p-5 shadow-sm ${stat.color}`}
                        >
                            <div className="mb-4 flex items-center justify-between">

                                <Icon className={`h-6 w-6 ${stat.text}`} />

                                <span className={`text-xs font-semibold ${stat.text}`}>
                                    {stat.percentage}
                                </span>
                            </div>

                            <h3 className="text-sm font-medium text-slate-600">
                                {stat.label}
                            </h3>

                            <p className="mt-2 text-2xl font-bold text-slate-900">
                                {stat.value}
                            </p>
                        </div>
                    );
                })}
            </div>

            <section className="grid grid-cols-1 gap-5 2xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
            <article className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-200 px-6 py-4">
                    <h2 className="text-lg font-semibold text-slate-900">
                        Consumo médio por veículo e combustível
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Média ponderada em km/L no período e filtros selecionados
                    </p>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full min-w-[520px]">
                        <thead className="bg-slate-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-slate-600">
                                    Veículo
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-slate-600">
                                    Gasolina
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-slate-600">
                                    Etanol
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                            {(["Carro", "Moto"] as const).map((veiculo) => (
                                <tr key={veiculo}>
                                    <th className="px-6 py-4 text-left text-sm font-medium text-slate-900">
                                        <span className="inline-flex items-center gap-2">
                                            <Car className="h-4 w-4 text-blue-600" />
                                            {veiculo}
                                        </span>
                                    </th>
                                    {(["Gasolina", "Etanol"] as const).map((combustivel) => {
                                        const dado = consumoPorCategoria.find(
                                            (item) =>
                                                item.veiculo === veiculo &&
                                                item.combustivel === combustivel
                                        );

                                        return (
                                            <td
                                                key={combustivel}
                                                className="px-6 py-4 text-sm text-slate-700"
                                            >
                                                {dado?.consumo !== null && dado?.consumo !== undefined ? (
                                                    <>
                                                        <span className="font-semibold text-slate-900">
                                                            {dado.consumo.toLocaleString("pt-BR", {
                                                                minimumFractionDigits: 1,
                                                                maximumFractionDigits: 1,
                                                            })} km/L
                                                        </span>
                                                        <span className="ml-2 text-xs text-slate-500">
                                                            {dado.quantidade} abastecimentos
                                                        </span>
                                                    </>
                                                ) : (
                                                    <span className="text-slate-400">Sem dados</span>
                                                )}
                                            </td>
                                        );
                                    })}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </article>

            {/* Gráfico Financeiro */}
            <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                <div className="mb-4">
                    <h2 className="text-lg font-semibold text-slate-900">
                        Comparativo Financeiro
                    </h2>

                    <p className="text-sm text-slate-500">
                        Ganhos, despesas e lucro dos últimos 12 meses
                    </p>
                </div>

                <ResponsiveContainer width="100%" height={320}>
                    <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" />

                        <XAxis dataKey="mes" />

                        <YAxis />

                        <Tooltip
                            formatter={(value) => [
                                `R$ ${Number(value).toLocaleString("pt-BR", {
                                    minimumFractionDigits: 2,
                                })}`,
                            ]}
                        />

                        <Legend />

                        <Bar
                            dataKey="ganhos"
                            name="Ganhos"
                            fill="#22c55e"
                            radius={[6, 6, 0, 0]}
                        />

                        <Bar
                            dataKey="despesas"
                            name="Despesas"
                            fill="#ef4444"
                            radius={[6, 6, 0, 0]}
                        />
                    </BarChart>
                </ResponsiveContainer>
            </div>
            </section>

            {/* Linha de Lucro */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                <div className="mb-4">
                    <h2 className="text-lg font-semibold text-slate-900">
                        Tendência de Lucro
                    </h2>

                    <p className="text-sm text-slate-500">
                        Evolução do lucro líquido ao longo do tempo
                    </p>
                </div>

                <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" />

                        <XAxis dataKey="mes" />

                        <YAxis />

                        <Tooltip
                            formatter={(value) => [
                                `R$ ${Number(value).toLocaleString("pt-BR", {
                                    minimumFractionDigits: 2,
                                })}`,
                            ]}
                        />

                        <Line
                            type="monotone"
                            dataKey="lucro"
                            stroke="#2563eb"
                            strokeWidth={3}
                        />
                    </LineChart>
                </ResponsiveContainer>
            </div>

            {/* Resumos */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">

                {/* Resumo Inteligente */}
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

                    <div className="mb-5 flex items-center gap-3">
                        <Target className="h-6 w-6 text-blue-600" />

                        <h2 className="text-lg font-semibold text-slate-900">
                            Resumo Inteligente
                        </h2>
                    </div>

                    <div className="space-y-4 text-sm text-slate-700">

                        <div className="rounded-lg bg-green-50 p-4">
                            Lucro líquido atual: {formatMoney(lucroLiquido)}
                            Saúde financeira: {scoreSaude}/100 ({classificacaoSaude})
                        </div>

                        <div className="rounded-lg bg-orange-50 p-4">
                            Combustível representa{" "}
                            {totalGanhos > 0
                                ? ((totalCombustivel / totalGanhos) * 100).toFixed(1)
                                : 0}
                            % da receita.
                        </div>

                        <div className="rounded-lg bg-blue-50 p-4">
                            Ganho médio por hora: {formatMoney(ganhoPorHora)}
                        </div>

                    </div>
                </div>

                {/* Indicadores */}
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

                    <h2 className="mb-6 text-lg font-semibold text-slate-900">
                        Indicadores Operacionais
                    </h2>

                    <div className="space-y-5">
                        {indicadores.map((item, idx) => {
                            const Icon = item.icon;

                            return (
                                <div key={idx} className="flex items-center justify-between">

                                    <div className="flex items-center gap-3">
                                        <Icon className={`h-5 w-5 ${item.color}`} />

                                        <span className="text-slate-700">
                                            {item.label}
                                        </span>
                                    </div>

                                    {item.badge ? (
                                        <span className="rounded-full bg-green-100 px-3 py-1 text-sm font-semibold text-green-700">
                                            {item.value}
                                        </span>
                                    ) : (
                                        <span className={`font-semibold ${item.color}`}>
                                            {item.value}
                                        </span>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
                </div>
        </main>
        </div>
    );
}