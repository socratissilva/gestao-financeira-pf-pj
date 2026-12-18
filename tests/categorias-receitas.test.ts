import assert from "node:assert/strict";
import test from "node:test";
import { CATEGORIAS, CATEGORIAS_LABEL } from "../constants/categorias-receitas";
import ReceitaPrevista from "../models/ReceitaPrevista";
import ReceitaRealizada from "../models/ReceitaRealizada";

test("aceita a categoria Sobra Mês Anterior nas receitas previstas e realizadas", () => {
  const receitaPrevista = new ReceitaPrevista({
    userId: "usuario-teste",
    mesAno: new Date("2026-01-01"),
    categoria: "MES_ANTERIOR",
    valor: 100,
  });
  const receitaRealizada = new ReceitaRealizada({
    userId: "usuario-teste",
    mesAno: new Date("2026-01-01"),
    categoria: "MES_ANTERIOR",
    valor: 100,
  });

  assert.equal(receitaPrevista.validateSync(), undefined);
  assert.equal(receitaRealizada.validateSync(), undefined);
});

test("mantém as categorias de receita em ordem alfabética e preserva as fontes existentes", () => {
  const labels = CATEGORIAS.map(({ label }) => label);
  const outrosIndex = labels.indexOf("Outros");
  const demais = outrosIndex === -1 ? labels : labels.slice(0, outrosIndex);
  const labelsOrdenados = [...demais].sort((a, b) => a.localeCompare(b, "pt-BR"));

  assert.deepEqual(demais, labelsOrdenados);
  assert.equal(outrosIndex, labels.length - 1);
  assert.deepEqual(
    labels.filter((label) => label.startsWith("Receita")),
    [
      "Receita Fixa Katia",
      "Receita Fixa Socratis",
      "Receita Variável Katia",
      "Receita Variável Sócratis",
    ]
  );
  assert.equal(CATEGORIAS_LABEL.TICKET, "Ticket");
  assert.equal(CATEGORIAS_LABEL.DECIMO, "13º Salário");
  assert.equal(CATEGORIAS_LABEL.RENDA_1, "Renda 1");
  assert.equal(CATEGORIAS_LABEL.RENDA_2, "Renda 2");
});
