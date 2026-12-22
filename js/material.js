// material.js — calculadora de material (funções puras, testadas em tests/material.test.js).
// Entra a área e o tipo de serviço, sai a lista de compras já arredondada para o que a loja vende.
//
// De onde vêm os números (todos já com a perda e a quebra normais de obra):
// - Argamassas, concreto, chapisco, contrapiso, reboco e blocos: composições do SINAPI (tabela da Caixa):
//   87292, 87301, 87313, 94964, 87879, 87630, 87640, 87529, 103328, 103330 e 103316.
//   Tamanhos de bloco que não estão nessas composições saem pela medida da peça (marcados com "medida").
// - Argamassa colante: tabela de consumo da Portobello (até 899 cm² simples, acima disso dupla colagem).
// - Rejunte: (A + B) ÷ (A × B) × espessura × junta × 1,8 (fator que bate com a tabela do Rejunte Portobello).
// É estimativa para comprar: parede torta e contrapiso desnivelado gastam mais.

/** Quanto leva 1 m³ de massa pronta (cimento e cal em kg, areia e brita em m³). */
const MASSAS = {
  '1:2:8': { cimento: 195.86, cal: 174.1, areiaMedia: 1.16 },         // assentar bloco e rebocar
  '1:4': { cimento: 461.09, areiaMedia: 1.366 },                      // contrapiso
  '1:3': { cimento: 427.74, areiaGrossa: 0.951 },                     // chapisco
  concreto: { cimento: 322.98, areiaMedia: 0.756, brita: 0.587 }      // 1 : 2,7 : 3 (fck 20)
};

/** Peças e massa de assentar por m² de parede. */
export const BLOCOS = {
  'cer-9x19x19': { nome: 'Bloco cerâmico 9×19×19 (8 furos)', curto: '9×19×19 (8 furos)', porM2: 27.06, massa: 0.01395 },
  'cer-9x14x19': { nome: 'Bloco cerâmico 9×14×19 (6 furos)', curto: '9×14×19 (6 furos)', porM2: 36.1, massa: 0.0162 },   // medida
  'cer-11x19x19': { nome: 'Bloco cerâmico 11,5×19×19', curto: '11,5×19×19', porM2: 27.06, massa: 0.01568 },
  'con-9x19x39': { nome: 'Bloco de concreto 9×19×39', curto: 'Concreto 9×19×39', porM2: 13.15, massa: 0.0093 },
  'con-14x19x39': { nome: 'Bloco de concreto 14×19×39', curto: 'Concreto 14×19×39', porM2: 13.15, massa: 0.01446 },       // medida
  'mac-5x10x20': { nome: 'Tijolo maciço 5×10×20', curto: 'Tijolo maciço', porM2: 85.7, massa: 0.03 }                      // medida
};

/** Tamanhos de peça (cm) e espessura (mm). */
export const PECAS = {
  '30x30': { nome: '30×30', a: 30, b: 30, esp: 8 },
  '45x45': { nome: '45×45', a: 45, b: 45, esp: 8 },
  '60x60': { nome: '60×60', a: 60, b: 60, esp: 9 },
  '80x80': { nome: '80×80', a: 80, b: 80, esp: 10 },
  '20x120': { nome: '20×120 (régua)', a: 20, b: 120, esp: 9 },
  '30x60': { nome: '30×60', a: 30, b: 60, esp: 8 },
  outra: { nome: 'Outro tamanho', a: 0, b: 0, esp: 9 }
};

export const COLANTES = {
  dentro: { nome: 'Cerâmica, dentro de casa', tipo: 'AC-I' },
  fora: { nome: 'Cerâmica, área externa', tipo: 'AC-II' },
  porcelanato: { nome: 'Porcelanato', tipo: 'AC-III' }
};

/** Serviços da calculadora. `espessuras` em cm; `padrao` = como começa. */
export const SERVICOS_MATERIAL = {
  alvenaria: { nome: 'Parede de bloco', ico: '🧱', padrao: { bloco: 'cer-9x19x19' } },
  chapisco: { nome: 'Chapisco', ico: '🧱', padrao: {} },
  reboco: { nome: 'Reboco (massa única)', ico: '🏠', espessuras: [1.5, 2, 2.5, 3], padrao: { espessura: 2 } },
  contrapiso: { nome: 'Contrapiso', ico: '📐', espessuras: [3, 4, 5, 6, 7], padrao: { espessura: 4 } },
  piso: { nome: 'Piso', ico: '⬜', peca: true, padrao: { peca: '60x60', junta: 3, colante: 'dentro', diagonal: false } },
  azulejo: { nome: 'Azulejo (parede)', ico: '⬜', peca: true, padrao: { peca: '30x60', junta: 3, colante: 'dentro', diagonal: false } },
  concreto: { nome: 'Calçada ou piso de concreto', ico: '🛣️', espessuras: [5, 7, 10], padrao: { espessura: 7 } }
};

