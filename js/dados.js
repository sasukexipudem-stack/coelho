// dados.js — perfil, configurações de preço e meta (com valores padrão). Telas usam isto, não o db.js direto.
import { ler, gravar, novoId } from './db.js';
import { FISCAL } from '../config-fiscal.js';
import { regrasDoAno } from './calculos.js';

const UNICO = 'principal';

export const SERVICOS_SUGERIDOS = [
  'Assentamento de piso',
  'Reboco',
  'Contrapiso',
  'Alvenaria de bloco',
  'Chapisco',
  'Azulejo (revestimento de parede)'
];

export const UNIDADES = ['m²', 'm', 'un'];

function perfilPadrao() {
  return {
    id: UNICO, nome: '', cpf: '', temMEI: null, cnpj: '', dataAbertura: '',
    telefone: '', cidade: '', logo: '', pix: ''
  };
}

function configPadrao() {
  return {
    id: UNICO,
    diaria: 0,
    diasPorMes: 22,
    servicos: SERVICOS_SUGERIDOS.map(nome => ({ id: novoId(), nome, unidade: 'm²', preco: 0 })),
    custos: { transporte: 0, ferramentas: 0, outros: 0 }
  };
}

export async function lerPerfil() { return { ...perfilPadrao(), ...(await ler('perfil', UNICO)) }; }
export async function salvarPerfil(p) { await gravar('perfil', { ...p, id: UNICO }); }

export async function lerConfig() {
  const salvo = await ler('config', UNICO);
  if (!salvo) return configPadrao();
  const c = { ...configPadrao(), ...salvo };
  c.custos = { ...configPadrao().custos, ...(salvo.custos || {}) };
  return c;
}
export async function salvarConfig(c) { await gravar('config', { ...c, id: UNICO }); }

/** meta: { id, ...valores } — ex.: lerMeta('assistente') -> { concluido, passo } */
export async function lerMeta(id) { return (await ler('meta', id)) || { id }; }
export async function salvarMeta(id, valores) { await gravar('meta', { ...(await lerMeta(id)), ...valores, id }); }

/** Regras fiscais do ano (padrão: o ano do relógio do celular). */
export function regras(ano = new Date().getFullYear()) { return regrasDoAno(ano, FISCAL); }
