import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  brl, digitosParaCentavos, hojeISO, dataBR,
  mascaraCNPJ, validaCNPJ, mascaraTelefone
} from '../js/formato.js';

test('dinheiro', () => {
  assert.equal(brl(12345), 'R$ 123,45');
  assert.equal(brl(110000_00), 'R$ 110.000,00');
  assert.equal(brl(0), 'R$ 0,00');
  assert.equal(digitosParaCentavos('R$ 1,505'), 1505);   // digitou mais um 5
  assert.equal(digitosParaCentavos('R$ 1,5'), 15);       // apagou o último
  assert.equal(digitosParaCentavos(''), 0);
  assert.equal(digitosParaCentavos('R$ 0,00'), 0);
});

test('datas', () => {
  assert.equal(hojeISO(new Date(2027, 2, 5)), '2027-03-05');
  assert.equal(dataBR('2027-03-05'), '05/03/2027');
  assert.equal(dataBR(''), '');
});

test('CNPJ', () => {
  assert.equal(mascaraCNPJ('11222333000181'), '11.222.333/0001-81');
  assert.equal(mascaraCNPJ('11222'), '11.222');
  assert.equal(validaCNPJ('11.222.333/0001-81'), true);
  assert.equal(validaCNPJ('11.222.333/0001-82'), false);
  assert.equal(validaCNPJ('11111111111111'), false);
  assert.equal(validaCNPJ('1122233300018'), false);
  // CNPJ com letras (exemplo publicado pela Receita)
  assert.equal(validaCNPJ('12.ABC.345/01DE-35'), true);
  assert.equal(mascaraCNPJ('12abc34501de35'), '12.ABC.345/01DE-35');
});

test('telefone', () => {
  assert.equal(mascaraTelefone('11912345678'), '(11) 91234-5678');
  assert.equal(mascaraTelefone('1132345678'), '(11) 3234-5678');
  assert.equal(mascaraTelefone('11'), '(11');
});
