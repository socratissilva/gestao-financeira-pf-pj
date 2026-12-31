import assert from "node:assert/strict";
import test from "node:test";
import {
  calcularSaldoDespesasPendentes,
  calcularSaldoFaturasCartao,
  calcularTotalAntecipadoFaturas,
} from "../utils/faturas-cartao";

test("abate antecipações na competência correta sem compensar outra fatura", () => {
  const despesas = [
    { mesAno: "2026-03-01T00:00:00.000Z", valor: 80, valorPago: 20 },
    { mesAno: "2026-04-01T00:00:00.000Z", valor: 80, valorPago: 0 },
  ];
  const pagamentosAntecipados = [
    { mesAno: "2026-03-01T00:00:00.000Z", valor: 30 },
    { mesAno: "2026-04-01T00:00:00.000Z", valor: 100 },
  ];

  assert.equal(
    calcularSaldoFaturasCartao(despesas, pagamentosAntecipados),
    30
  );
  assert.equal(despesas[0].valorPago, 20);
  assert.equal(despesas[1].valor, 80);
});

test("soma pagamentos antecipados parciais e limita o saldo a zero", () => {
  assert.equal(
    calcularSaldoFaturasCartao(
      [{ mesAno: "2026-03-01T00:00:00.000Z", valor: 100 }],
      [
        { mesAno: "2026-03-01T00:00:00.000Z", valor: 25 },
        { mesAno: "2026-03-01T00:00:00.000Z", valor: 15 },
      ]
    ),
    60
  );
  assert.equal(
    calcularSaldoFaturasCartao(
      [{ mesAno: "2026-03-01T00:00:00.000Z", valor: 100 }],
      [{ mesAno: "2026-03-01T00:00:00.000Z", valor: 150 }]
    ),
    0
  );
});

test("calcula o saldo pendente abatendo antecipações por cartão e competência", () => {
  const despesas = [
    {
      mesAno: "2026-12-01T00:00:00.000Z",
      dataProjecao: "2027-01-01T00:00:00.000Z",
      valor: 6904.7,
      formaPagamento: "CREDITO",
      cartaoId: "nubank",
    },
    {
      mesAno: "2027-01-01T00:00:00.000Z",
      valor: 100,
      formaPagamento: "CREDITO",
      cartaoId: "outro-cartao",
    },
    { mesAno: "2027-01-01T00:00:00.000Z", valor: 100, valorPago: 50 },
  ];
  const pagamentosAntecipados = [
    {
      mesAno: "2027-01-01T00:00:00.000Z",
      valor: 2000,
      cartaoId: "nubank",
    },
    {
      mesAno: "2027-01-01T00:00:00.000Z",
      valor: 150,
      cartaoId: "outro-cartao",
    },
  ];

  assert.equal(
    calcularSaldoDespesasPendentes(despesas, pagamentosAntecipados),
    4904.7
  );
  assert.equal(
    calcularTotalAntecipadoFaturas(despesas, pagamentosAntecipados),
    2150
  );
});

test("não considera saldo restante de despesa sem cartão com pagamento registrado", () => {
  const despesas = [
    { mesAno: "2027-01-01T00:00:00.000Z", valor: 759, valorPago: 743.82 },
    { mesAno: "2027-01-01T00:00:00.000Z", valor: 50, valorPago: 28.34 },
    { mesAno: "2027-01-01T00:00:00.000Z", valor: 90, valorPago: 0 },
  ];

  assert.equal(calcularSaldoDespesasPendentes(despesas, []), 90);
});
