import test from 'node:test';
import assert from 'node:assert/strict';
import { lerChavePix, codigoPix, crc16, validaCPF } from '../js/pix.js';
import { gerarQR, faixasQR } from '../js/qr.js';
import { pagamentos, textoCobranca } from '../js/documentos.js';

/** Lê o código em partes: { '54': '10.00', ... } e confere os tamanhos. */
function partes(s) {
  const r = {};
  for (let i = 0; i < s.length;) {
    const id = s.slice(i, i + 2), n = Number(s.slice(i + 2, i + 4));
    r[id] = s.slice(i + 4, i + 4 + n);
    assert.equal(r[id].length, n, `campo ${id}`);
    i += 4 + n;
  }
  return r;
}

test('CRC igual ao do exemplo do manual do Banco Central', () => {
  const s = '00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***6304';
  assert.equal(crc16(s), '1D3D');
  assert.equal(crc16('123456789'), '29B1');
});

test('reconhece cada tipo de chave no formato que o Pix exige', () => {
  const t = (s, d) => { const { tipo, chave } = lerChavePix(s, d); return [tipo, chave]; };
  assert.deepEqual(t('(11) 91234-5678'), ['celular', '+5511912345678']);
  assert.deepEqual(t('11912345678'), ['celular', '+5511912345678']);
  assert.deepEqual(t('+55 11 91234-5678'), ['celular', '+5511912345678']);
  assert.deepEqual(t('111.444.777-35'), ['cpf', '11144477735']);
  assert.deepEqual(t('11.222.333/0001-81'), ['cnpj', '11222333000181']);
  assert.deepEqual(t(' Carlos@Exemplo.com '), ['email', 'carlos@exemplo.com']);
  assert.deepEqual(t('123E4567-e12b-12d3-a456-426655440000'), ['aleatoria', '123e4567-e12b-12d3-a456-426655440000']);
});

test('chave errada não vira código', () => {
  for (const s of ['', '123', 'José', '111.444.777-36', '11.222.333/0001-82', 'a@b', '1133334444', '55119123456789']) {
    assert.equal(lerChavePix(s).tipo, null, s);
  }
});

test('11 números que servem para celular e CPF: pergunta, a não ser que algo desempate', () => {
  // procura um número que seja celular possível e CPF válido
  let d = '';
  for (let i = 0; i < 100000 && !d; i++) { const x = '119' + String(10000000 + i); if (validaCPF(x)) d = x; }
  assert.ok(d);
  assert.equal(lerChavePix(d).tipo, 'duvida');
  assert.equal(lerChavePix(d, { telefone: d }).tipo, 'celular');
  assert.equal(lerChavePix(d, { cpf: d }).tipo, 'cpf');
  assert.equal(lerChavePix(`(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`).tipo, 'celular');
  assert.equal(lerChavePix(`${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`).tipo, 'cpf');
});

test('código com valor: campos, limites e CRC', () => {
  const s = codigoPix({ chave: '+5511912345678', valor: 261150, nome: 'José da Conceição Albuquerque Filho', cidade: 'São José dos Campos - SP', id: 'ORC-905 E1' });
  const p = partes(s);
  assert.equal(p['54'], '2611.50');
  assert.equal(p['53'], '986');
  assert.equal(p['59'], 'Jose da Conceicao Albuque');
  assert.equal(p['60'], 'Sao Jose dos Ca');
  assert.deepEqual(partes(p['26']), { '00': 'br.gov.bcb.pix', '01': '+5511912345678' });
  assert.deepEqual(partes(p['62']), { '05': 'ORC905E1' });
  assert.equal(p['63'], crc16(s.slice(0, -4)));
  assert.equal(partes(codigoPix({ chave: 'a@b.co', valor: 5, nome: 'A', cidade: '' }))['54'], '0.05');
  assert.equal(partes(codigoPix({ chave: 'a@b.co', valor: 5, nome: 'A', cidade: '' }))['60'], 'BRASIL');
});

test('sem chave ou sem valor não gera código', () => {
  assert.equal(codigoPix({ chave: '', valor: 100, nome: 'A' }), '');
  assert.equal(codigoPix({ chave: 'a@b.co', valor: 0, nome: 'A' }), '');
});

test('QR Code: tamanho certo por quantidade de texto (tabela da norma, nível M)', () => {
  // letras que cabem em cada versão, modo byte, nível M
  const CABE = [0, 14, 26, 42, 62, 84, 106, 122, 152, 180, 213, 251, 287, 331, 362, 412, 450, 504, 560, 624, 666];
  for (let v = 1; v <= 20; v++) {
    assert.equal(gerarQR('x'.repeat(CABE[v])).length, v * 4 + 17, `v${v}`);
    if (v < 20) assert.equal(gerarQR('x'.repeat(CABE[v] + 1)).length, v * 4 + 21, `v${v} + 1`);
  }
  assert.throws(() => gerarQR('x'.repeat(667)));
});

test('QR Code: faixas cobrem exatamente os quadradinhos escuros', () => {
  const m = gerarQR('teste');
  assert.equal(faixasQR(m).reduce((s, f) => s + f.w, 0), m.flat().filter(Boolean).length);
});

test('cobrança: quem ainda tem a receber, já descontando o que foi pago', () => {
  const perfil = { nome: 'José', pix: '11912345678', cidade: 'Campinas - SP' };
  const parceiro = { nome: 'Carlos', pix: 'carlos@exemplo.com' };
  const divisao = { valorEtapa: 431360, descontoEntrada: 30210, aCobrar: 401150, parteResponsavel: 261150, parteParceiro: 140000 };
  const v = (d) => pagamentos({ perfil, parceiro, divisao, ...d }).map(p => [p.pessoa.nome, p.valor]);
  assert.deepEqual(v({}), [['José', 261150], ['Carlos', 140000]]);
  assert.deepEqual(v({ recebido: 50000 }), [['José', 211150], ['Carlos', 140000]]);
  assert.deepEqual(v({ recebido: 261150 }), [['Carlos', 140000]]);
  assert.deepEqual(v({ recebido: 261150, parceiro: null, divisao: { ...divisao, parteParceiro: 0 } }), []);
  const texto = textoCobranca({ perfil, parceiro, cliente: { nome: 'Maria Souza' }, etapa: { nome: 'Alvenaria' }, divisao, recebido: 50000 }).replace(/\u00a0/g, ' ');
  assert.match(texto, /Já recebi R\$ 500,00 desta etapa/);
  assert.match(texto, /Pagamento \(R\$ 3\.511,50\), em dois Pix/);
});
