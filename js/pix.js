// pix.js — chave Pix e código "copia e cola" com valor (BR Code estático do Banco Central). Puro, testado em tests/pix.test.js.
// O app só monta o texto do código: não fala com banco nenhum e não sabe se o Pix foi pago.
import { limpaCNPJ, mascaraCNPJ, validaCNPJ, mascaraCPF, mascaraTelefone } from './formato.js';

export const NOME_TIPO_CHAVE = { celular: 'Celular', cpf: 'CPF', cnpj: 'CNPJ', email: 'E-mail', aleatoria: 'Chave aleatória' };

/** Confere os 2 dígitos verificadores do CPF. */
export function validaCPF(s) {
  const d = String(s || '').replace(/\D/g, '');
  if (d.length !== 11 || /^(.)\1+$/.test(d)) return false;
  const dv = (n) => {
    let soma = 0;
    for (let i = 0; i < n; i++) soma += Number(d[i]) * (n + 1 - i);
    return (soma * 10) % 11 % 10;
  };
  return dv(9) === Number(d[9]) && dv(10) === Number(d[10]);
}

/**
 * Entende a chave como a pessoa escreveu. Devolve { tipo, chave, mostrar }:
 * chave = do jeito que o Pix exige (celular com +55, CPF/CNPJ só com números/letras); mostrar = com máscara.
 * 11 números podem ser celular OU CPF: se servem para os dois e nada desempata, tipo = 'duvida' (a tela pergunta).
 * Não reconheceu → tipo = null.
 */
export function lerChavePix(texto, { cpf = '', telefone = '' } = {}) {
  const t = String(texto || '').trim();
  const nada = { tipo: null, chave: '', mostrar: t };
  if (!t) return nada;
  if (t.includes('@')) {
    const e = t.toLowerCase();
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length <= 77 ? { tipo: 'email', chave: e, mostrar: e } : nada;
  }
  if (/^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/i.test(t)) {
    const h = t.toLowerCase().replace(/-/g, '');
    const uuid = [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20)].join('-');
    return { tipo: 'aleatoria', chave: uuid, mostrar: uuid };
  }
  if (/^[0-9A-Za-z.\-/\s]+$/.test(t) && limpaCNPJ(t).length === 14 && t.replace(/[^0-9A-Za-z]/g, '').length === 14 && validaCNPJ(t)) {
    return { tipo: 'cnpj', chave: limpaCNPJ(t), mostrar: mascaraCNPJ(t) };
  }
  if (/[A-Za-z]/.test(t)) return nada;

  let d = t.replace(/\D/g, '');
  const comPais = d.length === 13 && d.startsWith('55');
  if (comPais) d = d.slice(2);
  if (d.length !== 11) return nada;
  const comoCelular = { tipo: 'celular', chave: '+55' + d, mostrar: mascaraTelefone(d) };
  const comoCPF = { tipo: 'cpf', chave: d, mostrar: mascaraCPF(d) };
  const podeCelular = /^[1-9][1-9]9\d{8}$/.test(d);
  const podeCPF = !comPais && validaCPF(d);
  if (podeCelular && podeCPF) {
    if (t.includes('(') || t.startsWith('+')) return comoCelular;
    if (/^\d{3}\.\d{3}\.\d{3}-\d{2}$/.test(t)) return comoCPF;
    if (d === String(telefone).replace(/\D/g, '')) return comoCelular;
    if (d === String(cpf).replace(/\D/g, '')) return comoCPF;
    return { tipo: 'duvida', chave: '', mostrar: t };
  }
  return podeCelular ? comoCelular : podeCPF ? comoCPF : nada;
}

/** CRC16-CCITT (polinômio 0x1021, começa em 0xFFFF): os 4 últimos caracteres do código. */
export function crc16(s) {
  let c = 0xffff;
  for (let i = 0; i < s.length; i++) {
    c ^= s.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff;
  }
  return c.toString(16).toUpperCase().padStart(4, '0');
}

/** Tira acento e símbolo e corta no tamanho (nome e cidade do código só aceitam texto simples). */
function simples(s, max) {
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9 ]+/g, ' ')
    .replace(/ +/g, ' ').trim().slice(0, max).trim();
}

const campo = (id, valor) => id + String(valor.length).padStart(2, '0') + valor;

/**
 * Código Pix copia e cola. valor em centavos · chave = lerChavePix(...).chave · id = até 25 letras/números (aparece no extrato).
 * Devolve '' se faltar chave ou valor.
 */
export function codigoPix({ chave, valor, nome, cidade, id = '' }) {
  if (!chave || !(valor > 0)) return '';
  const so = String(cidade || '').split(/\s[-–]\s|[/,(]/)[0]; // "Campinas - SP" → "Campinas"
  const txid = String(id).replace(/[^A-Za-z0-9]/g, '').slice(0, 25) || '***';
  const s = campo('00', '01') +
    campo('26', campo('00', 'br.gov.bcb.pix') + campo('01', chave)) +
    campo('52', '0000') + campo('53', '986') +
    campo('54', `${Math.floor(valor / 100)}.${String(valor % 100).padStart(2, '0')}`) +
    campo('58', 'BR') + campo('59', simples(nome, 25) || 'RECEBEDOR') + campo('60', simples(so, 15) || 'BRASIL') +
    campo('62', campo('05', txid)) + '6304';
  return s + crc16(s);
}

/** Pix de uma pessoa ({ nome, pix, cpf?, telefone?, cidade? }) com valor: { tipo, mostrar, codigo } — codigo '' se a chave não serve. */
export function pixDe(pessoa, valor, id) {
  const { tipo, chave, mostrar } = lerChavePix(pessoa?.pix, pessoa || {});
  return { tipo, mostrar, codigo: codigoPix({ chave, valor, nome: pessoa?.nome, cidade: pessoa?.cidade, id }) };
}
