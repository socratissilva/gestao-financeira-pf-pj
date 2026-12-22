"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import PageHeader from "@/components/PageHeader/PageHeader";
import {
  RESERVA_PRODUTOS,
  type ReservaProduto,
} from "@/constants/reserva-emergencia";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  ChevronDown,
  Landmark,
  Loader2,
  PiggyBank,
  Plus,
  Trash2,
  Wallet,
} from "lucide-react";
import toast from "react-hot-toast";

type TipoMovimentacao = "aporte" | "resgate";
type HistoryFilterType = "all" | "month" | "year";

interface Movimentacao {
  _id: string;
  tipo: TipoMovimentacao;
  valor: number;
  data: string;
  createdAt: string;
}

interface ContaReserva {
  _id: string;
  instituicao: string;
  produto: ReservaProduto;
  saldo: number;
  movimentacoes: Movimentacao[];
}

function getProdutoLabel(produto: ReservaProduto) {
  return RESERVA_PRODUTOS.find((option) => option.value === produto)?.label ?? produto;
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

function getLocalDate() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("pt-BR", { timeZone: "UTC" });
}

export default function ReservaEmergenciaPage() {
  const [contas, setContas] = useState<ContaReserva[]>([]);
  const [tipo, setTipo] = useState<TipoMovimentacao>("aporte");
  const [valor, setValor] = useState("");
  const [instituicao, setInstituicao] = useState("");
  const [produto, setProduto] = useState<ReservaProduto>("CDB");
  const [contaSelecionadaId, setContaSelecionadaId] = useState("");
  const [data, setData] = useState(getLocalDate);
  const [historyFilterType, setHistoryFilterType] = useState<HistoryFilterType>("all");
  const [historyMonth, setHistoryMonth] = useState(getLocalDate().slice(0, 7));
  const [historyYear, setHistoryYear] = useState(String(new Date().getFullYear()));
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [excluindoMovimentacaoId, setExcluindoMovimentacaoId] = useState<string | null>(null);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let ativo = true;

    async function carregarContas() {
      try {
        const response = await fetch("/api/investimentos/reserva-emergencia");
        const result = await response.json();
        if (!response.ok) {
          throw new Error(result.error || "Não foi possível carregar a reserva.");
        }
        if (ativo) {
          const loadedAccounts = (result.contas ?? []) as ContaReserva[];
          const firstAvailableAccount =
            loadedAccounts.find((conta) => conta.saldo > 0) ?? loadedAccounts[0];
          setContas(loadedAccounts);
          setInstituicao((current) => current || firstAvailableAccount?.instituicao || "");
          setContaSelecionadaId((current) => current || firstAvailableAccount?._id || "");
          if (firstAvailableAccount) setProduto(firstAvailableAccount.produto);
        }
      } catch (loadError) {
        if (ativo) {
          setErro(
            loadError instanceof Error
              ? loadError.message
              : "Não foi possível carregar a reserva."
          );
        }
      } finally {
        if (ativo) setCarregando(false);
      }
    }

    carregarContas();
    return () => {
      ativo = false;
    };
  }, []);

  const saldoTotal = useMemo(
    () => contas.reduce((total, conta) => total + conta.saldo, 0),
    [contas]
  );
  const contasComSaldo = useMemo(
    () => contas.filter((conta) => conta.saldo > 0),
    [contas]
  );
  const contaSelecionada = contas.find((conta) => conta._id === contaSelecionadaId);
  const movimentacoes = useMemo(
    () =>
      contas
        .flatMap((conta) =>
          conta.movimentacoes.map((movimento) => ({
            ...movimento,
            instituicao: conta.instituicao,
            produto: conta.produto,
          }))
        )
        .sort(
          (a, b) =>
            new Date(b.data).getTime() - new Date(a.data).getTime() ||
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        ),
    [contas]
  );
  const historyYears = [...new Set([
    String(new Date().getFullYear()),
    ...movimentacoes.map((movimento) => movimento.data.slice(0, 4)),
  ])].sort((a, b) => b.localeCompare(a));
  const movimentacoesFiltradas = movimentacoes.filter((movimento) => {
    if (historyFilterType === "month") return movimento.data.slice(0, 7) === historyMonth;
    if (historyFilterType === "year") return movimento.data.slice(0, 4) === historyYear;
    return true;
  });

  function selecionarTipo(nextTipo: TipoMovimentacao) {
    setErro("");
    setTipo(nextTipo);
    if (
      nextTipo === "resgate" &&
      (!contaSelecionada || contaSelecionada.saldo <= 0) &&
      contasComSaldo.length
    ) {
      setContaSelecionadaId(contasComSaldo[0]._id);
      setInstituicao(contasComSaldo[0].instituicao);
      setProduto(contasComSaldo[0].produto);
    }
  }

  function selecionarProduto(value: string) {
    const nextProduto = value as ReservaProduto;
    setProduto(nextProduto);

    if (tipo === "resgate") {
      const currentInstitutionAccount = contasComSaldo.find(
        (conta) =>
          conta.produto === nextProduto &&
          conta.instituicao === contaSelecionada?.instituicao
      );
      const nextAccount =
        currentInstitutionAccount ??
        contasComSaldo.find((conta) => conta.produto === nextProduto);
      if (nextAccount) {
        setContaSelecionadaId(nextAccount._id);
        setInstituicao(nextAccount.instituicao);
      }
    }
  }

  async function registrarMovimentacao(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErro("");
    setSalvando(true);

    try {
      const response = await fetch("/api/investimentos/reserva-emergencia", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tipo,
          valor: Number(valor),
          instituicao: tipo === "resgate" ? contaSelecionada?.instituicao : instituicao,
          produto: tipo === "resgate" ? contaSelecionada?.produto : produto,
          data,
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || "Não foi possível registrar a movimentação.");
      }

      const refreshResponse = await fetch("/api/investimentos/reserva-emergencia");
      const refreshed = await refreshResponse.json();
      if (!refreshResponse.ok) {
        throw new Error(refreshed.error || "Movimentação salva, mas não foi possível atualizar o saldo.");
      }

      const updatedAccounts = (refreshed.contas ?? []) as ContaReserva[];
      setContas(updatedAccounts);
      const availableAccounts = updatedAccounts.filter((conta) => conta.saldo > 0);
      const matchingAccount = updatedAccounts.find(
          (conta) =>
            conta.instituicao ===
              (tipo === "resgate" ? contaSelecionada?.instituicao : instituicao) &&
            conta.produto === (tipo === "resgate" ? contaSelecionada?.produto : produto)
        );
      const updatedSelectedAccount =
        (matchingAccount?.saldo ? matchingAccount : undefined) ??
        availableAccounts[0] ??
        matchingAccount ??
        updatedAccounts[0];
      setContaSelecionadaId(updatedSelectedAccount?._id ?? "");
      setInstituicao(updatedSelectedAccount?.instituicao ?? "");
      if (updatedSelectedAccount) setProduto(updatedSelectedAccount.produto);
      setValor("");
    } catch (saveError) {
      setErro(
        saveError instanceof Error
          ? saveError.message
          : "Não foi possível registrar a movimentação."
      );
    } finally {
      setSalvando(false);
    }
  }

  async function excluirMovimentacao(movimentacao: (typeof movimentacoes)[number]) {
    const tipoLabel = movimentacao.tipo === "aporte" ? "aporte" : "resgate";
    toast((toastItem) => (
      <div className="flex min-w-[280px] flex-col gap-3">
        <p className="font-medium text-slate-900">Excluir lançamento do histórico?</p>
        <p className="text-sm text-slate-500">
          O {tipoLabel} de {formatCurrency(movimentacao.valor)} será removido e o saldo do produto
          será ajustado.
        </p>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={() => toast.dismiss(toastItem.id)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={async () => {
              toast.dismiss(toastItem.id);
              await excluirMovimentacaoConfirmada(movimentacao);
            }}
            className="rounded-lg bg-red-600 px-3 py-1.5 text-sm text-white hover:bg-red-700"
          >
            Excluir
          </button>
        </div>
      </div>
    ), { duration: 10000 });
  }

  async function excluirMovimentacaoConfirmada(
    movimentacao: (typeof movimentacoes)[number]
  ) {
    setErro("");
    setExcluindoMovimentacaoId(movimentacao._id);

    try {
      const response = await fetch("/api/investimentos/reserva-emergencia", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ movimentacaoId: movimentacao._id }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || "Não foi possível excluir o lançamento.");
      }

      setContas((current) =>
        current.flatMap((conta) => {
          if (conta._id !== result.contaId) return [conta];
          if (result.contaRemovida) return [];

          return [{
            ...conta,
            saldo: result.saldo,
            movimentacoes: conta.movimentacoes.filter(
              (item) => item._id !== movimentacao._id
            ),
          }];
        })
      );
      toast.success("Lançamento excluído e saldo ajustado com sucesso!");
    } catch (deleteError) {
      toast.error(
        deleteError instanceof Error
          ? deleteError.message
          : "Não foi possível excluir o lançamento."
      );
    } finally {
      setExcluindoMovimentacaoId(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reserva de Emergência"
        subtitle="Acompanhe seus aportes, resgates e saldo por banco ou corretora."
      />

      {erro && (
        <div
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          role="alert"
        >
          {erro}
        </div>
      )}

      <section className="grid gap-4 md:grid-cols-2">
        <article className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-emerald-100 p-3 text-emerald-700">
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm text-slate-500">Saldo total da reserva</p>
              <p className="text-2xl font-bold text-slate-900">
                {carregando ? "Carregando..." : formatCurrency(saldoTotal)}
              </p>
            </div>
          </div>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-sky-100 p-3 text-sky-700">
              <Landmark className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm text-slate-500">Instituições cadastradas</p>
              <p className="text-2xl font-bold text-slate-900">{contasComSaldo.length}</p>
            </div>
          </div>
        </article>
      </section>

      <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(300px,0.8fr)]">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => selecionarTipo("aporte")}
              aria-pressed={tipo === "aporte"}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold ${
                tipo === "aporte"
                  ? "bg-emerald-700 text-white"
                  : "border border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Plus className="h-4 w-4" />
              Registrar aporte
            </button>
            <button
              type="button"
              onClick={() => selecionarTipo("resgate")}
              aria-pressed={tipo === "resgate"}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold ${
                tipo === "resgate"
                  ? "bg-amber-600 text-white"
                  : "border border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              <ArrowUpRight className="h-4 w-4" />
              Realizar resgate
            </button>
          </div>

          <h2 className="text-lg font-semibold text-slate-900">
            {tipo === "aporte" ? "Novo aporte" : "Resgatar da reserva"}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {tipo === "aporte"
              ? "Informe o valor, a instituição, o produto e a data do aporte."
              : "O resgate será descontado do produto selecionado nessa instituição."}
          </p>

          <form onSubmit={registrarMovimentacao} className="mt-5 space-y-4">
            <label className="block text-sm font-medium text-slate-700">
              Valor (R$)
              <input
                type="number"
                min="0.01"
                step="0.01"
                required
                value={valor}
                onChange={(event) => setValor(event.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-slate-900 outline-none focus:border-emerald-600"
                placeholder="0,00"
              />
            </label>

            <label className="block text-sm font-medium text-slate-700">
              Banco ou corretora
              {tipo === "resgate" ? (
                <select
                  required
                  value={contaSelecionadaId}
                  onChange={(event) => {
                    const selectedAccount = contas.find(
                      (conta) => conta._id === event.target.value
                    );
                    setContaSelecionadaId(event.target.value);
                    if (selectedAccount) {
                      setInstituicao(selectedAccount.instituicao);
                      setProduto(selectedAccount.produto);
                    }
                  }}
                  disabled={!contasComSaldo.length}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-slate-900 outline-none focus:border-emerald-600 disabled:bg-slate-100"
                >
                  {contasComSaldo.length ? (
                    contasComSaldo.map((conta) => (
                      <option key={conta._id} value={conta._id}>
                        {conta.instituicao} · {getProdutoLabel(conta.produto)} — {formatCurrency(conta.saldo)}
                      </option>
                    ))
                  ) : (
                    <option value="">Registre um aporte primeiro</option>
                  )}
                </select>
              ) : (
                <input
                  type="text"
                  required
                  maxLength={120}
                  list="instituicoes-reserva"
                  value={instituicao}
                  onChange={(event) => setInstituicao(event.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-slate-900 outline-none focus:border-emerald-600"
                  placeholder="Ex.: Banco ou corretora"
                />
              )}
              <datalist id="instituicoes-reserva">
                {contas.map((conta) => (
                  <option key={conta._id} value={conta.instituicao} />
                ))}
              </datalist>
            </label>

            <label className="block text-sm font-medium text-slate-700">
              Tipo de produto
              <select
                required
                value={tipo === "resgate" ? contaSelecionada?.produto ?? produto : produto}
                onChange={(event) => selecionarProduto(event.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-slate-900 outline-none focus:border-emerald-600"
              >
                {RESERVA_PRODUTOS.filter(
                  (option) =>
                    tipo === "aporte" ||
                    contasComSaldo.some((conta) => conta.produto === option.value)
                ).map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-sm font-medium text-slate-700">
              Data {tipo === "aporte" ? "do aporte" : "do resgate"}
              <span className="relative mt-1.5 block">
                <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="date"
                  required
                  value={data}
                  onChange={(event) => setData(event.target.value)}
                  className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-3 text-slate-900 outline-none focus:border-emerald-600"
                />
              </span>
            </label>

            <button
              type="submit"
              disabled={
                salvando ||
                carregando ||
                (tipo === "resgate" && (!contaSelecionada || !contaSelecionada.saldo))
              }
              className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60 ${
                tipo === "aporte"
                  ? "bg-emerald-700 hover:bg-emerald-800"
                  : "bg-amber-600 hover:bg-amber-700"
              }`}
            >
              {salvando ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : tipo === "aporte" ? (
                <PiggyBank className="h-4 w-4" />
              ) : (
                <ArrowDownLeft className="h-4 w-4" />
              )}
              {salvando
                ? "Salvando..."
                : tipo === "aporte"
                  ? "Confirmar aporte"
                  : "Confirmar resgate"}
            </button>
          </form>
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-3">
            <div className="rounded-xl bg-slate-100 p-2.5 text-slate-600">
              <Landmark className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-semibold text-slate-900">Saldo por instituição</h2>
              <p className="text-sm text-slate-500">Valores atualizados pelos movimentos registrados.</p>
            </div>
          </div>

          {carregando ? (
            <p className="py-8 text-center text-sm text-slate-500">Carregando saldos...</p>
          ) : contasComSaldo.length ? (
            <ul className="divide-y divide-slate-100">
              {contasComSaldo.map((conta) => (
                <li key={conta._id} className="flex items-center justify-between gap-3 py-4">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-slate-700">{conta.instituicao}</span>
                    <span className="block truncate text-xs text-slate-500">{getProdutoLabel(conta.produto)}</span>
                  </span>
                  <span className="shrink-0 text-sm font-bold text-slate-900">
                    {formatCurrency(conta.saldo)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="py-8 text-center">
              <p className="text-sm text-slate-500">Nenhuma instituição com saldo positivo.</p>
              <p className="mt-1 text-xs text-slate-400">Aportes e resgates anteriores permanecem no histórico.</p>
            </div>
          )}
        </section>
      </section>

      <details className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 transition hover:bg-slate-50/80 [&::-webkit-details-marker]:hidden">
          <span>
            <span className="block font-bold text-slate-900">Histórico da reserva</span>
            <span className="mt-1 block text-sm text-slate-500">
              {movimentacoes.length}{" "}
              {movimentacoes.length === 1 ? "lançamento registrado" : "lançamentos registrados"}
            </span>
          </span>
          <ChevronDown className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-180" />
        </summary>
        <div className="border-t border-slate-100">
        {carregando ? (
          <p className="px-5 py-8 text-center text-sm text-slate-500">Carregando histórico...</p>
        ) : (
          <>
            <div className="flex flex-col gap-3 border-b border-slate-100 bg-slate-50/50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <label htmlFor="reserve-history-filter-type" className="text-sm font-medium text-slate-600">
                  Exibir
                </label>
                <select
                  id="reserve-history-filter-type"
                  value={historyFilterType}
                  onChange={(event) =>
                    setHistoryFilterType(event.target.value as HistoryFilterType)
                  }
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                >
                  <option value="all">Todos</option>
                  <option value="month">Por mês</option>
                  <option value="year">Por ano</option>
                </select>
                {historyFilterType === "month" && (
                  <input
                    aria-label="Filtrar lançamentos por mês"
                    type="month"
                    value={historyMonth}
                    onChange={(event) => setHistoryMonth(event.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                  />
                )}
                {historyFilterType === "year" && (
                  <select
                    aria-label="Filtrar lançamentos por ano"
                    value={historyYear}
                    onChange={(event) => setHistoryYear(event.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                  >
                    {historyYears.map((year) => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                  </select>
                )}
              </div>
              <span className="text-xs font-medium text-slate-500">
                {movimentacoesFiltradas.length}{" "}
                {movimentacoesFiltradas.length === 1
                  ? "lançamento encontrado"
                  : "lançamentos encontrados"}
              </span>
            </div>
            {movimentacoesFiltradas.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Movimentação</th>
                  <th className="px-5 py-3 font-semibold">Banco ou corretora</th>
                  <th className="px-5 py-3 font-semibold">Produto</th>
                  <th className="px-5 py-3 font-semibold">Data</th>
                  <th className="px-5 py-3 text-right font-semibold">Valor</th>
                  <th className="px-5 py-3 text-right font-semibold">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {movimentacoesFiltradas.map((movimento) => (
                  <tr key={movimento._id} className="text-slate-700">
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex items-center gap-2 font-medium ${
                          movimento.tipo === "aporte" ? "text-emerald-700" : "text-amber-700"
                        }`}
                      >
                        {movimento.tipo === "aporte" ? (
                          <ArrowDownLeft className="h-4 w-4" />
                        ) : (
                          <ArrowUpRight className="h-4 w-4" />
                        )}
                        {movimento.tipo === "aporte" ? "Aporte" : "Resgate"}
                      </span>
                    </td>
                    <td className="px-5 py-3">{movimento.instituicao}</td>
                    <td className="px-5 py-3">{getProdutoLabel(movimento.produto)}</td>
                    <td className="px-5 py-3">{formatDate(movimento.data)}</td>
                    <td
                      className={`px-5 py-3 text-right font-semibold ${
                        movimento.tipo === "aporte" ? "text-emerald-700" : "text-amber-700"
                      }`}
                    >
                      {movimento.tipo === "aporte" ? "+" : "-"}
                      {formatCurrency(movimento.valor)}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => void excluirMovimentacao(movimento)}
                        disabled={excluindoMovimentacaoId !== null}
                        aria-label={`Excluir ${movimento.tipo === "aporte" ? "aporte" : "resgate"} de ${formatCurrency(movimento.valor)}`}
                        title="Excluir lançamento e ajustar saldo"
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {excluindoMovimentacaoId === movimento._id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                        Excluir
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
            ) : (
              <p className="px-5 py-8 text-center text-sm text-slate-500">
                {movimentacoes.length
                  ? "Nenhum lançamento encontrado para o período selecionado."
                  : "O histórico aparecerá aqui depois do primeiro aporte ou resgate."}
              </p>
            )}
          </>
        )}
        </div>
      </details>
    </div>
  );
}
