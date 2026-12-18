// Contas do orçamento por etapas e da divisão com o parceiro.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  areaTotal, totalItem, totalItens, valorEtapa, totalOrcamento, equivalenteDiarias,
  conferirEtapa, ratearEntrada, dividirEtapa
} from '../js/calculos.js';

test('calculadora de área', () => {
  // dois cômodos (3 × 4 e 2,5 × 2) menos uma porta (0,8 × 2,1)
  assert.equal(areaTotal([{ a: 3, b: 4 }, { a: 2.5, b: 2 }], [{ a: 0.8, b: 2.1 }]), 15.32);
  assert.equal(areaTotal([], []), 0);
  assert.equal(areaTotal([{ a: 1, b: 1 }], [{ a: 2, b: 2 }]), 0); // nunca negativa
  assert.equal(areaTotal([{ a: 3, b: 4 }, { a: null, b: 2 }]), 12); // medida incompleta não conta
});

test('totais de item, etapa e orçamento', () => {
  assert.equal(totalItem({ quantidade: 15.32, precoUnit: 45_00 }), 689_40);
  assert.equal(totalItem({ quantidade: 3, precoUnit: 250_00 }), 750_00);
  const etapa = { itens: [{ quantidade: 10, precoUnit: 40_00 }, { quantidade: 1, precoUnit: 1000_00 }], deslocamento: 50_00 };
  assert.equal(totalItens(etapa.itens), 1400_00);
  assert.equal(valorEtapa(etapa, 'linha'), 1450_00);
  assert.equal(valorEtapa(etapa, 'embutido'), 1450_00);
  assert.equal(valorEtapa(etapa, 'nao'), 1400_00);
  assert.equal(totalOrcamento({ deslocamentoModo: 'nao', etapas: [etapa, etapa] }), 2800_00);
  assert.equal(equivalenteDiarias(1000_00, 250_00), 4);
  assert.equal(equivalenteDiarias(900_00, 250_00), 3.6);
  assert.equal(equivalenteDiarias(900_00, 0), 0);
});

test('conferência da etapa (alerta de valor baixo)', () => {
  const ok = conferirEtapa({ valor: 2000_00, dias: 5, diaria: 250_00, custoDia: 15_00, diasParceiro: 3, diariaParceiro: 180_00, deslocamento: 100_00 });
  assert.equal(ok.minimo, 5 * 265_00 + 540_00 + 100_00); // 1965,00
  assert.equal(ok.abaixo, false);
  assert.equal(ok.sobra, 2000_00 - 540_00 - 100_00);
  assert.equal(ok.porDia, Math.round(136000 / 5));
  assert.equal(conferirEtapa({ valor: 1000_00, dias: 5, diaria: 250_00, custoDia: 0 }).abaixo, true);
});

test('rateio da entrada entre as etapas', () => {
  assert.deepEqual(ratearEntrada(1000_00, [3000_00, 1000_00]), [750_00, 250_00]);
  // centavos que não dividem certo: a soma fecha exato
  const r = ratearEntrada(100_00, [100_00, 100_00, 100_00]);
  assert.equal(r.reduce((s, v) => s + v, 0), 100_00);
  assert.deepEqual(r, [3333, 3333, 3334]);
  assert.deepEqual(ratearEntrada(0, [100, 200]), [0, 0]);
  assert.deepEqual(ratearEntrada(500, [0, 0]), [0, 0]);
  assert.deepEqual(ratearEntrada(10_000_00, [100_00, 300_00]), [100_00, 300_00]); // limitada ao total
});

test('divisão: sem parceiro', () => {
  const d = dividirEtapa({ valorEtapa: 3000_00 });
  assert.equal(d.aCobrar, 3000_00);
  assert.equal(d.parteParceiro, 0);
  assert.equal(d.parteResponsavel, 3000_00);
  assert.equal(d.bloqueio, null);
});

test('divisão: parceiro em todos os dias', () => {
  const d = dividirEtapa({ valorEtapa: 3000_00, dias: 10, diariaParceiro: 180_00 });
  assert.equal(d.parteParceiro, 1800_00);
  assert.equal(d.parteResponsavel, 1200_00);
  assert.equal(d.parteParceiro + d.parteResponsavel, d.valorEtapa); // o total do cliente não muda
  assert.equal(d.bloqueio, null);
});

test('divisão: parceiro passando do valor da etapa (prejuízo)', () => {
  assert.equal(dividirEtapa({ valorEtapa: 1000_00, dias: 6, diariaParceiro: 180_00 }).bloqueio, 'prejuizo');
  assert.equal(dividirEtapa({ valorEtapa: 900_00, dias: 5, diariaParceiro: 180_00 }).bloqueio, 'prejuizo'); // igual também bloqueia
});

test('divisão: etapa com entrada', () => {
  // etapa de 3000, entrada rateada de 750 já paga ao responsável
  const d = dividirEtapa({ valorEtapa: 3000_00, descontoEntrada: 750_00, dias: 5, diariaParceiro: 180_00 });
  assert.equal(d.aCobrar, 2250_00);
  assert.equal(d.parteParceiro, 900_00);
  assert.equal(d.parteResponsavel, 1350_00);
  assert.equal(d.descontoEntrada + d.parteResponsavel, 3000_00 - 900_00); // o responsável fica com o resto
  assert.equal(d.bloqueio, null);
  // entrada grande: o que sobra para cobrar não paga o parceiro
  const e = dividirEtapa({ valorEtapa: 3000_00, descontoEntrada: 2500_00, dias: 5, diariaParceiro: 180_00 });
  assert.equal(e.bloqueio, 'entrada');
  // exatamente o que sobra: parceiro recebe tudo, responsável 0 (já recebeu na entrada)
  const f = dividirEtapa({ valorEtapa: 3000_00, descontoEntrada: 2100_00, dias: 5, diariaParceiro: 180_00 });
  assert.equal(f.bloqueio, null);
  assert.equal(f.parteResponsavel, 0);
});
