import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { connectDB } from "@/lib/mongodb";
import ContaBancaria from "@/models/ContaBancaria";

async function criarApiKeyPluggy() {
  const clientId = process.env.PLUGGY_CLIENT_ID;
  const clientSecret = process.env.PLUGGY_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    return null;
  }

  const response = await fetch("https://api.pluggy.ai/auth", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ clientId, clientSecret }),
  });

  if (!response.ok) {
    throw new Error(`Falha na autenticação Pluggy (${response.status})`);
  }

  const data = await response.json();
  return data.apiKey as string | undefined;
}

export async function POST(req: NextRequest) {
  try {
    const cronSecret = process.env.CRON_SECRET;
    const bearer = req.headers.get("authorization");
    const session = await getServerSession(authOptions);
    const isCron =
      Boolean(cronSecret) &&
      bearer === `Bearer ${cronSecret}`;

    if (!isCron && !session?.user?.id) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    await connectDB();
    const apiKey = await criarApiKeyPluggy();
    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "Credenciais Pluggy não configuradas. Defina PLUGGY_CLIENT_ID e PLUGGY_CLIENT_SECRET.",
        },
        { status: 503 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const itemId =
      typeof body.itemId === "string" && body.itemId.trim()
        ? body.itemId.trim()
        : null;
    const accountsUrl = itemId
      ? `https://api.pluggy.ai/accounts?itemId=${encodeURIComponent(itemId)}`
      : "https://api.pluggy.ai/accounts";

    const response = await fetch(accountsUrl, {
      headers: { "X-API-KEY": apiKey },
    });
    if (!response.ok) {
      throw new Error(`Falha ao consultar contas Pluggy (${response.status})`);
    }

    const payload = await response.json();
    const accounts = Array.isArray(payload.results)
      ? payload.results
      : Array.isArray(payload)
        ? payload
        : [];

    if (!isCron && session?.user?.id) {
      for (const account of accounts) {
        const accountId = String(account.id || "");
        if (!accountId) continue;

        await ContaBancaria.findOneAndUpdate(
          {
            usuarioId: session.user.id,
            pluggyAccountId: accountId,
            ativa: true,
          },
          {
            $set: {
              nome: String(account.name || account.displayName || account.number || "Conta Pluggy"),
              banco: String(account.institution?.name || account.bankName || ""),
              tipo: account.type === "SAVINGS"
                ? "POUPANCA"
                : account.type === "SALARY"
                  ? "SALARIO"
                  : "CORRENTE",
              moeda: String(account.currencyCode || "BRL"),
              saldo: Number(account.balance ?? account.availableBalance ?? 0),
              pluggyAccountId: accountId,
              pluggyItemId: itemId || (account.itemId ? String(account.itemId) : null),
              sincronizadaEm: new Date(),
            },
            $setOnInsert: {
              usuarioId: session.user.id,
              ativa: true,
            },
          },
          { upsert: true, new: true }
        );
      }
    } else {
      const contas = await ContaBancaria.find({
        ativa: true,
        pluggyAccountId: { $ne: null },
      });

      const accountsById = new Map<string, any>(
        accounts.map((account: any) => [String(account.id), account])
      );

      for (const conta of contas) {
        const account = accountsById.get(String(conta.pluggyAccountId));
        if (!account) continue;

        conta.saldo = Number(account.balance ?? account.availableBalance ?? conta.saldo);
        conta.sincronizadaEm = new Date();
        await conta.save();
      }
    }

    return NextResponse.json({
      message: "Sincronização concluída.",
      contasSincronizadas: accounts.length,
      sincronizadaEm: new Date(),
    });
  } catch (error) {
    console.error("Erro na sincronização Pluggy:", error);
    return NextResponse.json(
      { error: "Não foi possível sincronizar as contas bancárias." },
      { status: 500 }
    );
  }
}
