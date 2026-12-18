import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { connectDB } from "@/lib/mongodb";
import ContaBancaria from "@/models/ContaBancaria";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    await connectDB();
    const contas = await ContaBancaria.find({
      usuarioId: session.user.id,
      ativa: true,
    }).sort({ nome: 1 });

    const saldoTotal = contas.reduce(
      (total, conta) => total + Number(conta.saldo || 0),
      0
    );

    return NextResponse.json({ contas, saldoTotal });
  } catch (error) {
    console.error("Erro ao buscar contas bancárias:", error);
    return NextResponse.json(
      { error: "Não foi possível carregar as contas bancárias." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    const body = await req.json();
    const nome = String(body.nome || "").trim();
    const banco = String(body.banco || "").trim();
    const tipo = ["CORRENTE", "POUPANCA", "SALARIO", "OUTROS"].includes(body.tipo)
      ? body.tipo
      : "CORRENTE";
    const saldo = Number(body.saldo || 0);

    if (!nome) {
      return NextResponse.json(
        { error: "Informe o nome da conta." },
        { status: 400 }
      );
    }
    if (!Number.isFinite(saldo)) {
      return NextResponse.json(
        { error: "Informe um saldo válido." },
        { status: 400 }
      );
    }

    await connectDB();
    const existente = await ContaBancaria.findOne({
      usuarioId: session.user.id,
      nome: { $regex: `^${nome}$`, $options: "i" },
      ativa: true,
    });

    if (existente) {
      return NextResponse.json(
        { error: "Já existe uma conta com esse nome." },
        { status: 400 }
      );
    }

    const conta = await ContaBancaria.create({
      usuarioId: session.user.id,
      nome,
      banco,
      tipo,
      moeda: "BRL",
      saldo,
      sincronizadaEm: new Date(),
      ativa: true,
    });

    return NextResponse.json(
      { message: "Conta bancária criada com sucesso.", conta },
      { status: 201 }
    );
  } catch (error) {
    console.error("Erro ao criar conta bancária:", error);
    return NextResponse.json(
      { error: "Erro interno ao criar conta bancária." },
      { status: 500 }
    );
  }
}
