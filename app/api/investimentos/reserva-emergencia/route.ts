import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { RESERVA_PRODUTOS, type ReservaProduto } from "@/constants/reserva-emergencia";
import ReservaEmergencia, {
  type ReservaMovimentoTipo,
} from "@/models/ReservaEmergencia";

export const runtime = "nodejs";

let schemaSetup: Promise<void> | null = null;

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

async function ensureSchemaIndexes() {
  if (!schemaSetup) {
    schemaSetup = (async () => {
      await ReservaEmergencia.updateMany(
        { produto: { $exists: false } },
        { $set: { produto: "OUTRO" } }
      );
      await ReservaEmergencia.syncIndexes();
    })().catch((error) => {
      schemaSetup = null;
      throw error;
    });
  }

  await schemaSetup;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseData(value: unknown): Date | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }

  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value
    ? null
    : date;
}

async function getAuthenticatedUserId() {
  const session = await getServerSession(authOptions);
  return session?.user?.id ?? null;
}

export async function GET() {
  try {
    const userId = await getAuthenticatedUserId();
    if (!userId) return jsonError("Não autorizado.", 401);

    await connectDB();
    await ensureSchemaIndexes();
    const contas = await ReservaEmergencia.find({ userId })
      .sort({ instituicao: 1 })
      .lean();

    return NextResponse.json({
      success: true,
      contas: contas.map(({ _id, instituicao, produto, saldo, movimentacoes }) => ({
        _id: _id.toString(),
        instituicao,
        produto,
        saldo: Math.round(saldo * 100) / 100,
        movimentacoes: movimentacoes.map((movimento) => ({
          _id: movimento._id.toString(),
          tipo: movimento.tipo,
          valor: movimento.valor,
          data: movimento.data,
          createdAt: movimento.createdAt,
        })),
      })),
    });
  } catch (error) {
    console.error("Erro ao buscar reserva de emergência:", error);
    return jsonError("Não foi possível carregar a reserva de emergência.", 500);
  }
}

export async function POST(request: Request) {
  try {
    const userId = await getAuthenticatedUserId();
    if (!userId) return jsonError("Não autorizado.", 401);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonError("Corpo da solicitação inválido.", 400);
    }

    if (!isRecord(body)) return jsonError("Dados da movimentação inválidos.", 400);

    const tipo = body.tipo;
    const valor = body.valor;
    const instituicao =
      typeof body.instituicao === "string"
        ? body.instituicao.trim().replace(/\s+/g, " ")
        : "";
    const produto = body.produto;
    const data = parseData(body.data);

    if (tipo !== "aporte" && tipo !== "resgate") {
      return jsonError("Tipo de movimentação inválido.", 400);
    }
    if (
      typeof valor !== "number" ||
      !Number.isFinite(valor) ||
      valor <= 0 ||
      valor > 1_000_000_000_000 ||
      Math.abs(valor * 100 - Math.round(valor * 100)) > 1e-7
    ) {
      return jsonError("Informe um valor positivo com até duas casas decimais.", 400);
    }
    if (!instituicao || instituicao.length > 120) {
      return jsonError("Informe um banco ou corretora (máximo 120 caracteres).", 400);
    }
    if (
      typeof produto !== "string" ||
      !RESERVA_PRODUTOS.some((option) => option.value === produto)
    ) {
      return jsonError("Selecione um produto válido para a reserva.", 400);
    }
    if (!data) return jsonError("Informe uma data válida para a movimentação.", 400);

    await connectDB();
    await ensureSchemaIndexes();
    const movimento = { tipo: tipo as ReservaMovimentoTipo, valor, data };
    const filtro = { userId, instituicao, produto: produto as ReservaProduto };

    if (tipo === "aporte") {
      let conta;
      try {
        conta = await ReservaEmergencia.findOneAndUpdate(
          filtro,
          {
            $inc: { saldo: valor },
            $push: { movimentacoes: movimento },
            $setOnInsert: { userId, instituicao, produto },
          },
          { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: false }
        );
      } catch (error) {
        if (!isRecord(error) || error.code !== 11000) throw error;

        conta = await ReservaEmergencia.findOneAndUpdate(
          filtro,
          { $inc: { saldo: valor }, $push: { movimentacoes: movimento } },
          { new: true, runValidators: true }
        );
      }

      if (!conta) throw new Error("Não foi possível salvar o aporte.");

      return NextResponse.json({
        success: true,
        saldo: Math.round(conta.saldo * 100) / 100,
        instituicao: conta.instituicao,
        produto: conta.produto,
      });
    }

    const conta = await ReservaEmergencia.findOneAndUpdate(
      { ...filtro, saldo: { $gte: valor } },
      {
        $inc: { saldo: -valor },
        $push: { movimentacoes: movimento },
      },
      { new: true, runValidators: true }
    );

    if (!conta) {
      return jsonError("Saldo insuficiente nessa instituição para realizar o resgate.", 409);
    }

    return NextResponse.json({
      success: true,
      saldo: Math.round(conta.saldo * 100) / 100,
      instituicao: conta.instituicao,
      produto: conta.produto,
    });
  } catch (error) {
    console.error("Erro ao registrar movimentação da reserva:", error);
    return jsonError("Não foi possível registrar a movimentação.", 500);
  }
}

