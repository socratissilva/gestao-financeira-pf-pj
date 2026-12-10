export const TIPOS_MANUTENCAO_UBER = [
  "Troca de óleo",
  "Troca de pneus",
  "Alinhamento e balanceamento",
  "Pastilha de freio",
  "Disco de freio",
  "Suspensão",
  "Ar-condicionado",
  "Bateria",
  "Filtros",
  "Mecânica geral",
  "Elétrica geral",
  "Correia dentada",
  "Estética",
  "Outros",
] as const;

export type TipoManutencaoUber =
  (typeof TIPOS_MANUTENCAO_UBER)[number];

type RegraManutencao = { meses: number; km: number };

export const REGRAS_MANUTENCAO_UBER: Partial<
  Record<TipoManutencaoUber, RegraManutencao>
> = {
  "Troca de óleo": { meses: 6, km: 10000 },
  "Troca de pneus": { meses: 12, km: 40000 },
  "Alinhamento e balanceamento": { meses: 6, km: 10000 },
  "Pastilha de freio": { meses: 8, km: 20000 },
  "Disco de freio": { meses: 8, km: 20000 },
  Suspensão: { meses: 12, km: 30000 },
  "Ar-condicionado": { meses: 12, km: 15000 },
  "Mecânica geral": { meses: 12, km: 10000 },
  "Correia dentada": { meses: 60, km: 100000 },
  Bateria: { meses: 24, km: 0 },
  Filtros: { meses: 6, km: 10000 },
  Outros: { meses: 6, km: 10000 },
};

const REGRAS_MANUTENCAO_UBER_LEGADAS: Record<
  string,
  RegraManutencao
> = {
  Freios: { meses: 8, km: 20000 },
  "Revisão geral": { meses: 12, km: 10000 },
};

export function calcularPrevisaoManutencaoUber(
  tipo: string,
  dataBase: string | Date | null | undefined,
  kmBase: number
): { proximaData: Date | null; proximaKm: number | null } {
  const regra = REGRAS_MANUTENCAO_UBER[
    tipo as TipoManutencaoUber
  ] ?? REGRAS_MANUTENCAO_UBER_LEGADAS[tipo];

  if (!regra) {
    return { proximaData: null, proximaKm: null };
  }

  let proximaData: Date | null = null;
  if (dataBase) {
    const data = new Date(dataBase);
    if (!Number.isNaN(data.getTime())) {
      data.setMonth(data.getMonth() + regra.meses);
      proximaData = data;
    }
  }

  const proximaKm =
    regra.km > 0 && Number.isFinite(kmBase) && kmBase > 0
      ? kmBase + regra.km
      : null;

  return { proximaData, proximaKm };
}
