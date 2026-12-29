import assert from "node:assert/strict";
import test from "node:test";
import { gerarSobrasMesAnterior } from "../lib/financeiro/sobras-mes-anterior";

test("carrega o saldo líquido mês a mês e limita cada saldo a 12 meses", () => {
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
  assert.equal(sobras.length, 12);
  assert.equal(sobras.at(-1)?.mesAno.toISOString().slice(0, 7), "2027-12");
});
