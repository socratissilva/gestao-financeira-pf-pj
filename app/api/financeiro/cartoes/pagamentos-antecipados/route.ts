import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import Cartao from "@/models/cartao";
import PagamentoAntecipadoFatura from "@/models/PagamentoAntecipadoFatura";

export const runtime = "nodejs";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, message: "Não autenticado" },
        { status: 401 }
      );
    }

    await connectDB();

    const pagamentosAntecipados = await PagamentoAntecipadoFatura.find({
      userId: session.user.id,
    })
      .sort({ mesAno: 1, createdAt: 1 })
      .lean();

    return NextResponse.json({ success: true, pagamentosAntecipados });
  } catch (error) {
    console.error("Erro ao buscar pagamentos antecipados de fatura:", error);

    return NextResponse.json(
      { success: false, message: "Erro ao buscar pagamentos antecipados." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, message: "Não autenticado" },
        { status: 401 }
      );
    }

    const body = await req.json();
    const cartaoId = String(body.cartaoId || "");
    const competencia = String(body.mesAno || "");
    const valor = Number(body.valor);

    if (!mongoose.Types.ObjectId.isValid(cartaoId)) {
      return NextResponse.json(
        { success: false, message: "Cartão inválido." },
        { status: 400 }
      );
    }

    const partesCompetencia = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(competencia);

    if (!partesCompetencia) {
      return NextResponse.json(
        { success: false, message: "Competência da fatura inválida." },
        { status: 400 }
      );
    }

    if (!Number.isFinite(valor) || valor <= 0) {
      return NextResponse.json(
        { success: false, message: "Informe um valor maior que zero." },
        { status: 400 }
      );
    }

    await connectDB();

    const cartao = await Cartao.findOne({
      _id: cartaoId,
      usuarioId: session.user.id,
      ativo: true,
    }).select("_id");

    if (!cartao) {
      return NextResponse.json(
        { success: false, message: "Cartão não encontrado." },
        { status: 404 }
      );
    }

    const pagamentoAntecipado = await PagamentoAntecipadoFatura.create({
      userId: session.user.id,
      cartaoId: cartao._id,
      mesAno: new Date(
        Date.UTC(
          Number(partesCompetencia[1]),
          Number(partesCompetencia[2]) - 1,
          1
        )
      ),
      valor,
    });

    return NextResponse.json(
      { success: true, pagamentoAntecipado },
      { status: 201 }
    );
  } catch (error) {
    console.error("Erro ao registrar pagamento antecipado de fatura:", error);

    return NextResponse.json(
      { success: false, message: "Erro ao registrar pagamento antecipado." },
      { status: 500 }
    );
  }
}
