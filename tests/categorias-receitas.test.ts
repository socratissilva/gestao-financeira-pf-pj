import assert from "node:assert/strict";
import test from "node:test";
import { CATEGORIAS, CATEGORIAS_LABEL } from "../constants/categorias-receitas";

test("mantém as categorias de receita em ordem alfabética e preserva as fontes existentes", () => {
  const labels = CATEGORIAS.map(({ label }) => label);
  const labelsOrdenados = [...labels].sort((a, b) =>
    a.localeCompare(b, "pt-BR")
  );

  assert.deepEqual(labels, labelsOrdenados);
  assert.deepEqual(
    labels.filter((label) => label.startsWith("Renda")),
    [
      "Renda Fixa Katia",
      "Renda Fixa Socratis",
      "Renda Variável Katia",
      "Renda Variável Sócratis",
    ]
  );
  assert.equal(CATEGORIAS_LABEL.TICKET, "Ticket");
  assert.equal(CATEGORIAS_LABEL.DECIMO, "13º Salário");
  assert.equal(CATEGORIAS_LABEL.RENDA_1, "Renda 1");
  assert.equal(CATEGORIAS_LABEL.RENDA_2, "Renda 2");
});
