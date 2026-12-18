import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    const clientId = process.env.PLUGGY_CLIENT_ID;
    const clientSecret = process.env.PLUGGY_CLIENT_SECRET;
    if (!clientId || !clientSecret) {
      return NextResponse.json(
        {
          error:
            "Credenciais Pluggy não configuradas. Defina PLUGGY_CLIENT_ID e PLUGGY_CLIENT_SECRET.",
        },
        { status: 503 }
      );
    }

    const authResponse = await fetch("https://api.pluggy.ai/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clientId, clientSecret }),
    });

    if (!authResponse.ok) {
      throw new Error(`Falha na autenticação Pluggy (${authResponse.status})`);
    }

    const authData = await authResponse.json();
    const apiKey = authData.apiKey as string;
    const body = await req.json().catch(() => ({}));
    const webhookUrl =
      process.env.PLUGGY_WEBHOOK_URL ||
      (process.env.NEXTAUTH_URL
        ? `${process.env.NEXTAUTH_URL}/api/financeiro/contas-bancarias/webhook`
        : undefined);

    const tokenResponse = await fetch("https://api.pluggy.ai/connect_token", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-KEY": apiKey,
      },
      body: JSON.stringify({
        options: {
          clientUserId: session.user.id,
          avoidDuplicates: true,
          ...(webhookUrl ? { webhookUrl } : {}),
        },
        ...(body.itemId ? { itemId: body.itemId } : {}),
      }),
    });

    if (!tokenResponse.ok) {
      throw new Error(
        `Falha ao criar token Pluggy (${tokenResponse.status})`
      );
    }

    const tokenData = await tokenResponse.json();
    return NextResponse.json({ accessToken: tokenData.accessToken });
  } catch (error) {
    console.error("Erro ao criar token Pluggy:", error);
    return NextResponse.json(
      { error: "Não foi possível iniciar a conexão bancária." },
      { status: 500 }
    );
  }
}