export async function DELETE(request: Request) {
  try {
    const userId = await getAuthenticatedUserId();
    if (!userId) return jsonError("Não autorizado.", 401);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonError("Corpo da solicitação inválido.", 400);
    }

    if (!isRecord(body) || typeof body.movimentacaoId !== "string") {
      return jsonError("Informe o lançamento que deseja excluir.", 400);
    }
    if (!/^[a-f\d]{24}$/i.test(body.movimentacaoId)) {
      return jsonError("Identificador de lançamento inválido.", 400);
    }

    await connectDB();
    await ensureSchemaIndexes();

    const movimentacaoId = new Types.ObjectId(body.movimentacaoId);
    const conta = await ReservaEmergencia.findOne({
      userId,
      "movimentacoes._id": movimentacaoId,
    });
    const movimento = conta?.movimentacoes.find((item) =>
      item._id.equals(movimentacaoId)
    );

    if (!conta || !movimento) {
      return jsonError("Lançamento não encontrado.", 404);
    }

    const filtro: Record<string, unknown> = {
      userId,
      _id: conta._id,
      "movimentacoes._id": movimentacaoId,
    };
    const ajusteSaldo =
      movimento.tipo === "aporte" ? -movimento.valor : movimento.valor;

    if (movimento.tipo === "aporte") {
      filtro.saldo = { $gte: movimento.valor };
    }

    const contaAtualizada = await ReservaEmergencia.findOneAndUpdate(
      filtro,
      {
        $inc: { saldo: ajusteSaldo },
        $pull: { movimentacoes: { _id: movimentacaoId } },
      },
      { new: true, runValidators: true }
    );

    if (!contaAtualizada) {
      if (movimento.tipo === "aporte") {
        return jsonError(
          "Não é possível excluir este aporte: o saldo atual não cobre o valor lançado.",
          409
        );
      }
      return jsonError("Lançamento não encontrado.", 404);
    }

    let contaRemovida = false;
    if (
      Math.round(contaAtualizada.saldo * 100) === 0 &&
      contaAtualizada.movimentacoes.length === 0
    ) {
      const resultadoExclusao = await ReservaEmergencia.deleteOne({
        userId,
        _id: contaAtualizada._id,
        saldo: contaAtualizada.saldo,
        "movimentacoes.0": { $exists: false },
      });
      contaRemovida = resultadoExclusao.deletedCount === 1;
    }

    return NextResponse.json({
      success: true,
      contaId: contaAtualizada._id.toString(),
      saldo: Math.round(contaAtualizada.saldo * 100) / 100,
      contaRemovida,
    });
  } catch (error) {
    console.error("Erro ao excluir lançamento da reserva:", error);
    return jsonError("Não foi possível excluir o lançamento.", 500);
  }
}
