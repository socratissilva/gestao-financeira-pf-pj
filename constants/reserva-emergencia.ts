export const RESERVA_PRODUTOS = [
  { value: "CDB", label: "CDB" },
  { value: "TESOURO_DIRETO", label: "Tesouro Direto" },
  { value: "ETF_RENDA_FIXA", label: "ETF de Renda Fixa" },
  { value: "LCI", label: "LCI" },
  { value: "LCA", label: "LCA" },
  { value: "POUPANCA", label: "Poupança" },
  { value: "FUNDO_RENDA_FIXA", label: "Fundo de Renda Fixa" },
  { value: "CONTA_REMUNERADA", label: "Conta remunerada" },
  { value: "DEBENTURE", label: "Debênture" },
  { value: "OUTRO", label: "Outro" },
] as const;

export type ReservaProduto = (typeof RESERVA_PRODUTOS)[number]["value"];
