"use client";

import { Fragment, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import PageHeader from "@/components/PageHeader/PageHeader";
import {
    Edit,
    Plus,
    Trash2,
    TrendingDown,
    CheckCircle,
    Clock3,
    AlertTriangle,
    TrendingUp,
} from "lucide-react";
import toast from "react-hot-toast";
import { CARTOES } from "@/constants/cartoes";
import { getCategoriaDespesaLabel } from "@/constants/categorias-despesas";
import { obterCompetenciaFatura } from "@/utils/faturas-cartao";

const hoje = new Date();

const mesAtual = `${String(hoje.getUTCMonth() + 1).padStart(
    2,
    "0"
)}-${hoje.getUTCFullYear()}`;

export default function DespesasPage() {
    const [despesas, setDespesas] = useState<any[]>([]);
    const [pagamentosAntecipados, setPagamentosAntecipados] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [antecipacaoSelecionada, setAntecipacaoSelecionada] = useState<{
        cartaoId: string;
        mesAno: string;
        nomeCartao: string;
    } | null>(null);
    const [valorAntecipacao, setValorAntecipacao] = useState("");
    const [salvandoAntecipacao, setSalvandoAntecipacao] = useState(false);

    const [filterType, setFilterType] = useState<
        "month" | "year" | "day"
    >("month");

    const [selectedMonth, setSelectedMonth] = useState("");
    const [selectedYear, setSelectedYear] = useState("");

    const [startMonth, setStartMonth] = useState("");
    const [endMonth, setEndMonth] = useState("");

    const [isInitialized, setIsInitialized] = useState(false);
    const [expandedCartoes, setExpandedCartoes] = useState<Record<string, boolean>>({});

    function toUTCDate(dateValue: string | Date) {
        const d = new Date(dateValue);

        return {
            mes: d.getUTCMonth() + 1,
            ano: d.getUTCFullYear(),
            data: new Date(d.getUTCFullYear(), d.getUTCMonth(), 1),
        };
    }

    useEffect(() => {
        carregarDespesas();
    }, []);

    async function carregarDespesas() {
        try {
            const [response, responseAntecipacoes] = await Promise.all([
                fetch("/api/financeiro/despesas-previstas", { cache: "no-store" }),
                fetch("/api/financeiro/cartoes/pagamentos-antecipados", { cache: "no-store" }),
            ]);

            if (!response.ok) {
                const text = await response.text();
                throw new Error(text || "Erro ao buscar despesas");
            }

            if (!responseAntecipacoes.ok) {
                const text = await responseAntecipacoes.text();
                throw new Error(text || "Erro ao buscar pagamentos antecipados");
            }

            const [data, dataAntecipacoes] = await Promise.all([
                response.json(),
                responseAntecipacoes.json(),
            ]);
            setDespesas(data.despesas_previstas || []);
            setPagamentosAntecipados(dataAntecipacoes.pagamentosAntecipados || []);
        } catch (error) {
            console.error(error);
            toast.error(error instanceof Error ? error.message : "Erro ao carregar despesas.");
        } finally {
            setLoading(false);
        }
    }

    function excluirDespesa(id: string) {
        toast((t) => (
            <div className="flex min-w-[280px] flex-col gap-3">
                <p className="font-medium text-slate-900">
                    Excluir despesa provisionada?
                </p>

                <p className="text-sm text-slate-500">
                    Todas as projeções futuras vinculadas a esta despesa também serão removidas.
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
                            await excluirDespesaConfirmado(id);
                        }}
                        className="rounded-lg bg-red-600 px-3 py-1.5 text-sm text-white hover:bg-red-700"
                    >
                        Excluir
                    </button>
                </div>
            </div>
        ));
    }

    async function excluirDespesaConfirmado(id: string) {
        try {
            const response = await fetch(
                `/api/financeiro/despesas-previstas/${id}`,
                { method: "DELETE" }
            );

            const data = await response.json();

            if (!response.ok) throw new Error(data.message);

            toast.success("Despesa excluída com sucesso!");
            carregarDespesas();
        } catch (error) {
            console.error(error);
            toast.error("Erro ao excluir despesa.");
        }
    }

    const despesasExpandidas = useMemo(() => {
        return despesas.map((d: any) => ({
            ...d,
            dataProjecao: d.mesAno,
            origemId: d._id,
        }));
    }, [despesas]);

    const mesesDisponiveis = useMemo(() => {
        const meses = despesasExpandidas.map((d) => {
            const data = new Date(d.dataProjecao || d.mesAno);

            return `${String(data.getUTCMonth() + 1).padStart(
                2,
                "0"
            )}-${data.getUTCFullYear()}`;
        });

        return [...new Set(meses)].sort((a, b) => {
            const [mesA, anoA] = a.split("-");
            const [mesB, anoB] = b.split("-");

            return (
                new Date(Number(anoA), Number(mesA) - 1).getTime() -
                new Date(Number(anoB), Number(mesB) - 1).getTime()
            );
        });
    }, [despesasExpandidas]);

    const anosDisponiveis = useMemo(() => {
        const anos = despesasExpandidas.map((d) => {
            const info = toUTCDate(d.dataProjecao || d.mesAno);
            return info.ano.toString();
        });

        return [...new Set(anos)].sort(
            (a, b) => Number(a) - Number(b)
        );
    }, [despesasExpandidas]);

    // 🔥 INICIALIZAÇÃO CORRETA (NÃO SOBRESCREVE USUÁRIO)
    useEffect(() => {
        if (!mesesDisponiveis.length) return;

        const hoje = new Date();
        const mesAtualStr = `${String(hoje.getMonth() + 1).padStart(2, "0")}-${hoje.getFullYear()}`;

        // 1) se existe mês atual nos dados
        if (mesesDisponiveis.includes(mesAtualStr)) {
            setSelectedMonth(mesAtualStr);
            return;
        }

        // 2) senão, pega o mês mais próximo do atual (não o mais recente)
        const ordenadoPorProximidade = [...mesesDisponiveis].sort((a, b) => {
            const [ma, ya] = a.split("-");
            const [mb, yb] = b.split("-");

            const da = new Date(Number(ya), Number(ma) - 1).getTime();
            const db = new Date(Number(yb), Number(mb) - 1).getTime();

            const diffA = Math.abs(da - hoje.getTime());
            const diffB = Math.abs(db - hoje.getTime());

            return diffA - diffB;
        });

        setSelectedMonth(ordenadoPorProximidade[0]);
    }, [mesesDisponiveis]);

    useEffect(() => {
        if (!anosDisponiveis.length) return;

        const anoAtual = new Date().getFullYear().toString();

        // 1) se existe ano atual nos dados
        if (anosDisponiveis.includes(anoAtual)) {
            setSelectedYear(anoAtual);
            return;
        }

        // 2) senão pega o ano mais próximo do atual
        const ordenadoPorProximidade = [...anosDisponiveis].sort((a, b) => {
            const diffA = Math.abs(Number(a) - Number(anoAtual));
            const diffB = Math.abs(Number(b) - Number(anoAtual));
            return diffA - diffB;
        });

        setSelectedYear(ordenadoPorProximidade[0]);
    }, [anosDisponiveis]);

    const despesasFiltradas = useMemo(() => {
        return despesasExpandidas.filter((despesa) => {
            const d = new Date(despesa.dataProjecao || despesa.mesAno);

            const mes = String(d.getUTCMonth() + 1).padStart(2, "0");
            const ano = d.getUTCFullYear();
            const chaveMes = `${mes}-${ano}`;

            if (filterType === "month") {
                return chaveMes === selectedMonth;
            }

            if (filterType === "year") {
                return selectedYear
                    ? ano.toString() === selectedYear
                    : true;
            }

            if (filterType === "day") {
                if (!startMonth || !endMonth) return true;

                const competencia = `${ano}-${mes}`;
                return competencia >= startMonth && competencia <= endMonth;
            }

            return true;
        });
    }, [
        despesasExpandidas,
        filterType,
        selectedMonth,
        selectedYear,
        startMonth,
        endMonth,
    ]);

    const totalDespesas = useMemo(() => {
        return despesasFiltradas.reduce((acc, item) => {
            const valor =
                Number(item.valorPago) > 0
                    ? Number(item.valorPago)
                    : Number(item.valor);

            return acc + valor;
        }, 0);
    }, [despesasFiltradas]);

    const totalPago = useMemo(() => {
        return despesasFiltradas.reduce(
            (acc, item) =>
                acc + Number(item.valorPago || 0),
            0
        );
    }, [despesasFiltradas]);

    const despesasAgrupadas = useMemo(() => {
        let lista = [...despesasFiltradas];

        // ✅ ORDENAÇÃO GLOBAL (FUNCIONA PARA MONTH / YEAR / DAY)
        lista.sort((a, b) => {
            const da = a.dataVencimento
                ? new Date(a.dataVencimento).getTime()
                : 0;

            const db = b.dataVencimento
                ? new Date(b.dataVencimento).getTime()
                : 0;

            return da - db;
        });


        const grupos: Record<string, any[]> = {};

        lista.forEach((despesa) => {
            const data = new Date(despesa.dataProjecao || despesa.mesAno);

            const chave = `${data.getUTCFullYear()}-${String(
                data.getUTCMonth() + 1
            ).padStart(2, "0")}`;

            if (!grupos[chave]) grupos[chave] = [];
            grupos[chave].push(despesa);
        });

        return Object.entries(grupos).sort(([a], [b]) =>
            a.localeCompare(b)
        );
    }, [despesasFiltradas, filterType]);

    const getCartaoDisplayName = (despesa: any) => {
        if (despesa?.cartaoId && typeof despesa.cartaoId === "object") {
            return despesa.cartaoId.nome || "Cartão";
        }

        if (despesa?.cartaoId) {
            return "Cartão cadastrado";
        }

        return "Cartão";
    };

    const getCartaoKey = (despesa: any) => {
        if (despesa?.cartaoId && typeof despesa.cartaoId === "object") {
            return String(despesa.cartaoId._id || despesa.cartaoId.nome || "cartao");
        }

        return String(despesa?.cartaoId || "cartao-sem-id");
    };

    const abrirPagamentoAntecipado = (itens: any[], mesAno: string, nomeCartao: string) => {
        const cartao = itens[0]?.cartaoId;
        const cartaoId = String(
            cartao && typeof cartao === "object" ? cartao._id || "" : cartao || ""
        );

        if (!cartaoId) {
            toast.error("Não foi possível identificar o cartão desta fatura.");
            return;
        }

        setValorAntecipacao("");
        setAntecipacaoSelecionada({ cartaoId, mesAno, nomeCartao });
    };

    const registrarPagamentoAntecipado = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const valor = Number(valorAntecipacao);
        if (!Number.isFinite(valor) || valor <= 0) {
            toast.error("Informe um valor maior que zero.");
            return;
        }

        if (!antecipacaoSelecionada) return;

        setSalvandoAntecipacao(true);

        try {
            const response = await fetch("/api/financeiro/cartoes/pagamentos-antecipados", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    cartaoId: antecipacaoSelecionada.cartaoId,
                    mesAno: antecipacaoSelecionada.mesAno,
                    valor,
                }),
            });
            const payload = await response.json();

            if (!response.ok) {
                throw new Error(payload.message || "Erro ao registrar pagamento antecipado.");
            }

            setPagamentosAntecipados((prev) => [
                ...prev,
                payload.pagamentoAntecipado,
            ]);
            setAntecipacaoSelecionada(null);
            toast.success("Pagamento antecipado registrado. Os lançamentos da fatura foram mantidos.");
        } catch (error) {
            console.error(error);
            toast.error(error instanceof Error ? error.message : "Erro ao registrar pagamento antecipado.");
        } finally {
            setSalvandoAntecipacao(false);
        }
    };

    const toggleCartao = (key: string) => {
        setExpandedCartoes((prev) => ({
            ...prev,
            [key]: !prev[key],
        }));
    };

    const formatDateInput = (value: string | Date | null | undefined) => {
        if (!value) return "";

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) return "";

        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    };

    const formatMesAno = (value: string | Date | null | undefined) => {
        if (!value) return "";

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) return "";

        return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
    };

    const confirmarPagamentoFatura = (
        itens: any[],
        nomeCartao: string,
        totalPendente: number
    ) => {
        const total = totalPendente;

        toast((t) => (
            <div className="flex min-w-[280px] flex-col gap-3">
                <p className="font-medium text-slate-900">
                    Registrar pagamento da fatura?
                </p>

                <p className="text-sm text-slate-500">
                    Cartão: <span className="font-semibold text-slate-700">{nomeCartao}</span>
                </p>

                <p className="text-sm text-slate-500">
                    Valor: <span className="font-semibold text-slate-700">{total.toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                    })}</span>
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
                            await pagarFaturaCartao(itens, nomeCartao);
                        }}
                        className="rounded-lg bg-green-600 px-3 py-1.5 text-sm text-white hover:bg-green-700"
                    >
                        Registrar
                    </button>
                </div>
            </div>
        ), {
            duration: 8000,
        });
    };

    const pagarFaturaCartao = async (itens: any[], nomeCartao: string) => {
        const total = itens.reduce((acc, item) => acc + Number(item.valor || 0), 0);

        try {
            const hoje = new Date();
            const dataPagamento = formatDateInput(hoje);

            const despesasAtualizadas = await Promise.all(
                itens.map(async (item) => {
                    const cartaoId =
                        item.cartaoId && typeof item.cartaoId === "object"
                            ? item.cartaoId._id
                            : item.cartaoId || null;

                    const response = await fetch(`/api/financeiro/despesas-previstas/${item.origemId}`, {
                        method: "PUT",
                        headers: {
                            "Content-Type": "application/json",
                        },
                        body: JSON.stringify({
                            mesAno: formatMesAno(item.mesAno || item.dataProjecao),
                            categoria: item.categoria,
                            subcategoria: item.subcategoria || "",
                            valor: Number(item.valor || 0),
                            dataVencimento: formatDateInput(item.dataVencimento),
                            formaPagamento: item.formaPagamento,
                            cartaoId,
                            observacao: item.observacao || "",
                            recorrente: !!item.recorrente,
                            mesAnoFim: item.mesAnoFim ? formatMesAno(item.mesAnoFim) : null,
                            valorPago: Number(item.valor || 0),
                            dataPagamento,
                        }),
                    });

                    const payload = await response.json();

                    if (!response.ok) {
                        throw new Error(payload.message || "Erro ao registrar pagamento da fatura.");
                    }

                    return payload.despesa;
                })
            );

            setDespesas((prev) =>
                prev.map((despesa) => {
                    const atualizada = despesasAtualizadas.find(
                        (item) => String(item?._id) === String(despesa._id)
                    );

                    if (!atualizada) return despesa;

                    const cartaoId =
                        typeof atualizada.cartaoId === "string" &&
                            despesa.cartaoId &&
                            typeof despesa.cartaoId === "object"
                            ? despesa.cartaoId
                            : atualizada.cartaoId;

                    return { ...despesa, ...atualizada, cartaoId };
                })
            );

            setExpandedCartoes((prev) => ({
                ...prev,
                [`${formatMesAno(itens[0]?.mesAno || itens[0]?.dataProjecao)}-${getCartaoKey(itens[0])}`]: true,
            }));

            toast.success(`Pagamento da fatura de ${nomeCartao} registrado com sucesso!`);
        } catch (error: any) {
            console.error(error);
            toast.error(error.message || "Erro ao registrar pagamento da fatura.");
        }
    };

    const reverterPagamentoDespesa = async (item: any) => {
        const confirmado = window.confirm(
            `Deseja reverter o pagamento da despesa ${getCategoriaDespesaLabel(item.categoria, item.subcategoria || "")}?`
        );

        if (!confirmado) return;

        try {
            const cartaoId =
                item.cartaoId && typeof item.cartaoId === "object"
                    ? item.cartaoId._id
                    : item.cartaoId || null;

            const response = await fetch(`/api/financeiro/despesas-previstas/${item.origemId}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    mesAno: formatMesAno(item.mesAno || item.dataProjecao),
                    categoria: item.categoria,
                    subcategoria: item.subcategoria || "",
                    valor: Number(item.valor || 0),
                    dataVencimento: formatDateInput(item.dataVencimento),
                    formaPagamento: item.formaPagamento,
                    cartaoId,
                    observacao: item.observacao || "",
                    recorrente: !!item.recorrente,
                    mesAnoFim: item.mesAnoFim ? formatMesAno(item.mesAnoFim) : null,
                    valorPago: 0,
                    dataPagamento: null,
                }),
            });

            const payload = await response.json();

            if (!response.ok) {
                throw new Error(payload.message || "Erro ao reverter pagamento do lançamento.");
            }

            setDespesas((prev) =>
                prev.map((despesa) => {
                    if ((despesa._id || despesa.origemId) !== item.origemId) return despesa;

                    return {
                        ...despesa,
                        valorPago: 0,
                        dataPagamento: null,
                        valor: Number(despesa.valor || 0),
                    };
                })
            );

            toast.success("Pagamento revertido com sucesso!");
            carregarDespesas();
        } catch (error: any) {
            console.error(error);
            toast.error(error.message || "Erro ao reverter pagamento do lançamento.");
        }
    };

    const reverterPagamentoFaturaCartao = async (itens: any[], nomeCartao: string) => {
        const total = itens.reduce((acc, item) => acc + Number(item.valorPago || 0), 0);

        const confirmado = window.confirm(
            `Reverter o pagamento da fatura do cartão ${nomeCartao} no valor de ${total.toLocaleString("pt-BR", {
                style: "currency",
                currency: "BRL",
            })}?`
        );

        if (!confirmado) return;

        try {
            await Promise.all(
                itens.map(async (item) => {
                    const cartaoId =
                        item.cartaoId && typeof item.cartaoId === "object"
                            ? item.cartaoId._id
                            : item.cartaoId || null;

                    const response = await fetch(`/api/financeiro/despesas-previstas/${item.origemId}`, {
                        method: "PUT",
                        headers: {
                            "Content-Type": "application/json",
                        },
                        body: JSON.stringify({
                            mesAno: formatMesAno(item.mesAno || item.dataProjecao),
                            categoria: item.categoria,
                            subcategoria: item.subcategoria || "",
                            valor: Number(item.valor || 0),
                            dataVencimento: formatDateInput(item.dataVencimento),
                            formaPagamento: item.formaPagamento,
                            cartaoId,
                            observacao: item.observacao || "",
                            recorrente: !!item.recorrente,
                            mesAnoFim: item.mesAnoFim ? formatMesAno(item.mesAnoFim) : null,
                            valorPago: 0,
                            dataPagamento: null,
                        }),
                    });

                    const payload = await response.json();

                    if (!response.ok) {
                        throw new Error(payload.message || "Erro ao reverter pagamento da fatura.");
                    }
                })
            );

            setDespesas((prev) =>
                prev.map((despesa) => {
                    const itemId = despesa._id || despesa.origemId;

                    if (!itens.some((item) => (item.origemId || item._id) === itemId)) {
                        return despesa;
                    }

                    return {
                        ...despesa,
                        valorPago: 0,
                        dataPagamento: null,
                        valor: Number(despesa.valor || 0),
                    };
                })
            );

            toast.success(`Pagamento da fatura de ${nomeCartao} revertido com sucesso!`);
            carregarDespesas();
        } catch (error: any) {
            console.error(error);
            toast.error(error.message || "Erro ao reverter pagamento da fatura.");
        }
    };

    if (loading) return <div className="p-6">Carregando...</div>;
    return (
        <div className="space-y-6">

            {/* HEADER */}
            <div className="flex items-start justify-between">
                <PageHeader
                    title="Gestão de Despesas"
                    description="Gerencie suas despesas e saídas financeiras"
                />

                <Link
                    href="/financeiro/despesas-previstas/novo"
                    className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
                >
                    <Plus className="h-4 w-4" />
                    Nova Despesa
                </Link>
            </div>

            {/* FILTROS */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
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
                            onChange={(e) =>
                                setSelectedMonth(e.target.value)
                            }
                            className="rounded-xl border border-slate-300 px-4 py-2 text-sm text-slate-900 focus:border-green-500 focus:outline-none"
                        >
                            {mesesDisponiveis.map((mes) => {

                                const [numeroMes, ano] = mes.split("-");

                                const nomeMes = new Date(
                                    Number(ano),
                                    Number(numeroMes) - 1
                                ).toLocaleDateString("pt-BR", {
                                    month: "long",
                                });

                                return (
                                    <option
                                        key={mes}
                                        value={mes}
                                    >
                                        {nomeMes.charAt(0).toUpperCase() +
                                            nomeMes.slice(1)}{" "}
                                        {ano}
                                    </option>
                                );
                            })}
                        </select>

                    ) : filterType === "year" ? (

                        <select
                            value={selectedYear}
                            onChange={(e) =>
                                setSelectedYear(e.target.value)
                            }
                            className="rounded-xl border border-slate-300 px-4 py-2 text-sm text-slate-900 focus:border-green-500 focus:outline-none"
                        >
                            {anosDisponiveis.map((ano) => (
                                <option
                                    key={ano}
                                    value={ano}
                                >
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

            {/* RESUMO */}
            <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl border border-red-100 bg-white p-5 shadow-sm">
                    <div className="flex items-center gap-3">
                        <div className="rounded-xl bg-red-100 p-3">
                            <TrendingDown className="h-5 w-5 text-red-600" />
                        </div>

                        <div>
                            <p className="text-sm text-slate-500">
                                Total Despesa
                            </p>

                            <p className="text-2xl font-bold text-red-600">
                                {totalDespesas.toLocaleString(
                                    "pt-BR",
                                    {
                                        style: "currency",
                                        currency: "BRL",
                                    }
                                )}
                            </p>
                        </div>
                    </div>
                </div>
                <div className="rounded-2xl border border-green-100 bg-white p-5 shadow-sm">
                    <div className="flex items-center gap-3">

                        <div className="rounded-xl bg-green-100 p-3">
                            <TrendingUp className="h-5 w-5 text-green-600" />
                        </div>

                        <div>
                            <p className="text-sm text-slate-500">
                                Despesas Pagas
                            </p>

                            <p className="text-2xl font-bold text-green-600">
                                {totalPago.toLocaleString(
                                    "pt-BR",
                                    {
                                        style: "currency",
                                        currency: "BRL",
                                    }
                                )}
                            </p>
                        </div>

                    </div>
                </div>
            </div>


            {/* TABELA */}
            <div className="overflow-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
                <table className="w-full">
                    <thead className="bg-slate-50">
                        <tr>
                            <th className="px-4 py-3 text-left text-sm">
                                Mês/Ano
                            </th>

                            <th className="px-4 py-3 text-left text-sm">
                                Categoria
                            </th>

                            <th className="px-4 py-3 text-left text-sm">
                                Valor Provisionado
                            </th>

                            <th className="px-4 py-3 text-left text-sm">
                                Valor Pago
                            </th>

                            <th className="px-4 py-3 text-left text-sm">
                                Vencimento
                            </th>

                            <th className="px-4 py-3 text-center text-sm">
                                Ações
                            </th>
                        </tr>
                    </thead>

                    <tbody>
                        {despesasAgrupadas.map(
                            ([mesAno, despesasMes]) => {
                                const [ano, mes] =
                                    mesAno.split("-");

                                const nomeMes = new Date(
                                    Number(ano),
                                    Number(mes) - 1
                                ).toLocaleDateString("pt-BR", {
                                    month: "long",
                                });

                                const totalMes =
                                    despesasMes.reduce(
                                        (acc, item) =>
                                            acc + Number(item.valor),
                                        0
                                    );

                                return (
                                    <Fragment key={mesAno}>
                                        <tr
                                            key={`grupo-${mesAno}`}
                                            className="bg-slate-100"
                                        >
                                            <td
                                                colSpan={6}
                                                className="px-4 py-3 font-bold text-slate-800"
                                            >
                                                {nomeMes.toUpperCase()} {ano}

                                                {filterType !== "month" && (
                                                    <span className="ml-4 text-red-600">
                                                        (
                                                        {totalMes.toLocaleString("pt-BR", {
                                                            style: "currency",
                                                            currency: "BRL",
                                                        })}
                                                        )
                                                    </span>
                                                )}
                                            </td>
                                        </tr>

                                        {despesasMes.reduce((linhas: any[], despesa) => {
                                            if (despesa.formaPagamento === "CREDITO" && despesa.cartaoId) {
                                                const cartaoKey = getCartaoKey(despesa);
                                                let grupo = linhas.find(
                                                    (linha) => linha.type === "cartao" && linha.key === cartaoKey
                                                );

                                                if (!grupo) {
                                                    grupo = {
                                                        type: "cartao",
                                                        key: cartaoKey,
                                                        nome: getCartaoDisplayName(despesa),
                                                        itens: [],
                                                    };
                                                    linhas.push(grupo);
                                                }

                                                grupo.itens.push(despesa);
                                                return linhas;
                                            }

                                            linhas.push({
                                                type: "despesa",
                                                despesa,
                                            });

                                            return linhas;
                                        }, []).map((linha) => {
                                            if (linha.type === "cartao") {
                                                const grupo = linha;
                                                const isExpanded = !!expandedCartoes[`${mesAno}-${grupo.key}`];
                                                const totalGrupo = grupo.itens.reduce(
                                                    (acc: number, item: any) => acc + Number(item.valor || 0),
                                                    0
                                                );
                                                const totalPagoGrupo = grupo.itens.reduce(
                                                    (acc: number, item: any) => acc + Number(item.valorPago || 0),
                                                    0
                                                );
                                                const totalAntecipadoGrupo = pagamentosAntecipados
                                                    .filter((pagamento) =>
                                                        String(pagamento.cartaoId?._id || pagamento.cartaoId) === grupo.key &&
                                                        obterCompetenciaFatura(pagamento.mesAno) === mesAno
                                                    )
                                                    .reduce((acc, pagamento) => acc + Number(pagamento.valor || 0), 0);
                                                const totalFatura = Math.max(totalGrupo - totalAntecipadoGrupo, 0);
                                                const totalPendenteGrupo = Math.max(
                                                    totalFatura - totalPagoGrupo,
                                                    0
                                                );
                                                const todosPagos = totalPendenteGrupo === 0;
                                                const ultimaDataVencimento = grupo.itens
                                                    .map((item: any) => item.dataVencimento ? new Date(item.dataVencimento).getTime() : null)
                                                    .filter((valor: number | null) => valor !== null)
                                                    .sort((a: number, b: number) => a - b)
                                                    .at(-1);

                                                return (
                                                    <Fragment key={`${mesAno}-${grupo.key}`}>
                                                        <tr className={`credit-card-row border-t ${todosPagos ? "bg-green-50/80" : "bg-amber-50/70"}`}>
                                                            <td className="px-4 py-3 text-slate-700">
                                                                {(() => {
                                                                    const d = new Date(mesAno.split("-")[0] + "-" + mesAno.split("-")[1] + "-01");
                                                                    return `${String(d.getUTCMonth() + 1).padStart(2, "0")}/${d.getUTCFullYear()}`;
                                                                })()}
                                                            </td>

                                                            <td className="px-4 py-3 text-left">
                                                                <div className="flex items-center gap-2">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => toggleCartao(`${mesAno}-${grupo.key}`)}
                                                                        className={`font-medium underline decoration-dotted underline-offset-2 ${todosPagos ? "text-green-700 hover:text-green-800" : "text-amber-700 hover:text-amber-800"}`}
                                                                    >
                                                                        {grupo.nome}
                                                                    </button>

                                                                    {todosPagos && (
                                                                        <span className="inline-flex items-center rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-green-700">
                                                                            Pago
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            </td>

                                                            <td className="px-4 py-3 font-semibold text-slate-800">
                                                                <div>
                                                                    {totalFatura.toLocaleString("pt-BR", {
                                                                        style: "currency",
                                                                        currency: "BRL",
                                                                    })}
                                                                    {totalAntecipadoGrupo > 0 && (
                                                                        <p className="mt-1 text-xs font-normal text-slate-500">
                                                                            Antecipado: {totalAntecipadoGrupo.toLocaleString("pt-BR", {
                                                                                style: "currency",
                                                                                currency: "BRL",
                                                                            })}
                                                                        </p>
                                                                    )}
                                                                </div>
                                                            </td>

                                                            <td className="px-4 py-3">
                                                                {totalPagoGrupo > 0 ? (
                                                                    <div className="flex items-center gap-2 text-green-600 font-semibold">
                                                                        <CheckCircle className="h-4 w-4" />
                                                                        {totalPagoGrupo.toLocaleString("pt-BR", {
                                                                            style: "currency",
                                                                            currency: "BRL",
                                                                        })}
                                                                    </div>
                                                                ) : (
                                                                    <div className="flex items-center gap-2 text-yellow-600 font-semibold">
                                                                        <Clock3 className="h-4 w-4" />
                                                                        Pendente
                                                                    </div>
                                                                )}
                                                                {totalAntecipadoGrupo > 0 && (
                                                                    <p className="mt-1 text-xs text-blue-700">
                                                                        Crédito antecipado: {totalAntecipadoGrupo.toLocaleString("pt-BR", {
                                                                            style: "currency",
                                                                            currency: "BRL",
                                                                        })}
                                                                    </p>
                                                                )}
                                                            </td>

                                                            <td
                                                                className={`px-4 py-3 font-medium ${ultimaDataVencimento &&
                                                                    new Date(ultimaDataVencimento) < new Date() &&
                                                                    totalPagoGrupo <= 0
                                                                    ? "text-red-600"
                                                                    : "text-slate-700"
                                                                    }`}
                                                            >
                                                                {ultimaDataVencimento
                                                                    ? new Date(ultimaDataVencimento).toLocaleDateString("pt-BR")
                                                                    : "-"}
                                                            </td>

                                                            <td className="px-4 py-3 text-center">
                                                                <div className="flex items-center justify-center gap-2">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => abrirPagamentoAntecipado(grupo.itens, mesAno, grupo.nome)}
                                                                        className="rounded-lg border border-blue-200 bg-white px-2 py-1 text-xs font-medium text-blue-700 hover:bg-blue-50"
                                                                    >
                                                                        Antecipar Pagamento 
                                                                    </button>
                                                                    {!todosPagos && (
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => confirmarPagamentoFatura(
                                                                                grupo.itens,
                                                                                grupo.nome,
                                                                                totalPendenteGrupo
                                                                            )}
                                                                            className="rounded-lg bg-green-600 px-2 py-1 text-xs font-medium text-white hover:bg-green-700"
                                                                        >
                                                                            Registrar Pagamento
                                                                        </button>
                                                                    )}

                                                                    <button
                                                                        type="button"
                                                                        onClick={() => toggleCartao(`${mesAno}-${grupo.key}`)}
                                                                        className={`rounded-lg border px-2 py-1 text-xs font-medium ${todosPagos
                                                                            ? "border-green-200 bg-white text-green-700 hover:bg-green-50"
                                                                            : "border-amber-200 bg-white text-amber-700 hover:bg-amber-50"}`}
                                                                    >
                                                                        {isExpanded ? "Ocultar" : `Ver ${grupo.itens.length}`}
                                                                    </button>
                                                                </div>
                                                            </td>
                                                        </tr>

                                                        {isExpanded && (
                                                            <tr>
                                                                <td colSpan={6} className="bg-slate-50 px-4 py-3">
                                                                    <div className="rounded-xl border border-slate-200 bg-white p-3">
                                                                        <div className="mb-3 flex items-center justify-between">
                                                                            <div className="flex items-center gap-2">
                                                                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                                                                    Lançamentos de {grupo.nome}
                                                                                </p>
                                                                                {!todosPagos && (
                                                                                    <span className="inline-flex items-center gap-1 rounded-full bg-yellow-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-yellow-700">
                                                                                        <Clock3 className="h-3 w-3" />
                                                                                        Pendente
                                                                                    </span>
                                                                                )}
                                                                            </div>
                                                                            <span className="text-sm font-medium text-slate-700">
                                                                                {grupo.itens.length} itens
                                                                            </span>
                                                                        </div>

                                                                        <div className="space-y-2">
                                                                            {grupo.itens.map((item: any) => (
                                                                                <div
                                                                                    key={`${item.origemId}-${item.dataProjecao}`}
                                                                                    className="flex flex-col gap-2 rounded-lg border border-slate-200 px-3 py-2 sm:flex-row sm:items-center sm:justify-between"
                                                                                >
                                                                                    <div>
                                                                                        <p className="font-medium text-slate-800">
                                                                                            {getCategoriaDespesaLabel(item.categoria, item.subcategoria || "")}
                                                                                        </p>
                                                                                        <div className="flex items-center gap-2">
                                                                                            <p className="text-xs text-slate-500">
                                                                                                {item.dataVencimento
                                                                                                    ? new Date(item.dataVencimento).toLocaleDateString("pt-BR")
                                                                                                    : "Sem vencimento"}
                                                                                            </p>
                                                                                            {Number(item.valorPago || 0) > 0 ? (
                                                                                                <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-green-700">
                                                                                                    <CheckCircle className="h-3 w-3" />
                                                                                                    {item.dataPagamento
                                                                                                        ? new Date(item.dataPagamento).toLocaleDateString("pt-BR")
                                                                                                        : "Pago"}
                                                                                                </span>
                                                                                            ) : (
                                                                                                <span className="inline-flex items-center gap-1 rounded-full bg-yellow-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-yellow-700">
                                                                                                    <Clock3 className="h-3 w-3" />
                                                                                                    Pendente
                                                                                                </span>
                                                                                            )}
                                                                                        </div>
                                                                                    </div>

                                                                                    <div className="flex items-center gap-3">
                                                                                        <span className="font-semibold text-slate-800">
                                                                                            {Number(item.valor).toLocaleString("pt-BR", {
                                                                                                style: "currency",
                                                                                                currency: "BRL",
                                                                                            })}
                                                                                        </span>

                                                                                        <Link
                                                                                            href={`/financeiro/despesas-previstas/${item.origemId}`}
                                                                                            className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
                                                                                        >
                                                                                            <Edit className="h-3.5 w-3.5" />
                                                                                            Editar
                                                                                        </Link>

                                                                                        <button
                                                                                            type="button"
                                                                                            onClick={() => excluirDespesa(item.origemId)}
                                                                                            className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700"
                                                                                        >
                                                                                            <Trash2 className="h-3.5 w-3.5" />
                                                                                            Excluir
                                                                                        </button>
                                                                                    </div>
                                                                                </div>
                                                                            ))}
                                                                        </div>
                                                                    </div>
                                                                </td>
                                                            </tr>
                                                        )}
                                                    </Fragment>
                                                );
                                            }

                                            const despesa = linha.despesa;

                                            return (
                                                <tr
                                                    key={`${despesa.origemId}-${despesa.dataProjecao}`}
                                                    className="border-t"
                                                >
                                                    <td className="px-4 py-3">
                                                        {(() => {
                                                            const d = new Date(
                                                                despesa.dataProjecao ||
                                                                despesa.mesAno
                                                            );

                                                            return `${String(
                                                                d.getUTCMonth() + 1
                                                            ).padStart(2, "0")}/${d.getUTCFullYear()}`;
                                                        })()}
                                                    </td>

                                                    <td className="px-4 py-3">

                                                        {getCategoriaDespesaLabel(despesa.categoria, despesa.subcategoria || "")}

                                                    </td>

                                                    {/* VALOR PROVISIONADO */}
                                                    <td className="px-4 py-3 600">
                                                        {Number(
                                                            despesa.valor
                                                        ).toLocaleString(
                                                            "pt-BR",
                                                            {
                                                                style: "currency",
                                                                currency: "BRL",
                                                            }
                                                        )}
                                                    </td>

                                                    {/* VALOR PAGO */}
                                                    <td className="px-4 py-3">
                                                        {(() => {
                                                            const valorPago = Number(despesa.valorPago || 0);

                                                            if (valorPago > 0) {
                                                                return (
                                                                    <div className="flex items-center gap-2 text-green-600 font-semibold">
                                                                        <CheckCircle className="h-4 w-4" />

                                                                        {valorPago.toLocaleString(
                                                                            "pt-BR",
                                                                            {
                                                                                style: "currency",
                                                                                currency: "BRL",
                                                                            }
                                                                        )}
                                                                    </div>
                                                                );
                                                            }

                                                            const hoje = new Date();

                                                            const vencimento = despesa.dataVencimento
                                                                ? new Date(despesa.dataVencimento)
                                                                : null;

                                                            const atrasada =
                                                                vencimento &&
                                                                vencimento < hoje;

                                                            return atrasada ? (
                                                                <div className="flex items-center gap-2 text-red-600 font-semibold">
                                                                    <AlertTriangle className="h-4 w-4" />
                                                                    Atrasada
                                                                </div>
                                                            ) : (
                                                                <div className="flex items-center gap-2 text-yellow-600 font-semibold">
                                                                    <Clock3 className="h-4 w-4" />
                                                                    Pendente
                                                                </div>
                                                            );
                                                        })()}
                                                    </td>

                                                    {/* VENCIMENTO */}
                                                    <td
                                                        className={`px-4 py-3 font-medium ${despesa.dataVencimento &&
                                                            new Date(despesa.dataVencimento) < new Date() &&
                                                            (!despesa.valorPago || despesa.valorPago <= 0)
                                                            ? "text-red-600"
                                                            : "text-slate-700"
                                                            }`}
                                                    >
                                                        {despesa.dataVencimento
                                                            ? new Date(
                                                                despesa.dataVencimento
                                                            ).toLocaleDateString("pt-BR")
                                                            : "-"}
                                                    </td>

                                                    <td className="px-4 py-3 text-center">
                                                        <div className="flex items-center justify-center gap-3">
                                                            <Link
                                                                href={`/financeiro/despesas-previstas/${despesa.origemId}`}
                                                                className="cursor-pointer"
                                                            >
                                                                <Edit className="h-4 w-4 text-slate-600 transition hover:scale-110 hover:text-blue-600" />
                                                            </Link>

                                                            <button
                                                                onClick={() => excluirDespesa(despesa.origemId)}
                                                                className="cursor-pointer"
                                                            >
                                                                <Trash2 className="h-4 w-4 text-red-600 transition hover:scale-110 hover:text-red-700" />
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </Fragment>
                                );
                            }
                        )}
                    </tbody>
                </table>
            </div>

            {antecipacaoSelecionada && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
                    <form
                        onSubmit={registrarPagamentoAntecipado}
                        className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-xl"
                    >
                        <div>
                            <h2 className="text-lg font-semibold text-slate-900">
                                Pagamento antecipado
                            </h2>
                            <p className="mt-1 text-sm text-slate-500">
                                {antecipacaoSelecionada.nomeCartao} · {antecipacaoSelecionada.mesAno}
                            </p>
                            <p className="mt-2 text-sm text-slate-600">
                                O valor será descontado do total da fatura, sem alterar os lançamentos.
                            </p>
                        </div>

                        <label className="block text-sm font-medium text-slate-700">
                            Valor do crédito
                            <input
                                autoFocus
                                type="number"
                                min="0.01"
                                step="0.01"
                                required
                                value={valorAntecipacao}
                                onChange={(event) => setValorAntecipacao(event.target.value)}
                                className="mt-1 w-full rounded-xl border border-slate-300 px-4 py-2"
                                placeholder="0,00"
                            />
                        </label>

                        <div className="flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setAntecipacaoSelecionada(null)}
                                disabled={salvandoAntecipacao}
                                className="rounded-xl border border-slate-300 px-4 py-2 text-sm hover:bg-slate-50"
                            >
                                Cancelar
                            </button>
                            <button
                                type="submit"
                                disabled={salvandoAntecipacao}
                                className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                            >
                                {salvandoAntecipacao ? "Registrando..." : "Registrar crédito"}
                            </button>
                        </div>
                    </form>
                </div>
            )}

        </div>
    );
}
