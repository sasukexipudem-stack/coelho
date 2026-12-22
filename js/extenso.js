// extenso.js — valor em reais por extenso, para o recibo (função pura, testada em tests/extenso.test.js).

const ATE_19 = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez',
  'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
const DEZENAS = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
const CENTENAS = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];

function ate999(n) {
  if (n === 100) return 'cem';
  const resto = n % 100;
  const fim = resto < 20 ? ATE_19[resto] : [DEZENAS[Math.floor(resto / 10)], ATE_19[resto % 10]].filter(Boolean).join(' e ');
  return [CENTENAS[Math.floor(n / 100)], fim].filter(Boolean).join(' e ');
}

/** 1234 → "mil duzentos e trinta e quatro" (até 999.999.999). */
export function numeroPorExtenso(n) {
  if (!n) return 'zero';
  const milhoes = Math.floor(n / 1e6), milhares = Math.floor(n / 1000) % 1000, resto = n % 1000;
  const partes = [
    milhoes && [milhoes, milhoes === 1 ? 'um milhão' : `${ate999(milhoes)} milhões`],
    milhares && [milhares, milhares === 1 ? 'mil' : `${ate999(milhares)} mil`],
    resto && [resto, ate999(resto)]
  ].filter(Boolean);
  // "mil e duzentos", "mil e cinco", mas "mil duzentos e trinta"
  return partes.reduce((texto, [valor, nome], i) => !i ? nome
    : texto + (i === partes.length - 1 && (valor < 100 || valor % 100 === 0) ? ' e ' : ' ') + nome, '');
}

/** 123456 (centavos) → "mil duzentos e trinta e quatro reais e cinquenta e seis centavos". */
export function reaisPorExtenso(centavos) {
  const reais = Math.floor(centavos / 100), cent = centavos % 100;
  const partes = [];
  if (reais || !cent) partes.push(`${numeroPorExtenso(reais)} ${reais && reais % 1e6 === 0 ? 'de ' : ''}${reais === 1 ? 'real' : 'reais'}`);
  if (cent) partes.push(`${numeroPorExtenso(cent)} ${cent === 1 ? 'centavo' : 'centavos'}`);
  return partes.join(' e ');
}
