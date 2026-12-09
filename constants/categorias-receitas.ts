export const CATEGORIAS = [
  { value: "DECIMO", label: "13º Salário" },
  { value: "FERIAS", label: "Férias" },
  { value: "OUTROS", label: "Outros" },
  { value: "RENDA_FIXA_KATIA", label: "Renda Fixa Katia" },
  { value: "RENDA_FIXA_SOCRATIS", label: "Renda Fixa Socratis" },
  { value: "RENDA_VARIAVEL_KATIA", label: "Renda Variável Katia" },
  { value: "RENDA_VARIAVEL_SOCRATIS", label: "Renda Variável Sócratis" },
  { value: "RESGATE", label: "Resgate" },
  { value: "TICKET", label: "Ticket" },
] as const;

const CATEGORIAS_ANTIGAS_LABEL = {
  RENDA_1: "Renda 1",
  RENDA_2: "Renda 2",
};

export const CATEGORIAS_LABEL = {
  ...Object.fromEntries(CATEGORIAS.map((categoria) => [
    categoria.value,
    categoria.label,
  ])),
  ...CATEGORIAS_ANTIGAS_LABEL,
} as Record<string, string>;

export type CategoriaValue = (typeof CATEGORIAS)[number]["value"];