export function novoServicoMaterial(tipo, area = 0) {
  return { tipo, area, ...structuredClone(SERVICOS_MATERIAL[tipo].padrao) };
}

/** Medidas da peça do serviço, em cm: { a, b, esp } (null se é "outro tamanho" sem medida). */
export function medidaDaPeca(s) {
  const p = PECAS[s.peca] || PECAS['60x60'];
  if (s.peca !== 'outra') return p;
  return s.pecaA > 0 && s.pecaB > 0 ? { ...p, nome: `${fmt(s.pecaA)}×${fmt(s.pecaB)}`, a: s.pecaA, b: s.pecaB } : null;
}

const fmt = (n, casas = 1) => n.toLocaleString('pt-BR', { maximumFractionDigits: casas });

/** Argamassa colante em kg por m², pelo tamanho da peça (cm²). */
export function colantePorM2(areaPeca) {
  return areaPeca < 400 ? 5 : areaPeca < 900 ? 6 : areaPeca < 7000 ? 8 : 10;
}

/** Rejunte em kg por m². a, b em cm; esp e junta em mm. */
export function rejuntePorM2(a, b, esp, junta) {
  return (a + b) * 10 / (a * 10 * b * 10) * esp * junta * 1.8;
}

/**
 * Quantidades sem arredondar de um serviço: { cimento (kg), cal (kg), areiaMedia, areiaGrossa, brita (m³), pecas: [{ chave, nome, valor, tipo }] }.
 * Área vazia ou peça sem medida → tudo vazio.
 */
export function consumo(s) {
  const area = s.area > 0 ? s.area : 0;
  const out = { pecas: [] };
  const massa = (qual, m3) => { for (const [k, v] of Object.entries(MASSAS[qual])) out[k] = (out[k] || 0) + v * m3; };
  if (!area) return out;
  if (s.tipo === 'alvenaria') {
    const id = BLOCOS[s.bloco] ? s.bloco : 'cer-9x19x19';
    const b = BLOCOS[id];
    out.pecas.push({ chave: 'bloco:' + id, nome: b.nome, valor: b.porM2 * area, tipo: 'bloco' });
    massa('1:2:8', b.massa * area);
  } else if (s.tipo === 'chapisco') {
    massa('1:3', 0.0037 * area);
  } else if (s.tipo === 'reboco') {
    massa('1:2:8', 0.0304 / 1.75 * s.espessura * area);      // SINAPI: 0,0304 m³/m² para 1,75 cm
  } else if (s.tipo === 'contrapiso') {
    massa('1:4', (0.0134 + 0.0099 * s.espessura) * area);    // SINAPI: 0,0431 (3 cm) e 0,053 (4 cm)
    out.cimento += 0.5 * area;                               // nata para grudar na base
  } else if (s.tipo === 'concreto') {
    massa('concreto', s.espessura / 100 * area * 1.1);       // 10% de perda
  } else if (s.tipo === 'piso' || s.tipo === 'azulejo') {
    const p = medidaDaPeca(s);
    if (!p) return out;
    const nome = s.tipo === 'piso' ? 'Piso' : 'Azulejo';
    const colante = COLANTES[s.colante] || COLANTES.dentro;
    out.pecas.push({ chave: `${s.tipo}:${p.nome}`, nome: `${nome} ${p.nome}`, valor: area * (s.diagonal ? 1.15 : 1.1), tipo: 'peca' });
    out.pecas.push({ chave: 'colante:' + colante.tipo, nome: `Argamassa colante ${colante.tipo}`, valor: colantePorM2(p.a * p.b) * area * 1.1, tipo: 'colante' });
    out.pecas.push({ chave: 'rejunte', nome: 'Rejunte', valor: rejuntePorM2(p.a, p.b, p.esp, s.junta || 3) * area * 1.1, tipo: 'rejunte' });
  }
  return out;
}

/** Arredonda para cima em unidades de compra. Até 5% de um saco a mais não obriga a comprar outro (a conta já tem perda). */
const paraCima = (n) => Math.max(1, Math.ceil(n - 0.05));
const meioMetro = (m3) => Math.max(0.5, Math.ceil(m3 * 2 - 0.05) / 2);
const plural = (n, um, varios) => `${fmt(n, 0)} ${n === 1 ? um : varios}`;

