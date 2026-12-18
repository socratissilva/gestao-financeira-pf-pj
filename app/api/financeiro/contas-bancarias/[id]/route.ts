import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { connectDB } from "@/lib/mongodb";
import ContaBancaria from "@/models/ContaBancaria";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    const { id } = await params;
    const body = await req.json();
    await connectDB();

    const conta = await ContaBancaria.findOne({
      _id: id,
      usuarioId: session.user.id,
      ativa: true,
    });
    if (!conta) {
      return NextResponse.json(
        { error: "Conta bancária não encontrada." },
        { status: 404 }
      );
    }

    if (body.nome !== undefined) conta.nome = String(body.nome).trim();
    if (body.banco !== undefined) conta.banco = String(body.banco).trim();
    if (body.tipo !== undefined) conta.tipo = body.tipo;
    if (body.saldo !== undefined) {
      const saldo = Number(body.saldo);
      if (!Number.isFinite(saldo)) {
        return NextResponse.json(
          { error: "Informe um saldo válido." },
          { status: 400 }
        );
      }
      conta.saldo = saldo;
      conta.sincronizadaEm = new Date();
    }

    await conta.save();
    return NextResponse.json({ message: "Conta atualizada.", conta });
  } catch (error) {
    console.error("Erro ao atualizar conta bancária:", error);
    return NextResponse.json(
      { error: "Erro interno ao atualizar conta bancária." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    const { id } = await params;
    await connectDB();
    const conta = await ContaBancaria.findOneAndUpdate(
      { _id: id, usuarioId: session.user.id, ativa: true },
      { ativa: false },
      { new: true }
    );

    if (!conta) {
      return NextResponse.json(
        { error: "Conta bancária não encontrada." },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: "Conta removida." });
  } catch (error) {
    console.error("Erro ao remover conta bancária:", error);
    return NextResponse.json(
      { error: "Erro interno ao remover conta bancária." },
      { status: 500 }
    );
  }
}
