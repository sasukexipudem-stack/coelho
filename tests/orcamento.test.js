// Contas do orçamento por etapas e da divisão com o parceiro.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  areaTotal, totalItem, totalItens, valorEtapa, totalOrcamento, equivalenteDiarias,
  conferirEtapa, ratearEntrada, dividirEtapa, somaDiasServicos, diasDaEquipe, contaEtapa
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

test('equipe da etapa: dias de cada um pela escolha', () => {
  assert.equal(somaDiasServicos([{ tipo: 'diaria', quantidade: 3 }, { tipo: 'm2', dias: 4 }, { tipo: 'empreitada' }]), 7);
  assert.deepEqual(diasDaEquipe({ diasEstimados: 5, equipe: 'eu' }), { equipe: 'eu', diasEu: 5, diasParceiro: 0, diasAjudante: 0 });
  assert.deepEqual(diasDaEquipe({ diasEstimados: 5, equipe: 'juntos', parceiroId: 'p' }), { equipe: 'juntos', diasEu: 5, diasParceiro: 5, diasAjudante: 0 });
  assert.deepEqual(diasDaEquipe({ diasEstimados: 5, equipe: 'parceiro', parceiroId: 'p' }), { equipe: 'parceiro', diasEu: 0, diasParceiro: 5, diasAjudante: 5 });
  // ajustado à mão
  assert.deepEqual(diasDaEquipe({ diasEstimados: 5, equipe: 'parceiro', diasAjustados: true, diasEu: 1, diasParceiroEstimados: 5, diasAjudante: 3 }),
    { equipe: 'parceiro', diasEu: 1, diasParceiro: 5, diasAjudante: 3 });
  // etapa antiga com parceiro
  assert.deepEqual(diasDaEquipe({ diasEstimados: 6, parceiroId: 'p', diasParceiroEstimados: 4 }), { equipe: 'juntos', diasEu: 6, diasParceiro: 4, diasAjudante: 0 });
});

test('conta da etapa: parceiro recebe direto; ajudante pago por você ou por ele', () => {
  // juntos 5 dias: etapa R$ 3.000, parceiro R$ 200/dia → parceiro 1.000, você 2.000, menos transporte 100
  const j = contaEtapa({ valor: 3000_00, deslocamento: 100_00, diasEu: 5, diaria: 250_00, custoDia: 30_00, diasParceiro: 5, diariaParceiro: 200_00 });
  assert.deepEqual([j.parteParceiro, j.parteVoce, j.sobra, j.porDia, j.minimo, j.abaixo], [1000_00, 2000_00, 1900_00, 380_00, 2500_00, false]);
  // parceiro + ajudante (você não fica), você paga o ajudante R$ 120/dia
  const a = contaEtapa({ valor: 3000_00, diasParceiro: 5, diariaParceiro: 200_00, diasAjudante: 5, diariaAjudante: 120_00 });
  assert.deepEqual([a.parteParceiro, a.parteVoce, a.ajudanteSeu, a.sobra, a.porDia], [1000_00, 2000_00, 600_00, 1400_00, null]);
  // o parceiro paga o ajudante: a parte dele cresce e o cliente paga a ele
  const b = contaEtapa({ valor: 3000_00, diasParceiro: 5, diariaParceiro: 200_00, diasAjudante: 5, diariaAjudante: 120_00, ajudantePagoPor: 'parceiro' });
  assert.deepEqual([b.parteParceiro, b.parteVoce, b.sobra], [1600_00, 1400_00, 1400_00]);
  // preço baixo: avisa
  assert.equal(contaEtapa({ valor: 900_00, diasParceiro: 5, diariaParceiro: 200_00 }).abaixo, true);
  // na cobrança, o ajudante do parceiro entra na parte dele
  assert.equal(dividirEtapa({ valorEtapa: 3000_00, dias: 5, diariaParceiro: 200_00, ajudanteParceiro: 600_00 }).parteResponsavel, 1400_00);
});
