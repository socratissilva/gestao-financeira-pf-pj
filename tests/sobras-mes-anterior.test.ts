import assert from "node:assert/strict";
import test from "node:test";
import { gerarSobrasMesAnterior } from "../lib/financeiro/sobras-mes-anterior";

test("carrega o saldo líquido mês a mês durante o período projetado", () => {
  const sobras = gerarSobrasMesAnterior(
    [
      {
        mesAno: "2026-12-01",
        dataRecebimento: "2026-12-10",
        valorRecebido: 100,
      },
    ],
    [
      {
        mesAno: "2026-12-01",
        dataPagamento: "2026-12-15",
        valorPago: 20,
      },
      {
        mesAno: "2027-01-01",
        dataPagamento: "2027-01-15",
        valorPago: 10,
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

test("carrega para o mês seguinte o recebido menos o pago", () => {
  const sobras = gerarSobrasMesAnterior(
    [
      {
        mesAno: "2026-01-01T00:00:00.000Z",
        valorRecebido: 100,
      },
    ],
    [
      {
        mesAno: "2026-01-01T00:00:00.000Z",
        valorPago: 35,
      },
    ]
  );

  assert.equal(sobras.find((sobra) => sobra._id.endsWith("2026-02"))?.valor, 65);
});

test("carrega para janeiro o saldo de dezembro agrupando pagamentos pela competência", () => {
  const sobras = gerarSobrasMesAnterior(
    [
      {
        mesAno: "2026-12-01T00:00:00.000Z",
        valorRecebido: 39.99,
      },
      {
        mesAno: "2026-12-01T00:00:00.000Z",
        dataRecebimento: "2026-12-15T00:00:00.000Z",
        valorRecebido: 2972.16,
      },
    ],
    [
      {
        mesAno: "2026-12-01T00:00:00.000Z",
        dataPagamento: "2026-12-15T00:00:00.000Z",
        valorPago: 39.99,
      },
      {
        mesAno: "2027-01-01T00:00:00.000Z",
        dataPagamento: "2026-12-15T00:00:00.000Z",
        valorPago: 2972.16,
      },
    ]
  );

  assert.equal(sobras.find((sobra) => sobra._id.endsWith("2027-01"))?.valor, 2972.16);
  assert.equal(sobras.some((sobra) => sobra._id.endsWith("2027-02")), false);
});

test("carrega saldos negativos e os atualiza com os movimentos seguintes", () => {
  const sobras = gerarSobrasMesAnterior(
    [
      {
        mesAno: "2026-01-01T00:00:00.000Z",
        valorRecebido: 100,
      },
      {
        mesAno: "2026-02-01T00:00:00.000Z",
        valorRecebido: 10,
      },
      {
        mesAno: "2026-03-01T00:00:00.000Z",
        valorRecebido: 25,
      },
    ],
    [
      {
        mesAno: "2026-01-01T00:00:00.000Z",
        valorPago: 130,
      },
    ]
  );

  assert.equal(sobras.find((sobra) => sobra._id.endsWith("2026-02"))?.valor, -30);
  assert.equal(sobras.find((sobra) => sobra._id.endsWith("2026-02"))?.valorRecebido, 0);
  assert.equal(sobras.find((sobra) => sobra._id.endsWith("2026-03"))?.valor, -20);
  assert.equal(sobras.find((sobra) => sobra._id.endsWith("2026-04"))?.valor, 5);
});
