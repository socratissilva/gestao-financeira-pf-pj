import assert from "node:assert/strict";
import test from "node:test";
import {
  CATEGORIAS_DESPESA,
  criarChaveCategoriaDespesa,
  getCategoriaDespesaLabel,
  normalizarCategoriaDespesa,
  SUBCATEGORIAS_DESPESA,
} from "../constants/categorias-despesas";

test("mantém categorias principais e subseções em ordem alfabética, com Outros por último", () => {
  const isOrdenado = (labels: string[]) => {
    const outrosIndex = labels.indexOf("Outros");
    const demais = outrosIndex === -1 ? labels : labels.slice(0, outrosIndex);

    return (
      demais.every(
        (label, index) =>
          index === 0 || demais[index - 1].localeCompare(label, "pt-BR") <= 0
      ) &&
      (outrosIndex === -1 || outrosIndex === labels.length - 1)
    );
  };

  assert.equal(isOrdenado(CATEGORIAS_DESPESA.map(({ label }) => label)), true);
  for (const opcoes of Object.values(SUBCATEGORIAS_DESPESA)) {
    assert.equal(isOrdenado(opcoes.map(({ label }) => label)), true);
  }
});

test("inclui Ajuste(Cartões), Outros e as subseções definidas para despesas", () => {
  assert.ok(CATEGORIAS_DESPESA.some(({ label }) => label === "Ajuste(Cartões)"));
  assert.ok(CATEGORIAS_DESPESA.some(({ value }) => value === "OUTROS"));
  assert.ok(CATEGORIAS_DESPESA.some(({ value }) => value === "CUIDADOS"));
  for (const categoria of Object.keys(SUBCATEGORIAS_DESPESA)) {
    assert.ok(
      CATEGORIAS_DESPESA.some(({ value }) => value === categoria),
      `A categoria ${categoria} deve estar disponível no formulário`
    );
  }
  assert.deepEqual(
    SUBCATEGORIAS_DESPESA.CUIDADOS.map(({ label }) => label),
    [
      "Barbeiro",
      "Corte de cabelo",
      "Depilação",
      "Estética",
      "Manicure e Pedicure",
      "Produtos de beleza",
      "Salão de beleza",
      "Outros",
    ]
  );
  assert.deepEqual(
    SUBCATEGORIAS_DESPESA.MORADIA.map(({ label }) => label),
    ["Água", "Cama, Mesa e Banho", "Internet", "Luz", "Manutenção da Casa", "Outros"]
  );
  assert.deepEqual(
    SUBCATEGORIAS_DESPESA.VIAGEM.map(({ label }) => label),
    ["Alimentação", "Hospedagem", "Transporte", "Outros"]
  );
});

test("normaliza categorias históricas para as novas categorias e subseções", () => {
  assert.deepEqual(normalizarCategoriaDespesa("AGUA"), {
    categoria: "MORADIA",
    subcategoria: "AGUA",
  });
  assert.equal(
    criarChaveCategoriaDespesa("VIAGEM_TRANSPORTE"),
    "VIAGEM::TRANSPORTE"
  );
  assert.equal(
    getCategoriaDespesaLabel("MORADIA::AGUA"),
    "Moradia - Água"
  );
  assert.equal(
    getCategoriaDespesaLabel("CUIDADOS - CABELO"),
    "Cuidados Pessoais - Corte de cabelo"
  );
  assert.equal(
    getCategoriaDespesaLabel("INVESTIMENTOS", "Compras para o Filho"),
    "Investimentos - Filho"
  );
  assert.equal(
    getCategoriaDespesaLabel("INVESTIMENTOS - COMPRAS PARA O FILHO"),
    "Investimentos - Filho"
  );
});
