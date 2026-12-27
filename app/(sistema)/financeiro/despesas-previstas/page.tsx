"use client";

import { Fragment, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
    AlertTriangle,
    CalendarClock,
    CalendarDays,
    CheckCircle,
    CircleDollarSign,
    Clock3,
    Edit,
    Eye,
    EyeOff,
    Filter,
    Plus,
    Trash2,
    TrendingDown,
} from "lucide-react";
import toast from "react-hot-toast";
import { getCategoriaDespesaLabel } from "@/constants/categorias-despesas";
import { obterCompetenciaFatura } from "@/utils/faturas-cartao";

const hoje = new Date();
const anoAtual = String(hoje.getFullYear());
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

const mesAtual = `${String(hoje.getMonth() + 1).padStart(
    2,
    "0",
)}-${anoAtual}`;

function formatCurrency(value: number) {
    return value.toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL",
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

    const [selectedMonth, setSelectedMonth] = useState(mesAtual);
    const [selectedYear, setSelectedYear] = useState(anoAtual);
    const [requestedMonth, setRequestedMonth] = useState<string | null>(null);

    const [startMonth, setStartMonth] = useState(`${anoAtual}-${mesAtual.split("-")[0]}`);
    const [endMonth, setEndMonth] = useState(`${anoAtual}-${mesAtual.split("-")[0]}`);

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
        const competence = new URLSearchParams(window.location.search).get("mes");
        const match = competence?.match(/^(\d{4})-(\d{2})$/);
        if (!match) return;

        const monthNumber = Number(match[2]);
        if (monthNumber < 1 || monthNumber > 12) return;

        const monthKey = `${match[2]}-${match[1]}`;
        setRequestedMonth(monthKey);
        setSelectedMonth(monthKey);
        setSelectedYear(match[1]);
        setFilterType("month");
    }, []);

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

        if (requestedMonth) {
            if (mesesDisponiveis.includes(requestedMonth)) {
                setSelectedMonth(requestedMonth);
                setSelectedYear(requestedMonth.split("-")[1]);
                setFilterType("month");
                return;
            }
            setRequestedMonth(null);
        }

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
    }, [mesesDisponiveis, requestedMonth]);

    useEffect(() => {
        if (!anosDisponiveis.length) return;

        if (requestedMonth && mesesDisponiveis.includes(requestedMonth)) {
            setSelectedYear(requestedMonth.split("-")[1]);
            return;
        }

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
    }, [anosDisponiveis, mesesDisponiveis, requestedMonth]);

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
        return despesasFiltradas.reduce(
            (acc, item) => acc + Number(item.valor || 0),
            0
        );
    }, [despesasFiltradas]);

    const totalPago = useMemo(() => {
        return despesasFiltradas.reduce(
            (acc, item) =>
                acc + Number(item.valorPago || 0),
            0
        );
    }, [despesasFiltradas]);

    const despesasAgrupadas = useMemo(() => {
        const grupos: Record<string, any[]> = {};

        despesasFiltradas.forEach((despesa) => {
            const data = new Date(despesa.dataProjecao || despesa.mesAno);

            const chave = `${data.getUTCFullYear()}-${String(
                data.getUTCMonth() + 1
            ).padStart(2, "0")}`;

            if (!grupos[chave]) grupos[chave] = [];
            grupos[chave].push(despesa);
        });

        Object.values(grupos).forEach((despesasMes) => {
            despesasMes.sort((a, b) => {
                const valorPagoDiff = Number(b.valorPago || 0) - Number(a.valorPago || 0);
                if (valorPagoDiff !== 0) return valorPagoDiff;

                const vencimentoA = a.dataVencimento
                    ? new Date(a.dataVencimento).getTime()
                    : Number.POSITIVE_INFINITY;
                const vencimentoB = b.dataVencimento
                    ? new Date(b.dataVencimento).getTime()
                    : Number.POSITIVE_INFINITY;

                return vencimentoA - vencimentoB;
            });
        });

        return Object.entries(grupos).sort(([a], [b]) =>
            a.localeCompare(b)
        );
    }, [despesasFiltradas]);

    function selecionarAno(ano: string) {
        setSelectedYear(ano);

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
            const competencia = `${ano}-${mes}`;
            setStartMonth(competencia);
            setEndMonth(competencia);
        }
    }

    const filtroPeriodoLabel = filterType === "month"
        ? formatMonthFilter(selectedMonth)
        : filterType === "year"
            ? selectedYear
            : `${formatMonthInput(startMonth)} a ${formatMonthInput(endMonth)}`;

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

    if (loading) {
        return (
            <div className="-m-6 min-h-full bg-slate-50 p-5 sm:p-7">
                <div className="mx-auto max-w-[1500px] animate-pulse space-y-6">
                    <div className="h-24 rounded-2xl bg-slate-200" />
                    <div className="h-28 rounded-2xl bg-slate-200" />
                    <div className="grid gap-4 sm:grid-cols-3">
                        {[1, 2, 3].map((item) => (
                            <div key={item} className="h-28 rounded-2xl bg-slate-200" />
                        ))}
                    </div>
                    <div className="h-80 rounded-2xl bg-slate-200" />
                </div>
            </div>
        );
    }

    return (
        <div className="-m-6 flex min-h-full bg-slate-50 text-slate-900">
            <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col overflow-y-auto bg-slate-900 px-4 py-6 text-white lg:flex">
                <Link href="/financeiro/despesas-previstas" className="mb-8 flex items-center gap-3 px-1">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/15 text-red-300">
                        <TrendingDown size={21} />
                    </span>
                    <span className="text-sm font-bold leading-tight">
                        Financeiro
                        <span className="block text-slate-400">Gestão de Despesas</span>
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
                                        ? "bg-red-600 text-white shadow-sm"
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
                                        ? "bg-red-600 font-semibold text-white"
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
                                                ? "bg-red-600 font-semibold text-white"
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
                            <p className="text-xs font-bold uppercase tracking-[0.16em] text-red-700">Financeiro</p>
                            <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                                Gestão de Despesas
                            </h1>
                            <p className="mt-1 text-sm text-slate-500">
                                Despesas previstas e pagas em {filtroPeriodoLabel}.
                            </p>
                        </div>
                        <Link
                            href="/financeiro/despesas-previstas/novo"
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700 hover:shadow-md"
                        >
                            <Plus className="h-4 w-4" />
                            Nova Despesa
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
                        <article className="rounded-2xl border border-red-100 bg-white p-5 shadow-sm transition hover:shadow-md">
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <p className="text-sm font-medium text-slate-500">Total provisionado</p>
                                    <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{formatCurrency(totalDespesas)}</p>
                                    <p className="mt-1 text-xs text-slate-500">Despesas previstas no período</p>
                                </div>
                                <span className="rounded-xl bg-red-50 p-3 text-red-600">
                                    <TrendingDown size={20} />
                                </span>
                            </div>
                        </article>
                        <article className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm transition hover:shadow-md">
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <p className="text-sm font-medium text-slate-500">Total pago</p>
                                    <p className="mt-2 text-2xl font-bold tracking-tight text-emerald-700">{formatCurrency(totalPago)}</p>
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
                                    <p className="text-sm font-medium text-slate-500">A pagar</p>
                                    <p className="mt-2 text-2xl font-bold tracking-tight text-amber-700">{formatCurrency(Math.max(totalDespesas - totalPago, 0))}</p>
                                    <p className="mt-1 text-xs text-slate-500">Diferença entre provisionado e pago</p>
                                </div>
                                <span className="rounded-xl bg-amber-50 p-3 text-amber-600">
                                    <Clock3 size={20} />
                                </span>
                            </div>
                        </article>
                    </section>

                    <section className="space-y-4" aria-label="Lançamentos de despesas">
                        <div className="flex flex-wrap items-end justify-between gap-2">
                            <div>
                                <h2 className="text-lg font-bold text-slate-900">Lançamentos</h2>
                                <p className="mt-0.5 text-sm text-slate-500">
                                    {despesasFiltradas.length} {despesasFiltradas.length === 1 ? "despesa encontrada" : "despesas encontradas"}
                                </p>
                            </div>
                        </div>

            {despesasAgrupadas.length ? (
            <div className="rounded-2xl border border-slate-200 bg-transparent">
                <table className="block w-full">
                    <thead className="hidden">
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

                    <tbody className="block space-y-3 p-3 sm:p-4">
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
                                            className="block rounded-xl border border-slate-300 bg-slate-200"
                                        >
                                            <td
                                                colSpan={6}
                                                className="block px-4 py-3 text-base font-bold capitalize text-slate-900"
                                            >
                                                <div className="flex flex-wrap items-center justify-between gap-3">
                                                    <span>{nomeMes.toUpperCase()} {ano}</span>
                                                    <div className="text-left normal-case sm:text-right">
                                                        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-700">Total</p>
                                                        <p className="expense-month-total font-bold text-red-700">
                                                            {totalMes.toLocaleString("pt-BR", {
                                                                style: "currency",
                                                                currency: "BRL",
                                                            })}
                                                        </p>
                                                    </div>
                                                </div>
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
                                        }, []).sort((a, b) => {
                                            const valorPagoA = a.type === "cartao"
                                                ? a.itens.reduce((total: number, item: any) => total + Number(item.valorPago || 0), 0)
                                                : Number(a.despesa.valorPago || 0);
                                            const valorPagoB = b.type === "cartao"
                                                ? b.itens.reduce((total: number, item: any) => total + Number(item.valorPago || 0), 0)
                                                : Number(b.despesa.valorPago || 0);
                                            const diferencaPago = valorPagoB - valorPagoA;

                                            if (diferencaPago !== 0) return diferencaPago;

                                            const getVencimento = (item: any) => {
                                                const vencimentos = item.type === "cartao"
                                                    ? item.itens.map((despesa: any) => despesa.dataVencimento)
                                                    : [item.despesa.dataVencimento];
                                                const datas = vencimentos
                                                    .filter(Boolean)
                                                    .map((data: string) => new Date(data).getTime());
                                                return datas.length ? Math.max(...datas) : Number.POSITIVE_INFINITY;
                                            };

                                            return getVencimento(a) - getVencimento(b);
                                        }).map((linha) => {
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
                                                        <tr className="credit-card-row grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-red-100 hover:shadow-md sm:grid-cols-2 xl:grid-cols-[minmax(110px,0.6fr)_minmax(150px,1.4fr)_minmax(125px,0.8fr)_minmax(125px,0.9fr)_minmax(115px,0.7fr)_220px]">
                                                            <td className="block rounded-xl bg-white p-3 font-medium text-slate-900">
                                                                <span className="block text-[11px] font-bold uppercase tracking-wide text-slate-700">Competência</span>
                                                                {(() => {
                                                                    const d = new Date(mesAno.split("-")[0] + "-" + mesAno.split("-")[1] + "-01");
                                                                    return `${String(d.getUTCMonth() + 1).padStart(2, "0")}/${d.getUTCFullYear()}`;
                                                                })()}
                                                            </td>

                                                            <td className="block rounded-xl bg-white p-3 text-left">
                                                                <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-700">Cartão</span>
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

                                                            <td className="block rounded-xl bg-white p-3 font-semibold text-slate-900">
                                                                <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-700">Provisionado</span>
                                                                <div>
                                                                    {totalFatura.toLocaleString("pt-BR", {
                                                                        style: "currency",
                                                                        currency: "BRL",
                                                                    })}
                                                                    {totalAntecipadoGrupo > 0 && (
                                                                        <p className="mt-1 text-xs font-semibold text-slate-700">
                                                                            Antecipado: {totalAntecipadoGrupo.toLocaleString("pt-BR", {
                                                                                style: "currency",
                                                                                currency: "BRL",
                                                                            })}
                                                                        </p>
                                                                    )}
                                                                </div>
                                                            </td>

                                                            <td className="block rounded-xl bg-white p-3">
                                                                <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-700">Pago</span>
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
                                                                className={`block rounded-xl bg-white p-3 font-semibold ${ultimaDataVencimento &&
                                                                    new Date(ultimaDataVencimento) < new Date() &&
                                                                    totalPagoGrupo <= 0
                                                                    ? "text-red-600"
                                                                    : "text-slate-900"
                                                                    }`}
                                                            >
                                                                <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-700">Vencimento</span>
                                                                {ultimaDataVencimento
                                                                    ? new Date(ultimaDataVencimento).toLocaleDateString("pt-BR")
                                                                    : "-"}
                                                            </td>

                                                            <td className="block self-center p-2 text-center">
                                                                <div className="flex items-center justify-start gap-2 xl:justify-end">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => abrirPagamentoAntecipado(grupo.itens, mesAno, grupo.nome)}
                                                                        title="Antecipar pagamento"
                                                                        aria-label={`Antecipar pagamento da fatura ${grupo.nome}`}
                                                                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-blue-200 bg-white text-blue-700 hover:bg-blue-50"
                                                                    >
                                                                        <CalendarClock className="h-4 w-4" />
                                                                    </button>
                                                                    {!todosPagos && (
                                                                        <button
                                                                            type="button"
                                                                            title="Registrar pagamento"
                                                                            aria-label={`Registrar pagamento da fatura ${grupo.nome}`}
                                                                            onClick={() => confirmarPagamentoFatura(
                                                                                grupo.itens,
                                                                                grupo.nome,
                                                                                totalPendenteGrupo
                                                                            )}
                                                                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-green-600 text-white hover:bg-green-700"
                                                                        >
                                                                            <CircleDollarSign className="h-4 w-4" />
                                                                        </button>
                                                                    )}

                                                                    <button
                                                                        type="button"
                                                                        onClick={() => toggleCartao(`${mesAno}-${grupo.key}`)}
                                                                        title={isExpanded ? "Ocultar lançamentos" : `Ver ${grupo.itens.length} lançamentos`}
                                                                        aria-label={isExpanded
                                                                            ? `Ocultar lançamentos da fatura ${grupo.nome}`
                                                                            : `Ver ${grupo.itens.length} lançamentos da fatura ${grupo.nome}`}
                                                                        aria-expanded={isExpanded}
                                                                        className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border ${todosPagos
                                                                            ? "border-green-200 bg-white text-green-700 hover:bg-green-50"
                                                                            : "border-amber-200 bg-white text-amber-700 hover:bg-amber-50"}`}
                                                                    >
                                                                        {isExpanded ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                                                    </button>
                                                                </div>
                                                            </td>
                                                        </tr>

                                                        {isExpanded && (
                                                            <tr className="block">
                                                                <td colSpan={6} className="block rounded-2xl border border-slate-300 bg-slate-100 p-3">
                                                                    <div className="rounded-xl border border-slate-300 bg-white p-3">
                                                                        <div className="mb-3 flex items-center justify-between">
                                                                            <div className="flex items-center gap-2">
                                                                                <p className="text-sm font-bold uppercase tracking-wide text-slate-800">
                                                                                    Lançamentos de {grupo.nome}
                                                                                </p>
                                                                                {!todosPagos && (
                                                                                    <span className="inline-flex items-center gap-1 rounded-full bg-yellow-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-yellow-700">
                                                                                        <Clock3 className="h-3 w-3" />
                                                                                        Pendente
                                                                                    </span>
                                                                                )}
                                                                            </div>
                                                                            <span className="text-sm font-semibold text-slate-800">
                                                                                {grupo.itens.length} itens
                                                                            </span>
                                                                        </div>

                                                                        <div className="space-y-2">
                                                                            {grupo.itens.map((item: any) => (
                                                                                <div
                                                                                    key={`${item.origemId}-${item.dataProjecao}`}
                                                                                    className="flex flex-col gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 shadow-sm sm:flex-row sm:items-center sm:justify-between"
                                                                                >
                                                                                    <div>
                                                                                        <p className="font-semibold text-slate-900">
                                                                                            {getCategoriaDespesaLabel(item.categoria, item.subcategoria || "")}
                                                                                        </p>
                                                                                        <div className="flex items-center gap-2">
                                                                                            <p className="text-xs font-medium text-slate-700">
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
                                                                                        <span className="font-semibold text-slate-900">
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
                                                    className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-red-100 hover:shadow-md sm:grid-cols-2 xl:grid-cols-[minmax(110px,0.6fr)_minmax(150px,1.4fr)_minmax(125px,0.8fr)_minmax(125px,0.9fr)_minmax(115px,0.7fr)_220px]"
                                                >
                                                    <td className="block rounded-xl bg-slate-50/80 p-3">
                                                        <span className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-slate-400">Competência</span>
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

                                                    <td className="block min-w-0 p-3">
                                                        <p className="font-semibold text-slate-900">
                                                            {getCategoriaDespesaLabel(despesa.categoria, despesa.subcategoria || "")}
                                                        </p>
                                                        <p className="mt-0.5 truncate text-sm text-slate-500">
                                                            {despesa.observacao || "Sem descrição"}
                                                        </p>

                                                    </td>

                                                    {/* VALOR PROVISIONADO */}
                                                    <td className="block rounded-xl bg-slate-50/80 p-3">
                                                        <span className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-slate-400">Provisionado</span>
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
                                                    <td className="block p-3">
                                                        <span className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-slate-400">Pago</span>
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
                                                        className={`block rounded-xl bg-slate-50/80 p-3 font-medium ${despesa.dataVencimento &&
                                                            new Date(despesa.dataVencimento) < new Date() &&
                                                            (!despesa.valorPago || despesa.valorPago <= 0)
                                                            ? "text-red-600"
                                                            : "text-slate-700"
                                                            }`}
                                                    >
                                                        <span className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-slate-400">Vencimento</span>
                                                        {despesa.dataVencimento
                                                            ? new Date(
                                                                despesa.dataVencimento
                                                            ).toLocaleDateString("pt-BR")
                                                            : "-"}
                                                    </td>

                                                    <td className="block self-center p-2 text-center">
                                                        <div className="flex items-center justify-start gap-2 xl:justify-end">
                                                            <Link
                                                                href={`/financeiro/despesas-previstas/${despesa.origemId}`}
                                                                aria-label={`Editar despesa ${getCategoriaDespesaLabel(despesa.categoria, despesa.subcategoria || "")}`}
                                                                title="Editar despesa"
                                                                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                                                            >
                                                                <Edit className="h-4 w-4" />
                                                            </Link>

                                                            <button
                                                                type="button"
                                                                onClick={() => excluirDespesa(despesa.origemId)}
                                                                aria-label={`Excluir despesa ${getCategoriaDespesaLabel(despesa.categoria, despesa.subcategoria || "")}`}
                                                                title="Excluir despesa"
                                                                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                                                            >
                                                                <Trash2 className="h-4 w-4" />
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
            ) : (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center shadow-sm">
                    <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
                        <TrendingDown size={22} />
                    </span>
                    <h3 className="mt-4 font-semibold text-slate-900">Nenhuma despesa neste período</h3>
                    <p className="mt-1 text-sm text-slate-500">Escolha outro período ou cadastre uma nova despesa prevista.</p>
                    <Link
                        href="/financeiro/despesas-previstas/novo"
                        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700"
                    >
                        <Plus size={16} /> Nova despesa
                    </Link>
                </div>
            )}
                    </section>
                </div>
            </main>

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
