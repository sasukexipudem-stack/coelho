// formato.js — dinheiro, datas, CNPJ e telefone (funções puras, testadas em tests/formato.test.js).

const fmtBRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

/** 12345 (centavos) -> "R$ 123,45" */
export function brl(centavos) {
  return fmtBRL.format((centavos || 0) / 100).replace(/\u00a0/g, ' ');
}

/** Campo estilo calculadora: pega só os dígitos digitados e lê como centavos. "1.2a3" -> 123 */
export function digitosParaCentavos(texto) {
  const d = String(texto || '').replace(/\D/g, '').replace(/^0+/, '').slice(0, 11);
  return d ? parseInt(d, 10) : 0;
}

/** Data local de hoje em 'AAAA-MM-DD'. */
export function hojeISO(agora = new Date()) {
  const p = n => String(n).padStart(2, '0');
  return `${agora.getFullYear()}-${p(agora.getMonth() + 1)}-${p(agora.getDate())}`;
}

/** Dia local de um instante guardado em ISO ('2026-12-23T01:30:00.000Z' às 22h30 de Brasília -> '2026-12-22'). Data pura passa direto. */
export function diaDe(instante) {
  if (!instante || instante.length <= 10) return instante || '';
  return hojeISO(new Date(instante));
}

/** '2027-03-05' -> '05/03/2027' */
export function dataBR(iso) {
  if (!iso) return '';
  const [a, m, d] = iso.split('-');
  return `${d}/${m}/${a}`;
}

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho',
  'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

/** 3 -> 'março' */
export function nomeMes(m) { return MESES[m - 1]; }

// ---------- CNPJ (aceita o CNPJ novo com letras, que a Receita usa desde julho/2026) ----------

/** Deixa só letras e números, em maiúsculas, no máximo 14. */
export function limpaCNPJ(s) {
  return String(s || '').toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 14);
}

/** "11222333000181" -> "11.222.333/0001-81" (formata o que já tiver sido digitado). */
export function mascaraCNPJ(s) {
  const c = limpaCNPJ(s);
  let r = c.slice(0, 2);
  if (c.length > 2) r += '.' + c.slice(2, 5);
  if (c.length > 5) r += '.' + c.slice(5, 8);
  if (c.length > 8) r += '/' + c.slice(8, 12);
  if (c.length > 12) r += '-' + c.slice(12, 14);
  return r;
}

/** Confere os 2 dígitos verificadores. Cada caractere vale (código ASCII − 48), então dígitos valem eles mesmos. */
export function validaCNPJ(s) {
  const c = limpaCNPJ(s);
  if (!/^[0-9A-Z]{12}[0-9]{2}$/.test(c)) return false;
  if (/^(.)\1+$/.test(c)) return false;
  const dv = (base) => {
    let peso = 2, soma = 0;
    for (let i = base.length - 1; i >= 0; i--) {
      soma += (base.charCodeAt(i) - 48) * peso;
      peso = peso === 9 ? 2 : peso + 1;
    }
    const r = soma % 11;
    return r < 2 ? 0 : 11 - r;
  };
  const d1 = dv(c.slice(0, 12));
  const d2 = dv(c.slice(0, 12) + d1);
  return c.slice(12) === `${d1}${d2}`;
}

// ---------- CPF ----------

/** "12345678901" -> "123.456.789-01" */
export function mascaraCPF(s) {
  const d = String(s || '').replace(/\D/g, '').slice(0, 11);
  let r = d.slice(0, 3);
  if (d.length > 3) r += '.' + d.slice(3, 6);
  if (d.length > 6) r += '.' + d.slice(6, 9);
  if (d.length > 9) r += '-' + d.slice(9, 11);
  return r;
}

// ---------- Telefone ----------

/** "11912345678" -> "(11) 91234-5678" */
export function mascaraTelefone(s) {
  const d = String(s || '').replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : '';
  const ddd = d.slice(0, 2), resto = d.slice(2);
  if (resto.length <= 4) return `(${ddd}) ${resto}`;
  const corte = resto.length === 9 ? 5 : 4;
  return `(${ddd}) ${resto.slice(0, corte)}-${resto.slice(corte)}`;
}
