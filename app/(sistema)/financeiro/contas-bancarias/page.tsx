"use client";

import { useEffect, useState } from "react";
import { Landmark, Plus, RefreshCw, Trash2, WalletCards } from "lucide-react";
import toast from "react-hot-toast";
import dynamic from "next/dynamic";
import PageHeader from "@/components/PageHeader/PageHeader";

const PluggyConnect = dynamic(
  () =>
    import("react-pluggy-connect").then(
      (module) => module.PluggyConnect
    ),
  { ssr: false }
);

interface ContaBancaria {
  _id: string;
  nome: string;
  banco?: string;
  tipo: "CORRENTE" | "POUPANCA" | "SALARIO" | "OUTROS";
  saldo: number;
  pluggyAccountId?: string | null;
  sincronizadaEm?: string | null;
}

export default function ContasBancariasPage() {
  const [contas, setContas] = useState<ContaBancaria[]>([]);
  const [saldoTotal, setSaldoTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [sincronizando, setSincronizando] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [connectToken, setConnectToken] = useState<string | null>(null);
  const [conectandoBanco, setConectandoBanco] = useState(false);
  const [formData, setFormData] = useState({
    nome: "",
    banco: "",
    tipo: "CORRENTE",
    saldo: "",
  });

  async function carregarContas() {
    try {
      setLoading(true);
      const response = await fetch("/api/financeiro/contas-bancarias");
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setContas(data.contas || []);
      setSaldoTotal(Number(data.saldoTotal || 0));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao carregar contas.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    carregarContas();
  }, []);

  async function adicionarConta(event: React.FormEvent) {
    event.preventDefault();
    try {
      const response = await fetch("/api/financeiro/contas-bancarias", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nome: formData.nome,
          banco: formData.banco,
          tipo: formData.tipo,
          saldo: Number(formData.saldo || 0),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      toast.success("Conta bancária adicionada.");
      setFormData({ nome: "", banco: "", tipo: "CORRENTE", saldo: "" });
      setShowForm(false);
      await carregarContas();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao adicionar conta.");
    }
  }

  async function sincronizar() {
    try {
      setSincronizando(true);
      const response = await fetch("/api/financeiro/contas-bancarias/sync", {
        method: "POST",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      toast.success("Contas sincronizadas.");
      await carregarContas();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro na sincronização.");
    } finally {
      setSincronizando(false);
    }
  }

  async function conectarBanco() {
    try {
      setConectandoBanco(true);
      const response = await fetch(
        "/api/financeiro/contas-bancarias/connect-token",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        }
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setConnectToken(data.accessToken);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Erro ao iniciar a conexão bancária."
      );
    } finally {
      setConectandoBanco(false);
    }
  }

  async function concluirConexao(itemId: string) {
    try {
      const response = await fetch(
        "/api/financeiro/contas-bancarias/sync",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ itemId }),
        }
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      toast.success("Conta bancária conectada.");
      setConnectToken(null);
      await carregarContas();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Erro ao importar os saldos da conta."
      );
    }
  }

  async function removerConta(conta: ContaBancaria) {
    if (!window.confirm(`Remover a conta "${conta.nome}"?`)) return;
    try {
      const response = await fetch(
        `/api/financeiro/contas-bancarias/${conta._id}`,
        { method: "DELETE" }
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      toast.success("Conta removida.");
      await carregarContas();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao remover conta.");
    }
  }

  const ultimaSincronizacao = contas.reduce<string | null>((ultima, conta) => {
    if (!conta.sincronizadaEm) return ultima;
    if (!ultima) return conta.sincronizadaEm;
    return new Date(conta.sincronizadaEm) > new Date(ultima)
      ? conta.sincronizadaEm
      : ultima;
  }, null);

  const formatarMoeda = (valor: number) =>
    new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(valor);

  const tipoLabel = (tipo: ContaBancaria["tipo"]) =>
    ({
      CORRENTE: "Conta corrente",
      POUPANCA: "Poupança",
      SALARIO: "Conta salário",
      OUTROS: "Outros",
    })[tipo];

  return (
    <div className="space-y-6">
      {connectToken && (
        <PluggyConnect
          connectToken={connectToken}
          language="pt"
          countries={["BR"]}
          onSuccess={({ item }) => concluirConexao(item.id)}
          onError={(error) => {
            toast.error(error.message || "Erro na conexão bancária.");
            setConnectToken(null);
          }}
          onClose={() => setConnectToken(null)}
        />
      )}

      <div className="flex items-start justify-between gap-4">
        <PageHeader
          title="Contas Bancárias"
          description="Visão dos saldos reais das contas bancárias"
        />
        <div className="flex gap-2">
          <button
            type="button"
            onClick={conectarBanco}
            disabled={conectandoBanco}
            className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-700 shadow-sm transition hover:bg-emerald-100 disabled:opacity-60"
          >
            <Landmark className="h-4 w-4" />
            Conectar banco
          </button>
          <button
            type="button"
            onClick={sincronizar}
            disabled={sincronizando}
            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${sincronizando ? "animate-spin" : ""}`} />
            Sincronizar
          </button>
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-orange-600"
          >
            <Plus className="h-4 w-4" />
            Nova conta
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600">
              <WalletCards className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm text-slate-500">Saldo bancário total</p>
              <p className="text-2xl font-bold text-slate-900">
                {formatarMoeda(saldoTotal)}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Contas cadastradas</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{contas.length}</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Última atualização</p>
          <p className="mt-1 text-lg font-semibold text-slate-900">
            {ultimaSincronizacao
              ? new Date(ultimaSincronizacao).toLocaleString("pt-BR")
              : "Ainda não sincronizado"}
          </p>
        </div>
      </div>

      {showForm && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Nova conta bancária</h2>
          <form onSubmit={adicionarConta} className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-4">
            <div>
              <label className="text-sm font-medium text-slate-700">Nome *</label>
              <input
                value={formData.nome}
                onChange={(event) => setFormData((prev) => ({ ...prev, nome: event.target.value }))}
                className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                placeholder="Ex.: Conta principal"
                required
              />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700">Banco</label>
              <input
                value={formData.banco}
                onChange={(event) => setFormData((prev) => ({ ...prev, banco: event.target.value }))}
                className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                placeholder="Ex.: Nubank"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700">Tipo</label>
              <select
                value={formData.tipo}
                onChange={(event) => setFormData((prev) => ({ ...prev, tipo: event.target.value }))}
                className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="CORRENTE">Conta corrente</option>
                <option value="POUPANCA">Poupança</option>
                <option value="SALARIO">Conta salário</option>
                <option value="OUTROS">Outros</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700">Saldo atual</label>
              <input
                type="number"
                step="0.01"
                value={formData.saldo}
                onChange={(event) => setFormData((prev) => ({ ...prev, saldo: event.target.value }))}
                className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                placeholder="0,00"
              />
            </div>
            <div className="flex items-end gap-2 md:col-span-4">
              <button type="submit" className="rounded-lg bg-orange-500 px-4 py-2 text-sm font-medium text-white hover:bg-orange-600">
                Salvar conta
              </button>
              <button type="button" onClick={() => setShowForm(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-lg font-semibold text-slate-900">Saldos das contas</h2>
        </div>
        {loading ? (
          <div className="px-5 py-10 text-center text-sm text-slate-500">Carregando contas...</div>
        ) : contas.length === 0 ? (
          <div className="px-5 py-10 text-center">
            <Landmark className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-3 text-sm text-slate-500">Nenhuma conta bancária cadastrada.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {contas.map((conta) => (
              <div key={conta._id} className="flex items-center justify-between gap-4 px-5 py-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                    <Landmark className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900">{conta.nome}</p>
                    <p className="text-sm text-slate-500">
                      {[conta.banco, tipoLabel(conta.tipo)].filter(Boolean).join(" • ")}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-lg font-bold text-slate-900">{formatarMoeda(conta.saldo)}</p>
                    <p className="text-xs text-slate-400">
                      {conta.pluggyAccountId ? "Integrada ao banco" : "Cadastro manual"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removerConta(conta)}
                    title="Remover conta"
                    className="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
