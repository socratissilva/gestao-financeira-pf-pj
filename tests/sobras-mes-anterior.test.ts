import assert from "node:assert/strict";
import test from "node:test";
import { gerarSobrasMesAnterior } from "../lib/financeiro/sobras-mes-anterior";

test("carrega o saldo previsto acumulado mês a mês durante o período projetado", () => {
  const sobras = gerarSobrasMesAnterior(
    [
      {
        mesAno: "2026-12-01",
        valor: 100,
      },
    ],
    [
      {
        mesAno: "2026-12-01",
        valor: 20,
      },
      {
        mesAno: "2027-01-01",
        valor: 10,
      },
    ]
  );

  assert.equal(sobras[0].mesAno.toISOString().slice(0, 7), "2027-01");
  assert.equal(sobras[0].valor, 80);
  assert.equal(sobras[1].mesAno.toISOString().slice(0, 7), "2027-02");
  assert.equal(sobras[1].valor, 70);
  assert.equal(sobras.length, 13);
  assert.equal(sobras.at(-1)?.mesAno.toISOString().slice(0, 7), "2028-01");
});

test("carrega a receita prevista menos a despesa prevista para o mês seguinte", () => {
  const sobras = gerarSobrasMesAnterior(
    [
      {
        mesAno: "2026-01-01T00:00:00.000Z",
        valor: 100,
      },
    ],
    [
      {
        mesAno: "2026-01-01T00:00:00.000Z",
        valor: 35,
      },
    ]
  );

  assert.equal(sobras.find((sobra) => sobra._id.endsWith("2026-02"))?.valor, 65);
});

test("carrega para janeiro o saldo previsto de dezembro agrupando pela competência", () => {
  const sobras = gerarSobrasMesAnterior(
    [
      {
        mesAno: "2026-12-01T00:00:00.000Z",
        valor: 39.99,
      },
      {
        mesAno: "2026-12-01T00:00:00.000Z",
        valor: 2972.16,
      },
    ],
    [
      {
        mesAno: "2026-12-01T00:00:00.000Z",
        valor: 39.99,
      },
      {
        mesAno: "2027-01-01T00:00:00.000Z",
        valor: 2972.16,
      },
    ]
  );

  assert.equal(sobras.find((sobra) => sobra._id.endsWith("2027-01"))?.valor, 2972.16);
  assert.equal(sobras.some((sobra) => sobra._id.endsWith("2027-02")), false);
});

test("propaga saldo previsto negativo acumulado para os meses seguintes", () => {
  const sobras = gerarSobrasMesAnterior(
    [
      {
        mesAno: "2026-01-01T00:00:00.000Z",
        valor: 100,
      },
      {
        mesAno: "2026-02-01T00:00:00.000Z",
        valor: 10,
      },
      {
        mesAno: "2026-03-01T00:00:00.000Z",
        valor: 25,
      },
    ],
    [
      {
        mesAno: "2026-01-01T00:00:00.000Z",
        valor: 130,
      },
    ]
  );

  assert.equal(sobras.find((sobra) => sobra._id.endsWith("2026-02"))?.valor, -30);
  assert.equal(sobras.find((sobra) => sobra._id.endsWith("2026-02"))?.valorRecebido, 0);
  assert.equal(sobras.find((sobra) => sobra._id.endsWith("2026-03"))?.valor, -20);
  assert.equal(sobras.find((sobra) => sobra._id.endsWith("2026-04"))?.valor, 5);
});

test("propaga o saldo previsto de janeiro para fevereiro e acumula o de fevereiro para março", () => {
  const sobras = gerarSobrasMesAnterior(
    [
      { mesAno: "2027-01-01T00:00:00.000Z", valor: 8326.28 },
      { mesAno: "2027-02-01T00:00:00.000Z", valor: 5000 },
    ],
    [
      { mesAno: "2027-01-01T00:00:00.000Z", valor: 9876.86 },
      { mesAno: "2027-02-01T00:00:00.000Z", valor: 4000 },
    ]
  );

  assert.equal(sobras.find((sobra) => sobra._id.endsWith("2027-02"))?.valor, -1550.58);
  assert.equal(sobras.find((sobra) => sobra._id.endsWith("2027-03"))?.valor, -550.58);
});
