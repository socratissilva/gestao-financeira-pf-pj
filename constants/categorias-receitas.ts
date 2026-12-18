import { ordenarComOutrosUltimo } from "./ordenacao-categorias";

export const CATEGORIAS = ordenarComOutrosUltimo([
  { value: "RENDA_FIXA_SOCRATIS", label: "Receita Fixa Socratis" },
  { value: "RENDA_VARIAVEL_SOCRATIS", label: "Receita Variável Sócratis" },
  { value: "RENDA_FIXA_KATIA", label: "Receita Fixa Katia" },
  { value: "RENDA_VARIAVEL_KATIA", label: "Receita Variável Katia" },
  { value: "TICKET", label: "Ticket" },
  { value: "DECIMO", label: "13º Salário" },
  { value: "FERIAS", label: "Férias" },
  { value: "OUTROS", label: "Outros" },
  { value: "RESGATE", label: "Resgate" },
  {value: "MES_ANTERIOR", label: "Sobra Mês Anterior"},
 
] as const);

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