/** Lista de compras somando todos os serviços: [{ chave, nome, quantidade }], pronta para o orçamento. */
export function listaDeCompras(servicos) {
  const soma = {}, pecas = new Map();
  for (const s of servicos) {
    const { pecas: ps, ...massas } = consumo(s);
    for (const [k, v] of Object.entries(massas)) soma[k] = (soma[k] || 0) + v;
    for (const p of ps) pecas.set(p.chave, { ...p, valor: p.valor + (pecas.get(p.chave)?.valor || 0) });
  }
  const daVez = (tipo) => [...pecas.values()].filter(p => p.tipo === tipo);
  const l = [];
  for (const p of daVez('bloco')) l.push({ chave: p.chave, nome: p.nome, quantidade: `${fmt(Math.ceil(p.valor / 10) * 10, 0)} unidades` });
  for (const p of daVez('peca')) l.push({ chave: p.chave, nome: p.nome, quantidade: `${fmt(Math.ceil(p.valor - 0.05), 0)} m²` });
  if (soma.cimento) l.push({ chave: 'cimento', nome: 'Cimento CP II', quantidade: `${plural(paraCima(soma.cimento / 50), 'saco', 'sacos')} de 50 kg` });
  if (soma.cal) l.push({ chave: 'cal', nome: 'Cal hidratada', quantidade: `${plural(paraCima(soma.cal / 20), 'saco', 'sacos')} de 20 kg` });
  if (soma.areiaMedia) l.push({ chave: 'areiaMedia', nome: 'Areia média', quantidade: `${fmt(meioMetro(soma.areiaMedia))} m³` });
  if (soma.areiaGrossa) l.push({ chave: 'areiaGrossa', nome: 'Areia grossa (chapisco)', quantidade: `${fmt(meioMetro(soma.areiaGrossa))} m³` });
  if (soma.brita) l.push({ chave: 'brita', nome: 'Brita 1', quantidade: `${fmt(meioMetro(soma.brita))} m³` });
  for (const p of daVez('colante')) l.push({ chave: p.chave, nome: p.nome, quantidade: `${plural(paraCima(p.valor / 20), 'saco', 'sacos')} de 20 kg` });
  for (const p of daVez('rejunte')) l.push({ chave: p.chave, nome: p.nome, quantidade: `${fmt(paraCima(p.valor), 0)} kg` });
  return l;
}

/** Que serviço da calculadora corresponde a um serviço escrito no orçamento (null se nenhum). */
export function tipoDoServico(descricao) {
  const t = String(descricao || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (/demoli|retirar|remo[cv]|pintura|limpeza/.test(t)) return null;
  if (/azulej|revestimento/.test(t)) return 'azulejo';
  if (/contra ?-?piso/.test(t)) return 'contrapiso';
  if (/calcada|concret/.test(t) && !/bloco/.test(t)) return 'concreto';
  if (/piso|porcelanato|ceramica/.test(t) && !/bloco/.test(t)) return 'piso';
  if (/chapisc/.test(t)) return 'chapisco';
  if (/reboc|embo[cs]|massa unica/.test(t)) return 'reboco';
  if (/alvenaria|bloco|tijolo|parede|muro/.test(t)) return 'alvenaria';
  return null;
}

/** Serviços por m² do orçamento → serviços da calculadora (mesmo tipo soma a área). */
export function servicosDoOrcamento(orc) {
  const porTipo = new Map();
  for (const e of orc.etapas || []) for (const it of e.itens || []) {
    if (it.tipo !== 'm2' || (it.unidade || 'm²') !== 'm²' || !(it.quantidade > 0)) continue;
    const tipo = tipoDoServico(it.descricao);
    if (tipo) porTipo.set(tipo, Math.round(((porTipo.get(tipo) || 0) + it.quantidade) * 100) / 100);
  }
  return Object.keys(SERVICOS_MATERIAL).filter(t => porTipo.has(t)).map(t => novoServicoMaterial(t, porTipo.get(t)));
}

/** Itens escritos à mão que são a mesma coisa que o app calculou ("Areia" e "Areia média"). */
export function repetidosNaLista(materiais, compras) {
  const igual = (m, c) => { const n = m.nome.trim().toLowerCase(), x = c.nome.toLowerCase(); return x === n || x.startsWith(n + ' '); };
  return (materiais || []).filter(m => !m.calc && (m.nome || '').trim() && compras.some(c => igual(m, c)));
}

/**
 * Junta a conta nova com a lista que já estava no orçamento: troca o que a calculadora tinha posto (`calc: true`)
 * e deixa o que a pessoa escreveu. Item repetido sem quantidade sempre sai; com quantidade, só se trocarRepetidos.
 */
export function juntarNaLista(materiais, compras, trocarRepetidos = false) {
  const saem = new Set(repetidosNaLista(materiais, compras).filter(m => trocarRepetidos || !String(m.quantidade || '').trim()));
  return [...compras.map(c => ({ nome: c.nome, quantidade: c.quantidade, calc: true })),
    ...(materiais || []).filter(m => !m.calc && (m.nome || '').trim() && !saem.has(m))];
}
