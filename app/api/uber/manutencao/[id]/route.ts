// app/api/uber/manutencao/[id]/route.ts
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import ManutencaoUber from "@/models/manutencaoUber";
import mongoose from "mongoose";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { calcularPrevisaoManutencaoUber } from "@/constants/manutencao-uber";

/* =======================================================
   GET BY ID
======================================================= */

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();

    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, message: "Não autenticado" },
        { status: 401 }
      );
    }

    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "ID inválido" },
        { status: 400 }
      );
    }

    const manutencao = await ManutencaoUber.findOne({
      _id: id,
      userId: session.user.id,
    });

    if (!manutencao) {
      return NextResponse.json(
        { success: false, message: "Manutenção não encontrada" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      manutencao,
    });

  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { success: false, message: "Erro ao buscar manutenção" },
      { status: 500 }
    );
  }
}

/* =======================================================
   UPDATE
======================================================= */

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();

    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, message: "Não autenticado" },
        { status: 401 }
      );
    }

    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "ID inválido" },
        { status: 400 }
      );
    }

    const body = await req.json();

    // 🔐 garante que só atualiza do próprio usuário
    const manutencaoExistente = await ManutencaoUber.findOne({
      _id: id,
      userId: session.user.id,
    });

    if (!manutencaoExistente) {
      return NextResponse.json(
        { success: false, message: "Não autorizado ou não encontrado" },
        { status: 404 }
      );
    }

    const previsao = calcularPrevisaoManutencaoUber(
      body.tipo,
      body.data,
      Number(body.km)
    );

    const manutencao = await ManutencaoUber.findByIdAndUpdate(
      id,
      {
        data: new Date(body.data),
        tipo: body.tipo,
        valor: Number(body.valor),
        km: Number(body.km),
        status: body.status || "Concluída",
        proximaData: previsao.proximaData,
        proximaKm: previsao.proximaKm,
        observacoes: body.observacoes || "",
      },
      { new: true }
    );

    return NextResponse.json({
      success: true,
      manutencao,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        message: error.message || "Erro ao atualizar manutenção",
      },
      { status: 500 }
    );
  }
}