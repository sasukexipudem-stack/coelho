// exemplo.js — "dados de exemplo" para ver todas as telas funcionando sem digitar nada.
// Tudo o que é criado aqui leva `exemplo: true` (ou reciboId "exemplo-…") e sai com apagarExemplo().
// Perfil, preços e o estado do assistente são copiados antes e voltam ao apagar.
import { todos, gravar, apagar, novoId } from './db.js';
import { lerPerfil, salvarPerfil, lerConfig, salvarConfig, lerMeta, salvarMeta, regras } from './dados.js';
import { valorEtapa, ratearEntrada, dividirEtapa, tetoDoAno } from './calculos.js';
import { hojeISO } from './formato.js';
import { reciboEtapa } from './documentos.js';
import { listarObrigacoes, somarMeses } from './obrigacoes.js';

const PRECOS = { 'Assentamento de piso': 45_00, Reboco: 35_00, Contrapiso: 30_00, 'Alvenaria de bloco': 48_00, Chapisco: 12_00, 'Azulejo (revestimento de parede)': 50_00 };

/** Data a n dias de hoje (n negativo = passado). */
function dia(n, base = hojeISO()) {
  const [a, m, d] = base.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d + n)).toISOString().slice(0, 10);
}
const instante = (iso) => `${iso}T12:00:00.000Z`;

export async function temExemplo() {
  return !!(await lerMeta('exemplo')).carregado;
}

/** Carrega o exemplo. Devolve false se já estava carregado. */
export async function carregarExemplo() {
  if (await temExemplo()) return false;
  const hoje = hojeISO();
  const ano = Number(hoje.slice(0, 4));
  const perfil = await lerPerfil();
  const config = await lerConfig();
  await salvarMeta('exemplo', {
    carregado: true, em: new Date().toISOString(),
    perfil: structuredClone(perfil), config: structuredClone(config),
    assistente: structuredClone(await lerMeta('assistente')),
    obrigacoes: structuredClone(await lerMeta('obrigacoes'))
  });

  // perfil e preços: completa o que falta; MEI aberto há tempo para a barra do limite aparecer
  Object.assign(perfil, {
    nome: perfil.nome || 'José da Silva', temMEI: true,
    cnpj: perfil.cnpj || '11.222.333/0001-81', dataAbertura: '2024-05-02',
    telefone: perfil.telefone || '(11) 91234-5678', cidade: perfil.cidade || 'Campinas - SP',
    pix: perfil.pix || '11912345678'
  });
  await salvarPerfil(perfil);
  config.diaria = config.diaria || 250_00;
  for (const s of config.servicos) if (!s.preco) s.preco = PRECOS[s.nome] || 40_00;
  if (!config.transporte.modo) config.transporte.modo = 'carro';
  await salvarConfig(config);
  await salvarMeta('assistente', { concluido: true, concluidoEm: hoje });

  const ex = { exemplo: true };
  const parceiro = { id: novoId(), nome: 'Carlos (exemplo)', cnpj: '12.345.678/0001-95', pix: 'carlos@exemplo.com', diaria: 200_00, criadoEm: new Date().toISOString(), ...ex };
  await gravar('parceiros', parceiro);

  const clientes = {};
  for (const [chave, nome, tel, end, cpf] of [
    ['ana', 'Ana Ribeiro', '(19) 99111-2233', 'Rua das Palmeiras, 45', ''],
    ['roberto', 'Roberto Lima', '(19) 99222-3344', 'Av. Brasil, 1200', ''],
    ['fernanda', 'Fernanda Costa', '(19) 99333-4455', 'Rua Sete, 7', ''],
    ['paulo', 'Paulo Mendes', '(19) 99444-5566', 'Rua do Campo, 300', '123.456.789-09'],
    ['maria', 'Maria Souza', '(19) 99555-6677', 'Rua das Flores, 10', '987.654.321-00'],
    ['sergio', 'Sérgio Alves', '(19) 99666-7788', 'Rua Nova, 88', '111.444.777-35']
  ]) {
    clientes[chave] = { id: novoId(), nome, telefone: tel, endereco: end, cpf, ...ex };
    await gravar('clientes', clientes[chave]);
  }

  const servico = (nome) => config.servicos.find(s => s.nome === nome) || { nome, unidade: 'm²', preco: PRECOS[nome] || 40_00 };
  const m2 = (nome, q) => { const s = servico(nome); return { id: novoId(), tipo: 'm2', descricao: s.nome, quantidade: q, unidade: s.unidade, precoUnit: s.preco, servicoId: s.id || null }; };
  const diarias = (q, desc = 'Diárias') => ({ id: novoId(), tipo: 'diaria', descricao: desc, quantidade: q, unidade: '', precoUnit: config.diaria });
  const fechado = (desc, v) => ({ id: novoId(), tipo: 'empreitada', descricao: desc, quantidade: 1, unidade: '', precoUnit: v });
  const etapa = (nome, itens, dias, extra = {}) => ({
    id: novoId(), nome, itens, diasEstimados: dias, deslocamento: dias * 37_80, parceiroId: null, diasParceiroEstimados: 0,
    diasParceiro: [], situacao: 'aberta', divisao: null, cobradaEm: null, reciboEnviado: false, ...extra
  });
  let numero = 900;
  const orcamento = (cliente, situacao, etapas, extra = {}) => ({
    id: novoId(), numero: ++numero, criadoEm: instante(dia(-40)), clienteId: cliente.id, situacao, validadeDias: 15, km: 30,
    deslocamentoModo: 'embutido', entrada: { valor: 0, recebimentoId: null }, etapas,
    materiais: [{ nome: 'Cimento', quantidade: '10 sacos' }, { nome: 'Areia', quantidade: '2 m³' }], observacoes: 'Água e luz por conta do cliente.', ...ex, ...extra
  });
  const recebimento = (campos) => ({
    id: novoId(), criadoEm: new Date().toISOString(), orcamentoId: null, etapaId: null, descricao: '', valor: 0,
    situacao: 'a-receber', data: null, forma: null, notaEmitida: false, numeroNota: '', tomador: { nome: '', cpf: '' },
    origem: 'proprio', reciboId: null, ...ex, ...campos
  });
  const recebs = [];
  const comParceiro = (e, dias) => Object.assign(e, { parceiroId: parceiro.id, diasParceiroEstimados: dias });
  /** Cobra a etapa como a tela "Cobrar" faz e devolve o recebimento a receber. */
  const cobrar = (orc, e, quando, cliente) => {
    const valores = orc.etapas.map(x => valorEtapa(x, orc.deslocamentoModo));
    const i = orc.etapas.indexOf(e);
    const div = dividirEtapa({ valorEtapa: valores[i], descontoEntrada: ratearEntrada(orc.entrada.valor, valores)[i],
      dias: e.parceiroId ? e.diasParceiro.length : 0, diariaParceiro: e.parceiroId ? parceiro.diaria : 0 });
    const { bloqueio, ...guardar } = div;
    Object.assign(e, { situacao: 'cobrada', cobradaEm: instante(quando), divisao: { ...guardar, parceiroNome: e.parceiroId ? parceiro.nome : null }, reciboEnviado: !!e.parceiroId });
    const r = recebimento({ orcamentoId: orc.id, etapaId: e.id, descricao: `Orçamento Nº ${orc.numero} — etapa ${e.nome}`, valor: div.parteResponsavel, tomador: { nome: cliente.nome, cpf: cliente.cpf } });
    e.recebimentoId = r.id;
    recebs.push(r);
    return r;
  };
  const diasUteis = (de, ate) => { const l = []; for (let n = de; n <= ate; n++) { const d = dia(n); const s = new Date(d).getUTCDay(); if (s !== 0 && s !== 6) l.push(d); } return l; };

  const orcs = [];
  // 1. rascunho
  orcs.push(orcamento(clientes.ana, 'rascunho', [etapa('Piso', [m2('Assentamento de piso', 32)], 4)], { criadoEm: instante(dia(-1)) }));
  // 2. enviado, esperando resposta
  orcs.push(orcamento(clientes.roberto, 'enviado', [
    etapa('Alvenaria', [m2('Alvenaria de bloco', 60)], 10),
    etapa('Chapisco e reboco', [m2('Chapisco', 120), m2('Reboco', 120)], 12)
  ], { enviadoEm: instante(dia(-3)), entrada: { valor: 1500_00, recebimentoId: null }, deslocamentoModo: 'linha' }));
  // 3. recusado
  orcs.push(orcamento(clientes.fernanda, 'recusado', [etapa('Muro', [fechado('Muro de divisa, 12 m', 3800_00)], 8)], { enviadoEm: instante(dia(-25)) }));
  // 4. aprovado: entrada ainda não recebida, parceiro com dias marcados
  const e4a = comParceiro(etapa('Contrapiso', [m2('Contrapiso', 45)], 4), 3);
  e4a.diasParceiro = diasUteis(-3, -1).slice(-2);
  orcs.push(orcamento(clientes.paulo, 'aprovado', [e4a, etapa('Piso', [m2('Assentamento de piso', 45), diarias(1, 'Rodapé e acabamento')], 5)],
    { enviadoEm: instante(dia(-10)), entrada: { valor: 1000_00, recebimentoId: null } }));
  // 5. em andamento: entrada recebida, 1ª etapa cobrada (a receber), 2ª aberta com dias do parceiro
  const o5 = orcamento(clientes.maria, 'andamento', [], { enviadoEm: instante(dia(-30)), entrada: { valor: 800_00, recebimentoId: null } });
  const e5a = comParceiro(etapa('Alvenaria', [m2('Alvenaria de bloco', 70), diarias(2, 'Vergas e ajustes')], 12), 8);
  e5a.diasParceiro = diasUteis(-24, -10).slice(0, 7);
  const e5b = comParceiro(etapa('Chapisco e reboco', [m2('Chapisco', 140), m2('Reboco', 140)], 14), 10);
  e5b.diasParceiro = diasUteis(-8, -1);
  o5.etapas = [e5a, e5b];
  const ent5 = recebimento({ orcamentoId: o5.id, etapaId: 'entrada', descricao: `Entrada — orçamento Nº ${o5.numero}`, valor: 800_00, situacao: 'recebido', data: dia(-27), forma: 'pix', tomador: { nome: clientes.maria.nome, cpf: clientes.maria.cpf } });
  o5.entrada.recebimentoId = ent5.id;
  recebs.push(ent5);
  cobrar(o5, e5a, dia(-9), clientes.maria);
  orcs.push(o5);
  // 6. concluído: as duas etapas cobradas e recebidas, com nota
  const o6 = orcamento(clientes.sergio, 'concluido', [], { enviadoEm: instante(dia(-80)) });
  const e6a = etapa('Demolição', [diarias(3, 'Demolição do banheiro')], 3);
  const e6b = comParceiro(etapa('Azulejo', [m2('Azulejo (revestimento de parede)', 28), m2('Assentamento de piso', 6)], 6), 4);
  e6b.diasParceiro = diasUteis(-60, -50).slice(0, 4);
  o6.etapas = [e6a, e6b];
  Object.assign(cobrar(o6, e6a, dia(-70), clientes.sergio), { situacao: 'recebido', data: dia(-68), forma: 'pix', notaEmitida: true, numeroNota: '12' });
  Object.assign(cobrar(o6, e6b, dia(-48), clientes.sergio), { situacao: 'recebido', data: dia(-46), forma: 'transferencia', notaEmitida: true, numeroNota: '15' });
  orcs.push(o6);
  for (const o of orcs) { o.alteradoEm = new Date().toISOString(); await gravar('orcamentos', o); }

  // trabalho na obra de outra pessoa (veio do recibo), ainda a receber
  recebs.push(recebimento({ descricao: 'Etapa Telhado — obra de Lúcia Prado (com Antônio)', valor: 1000_00, origem: 'recibo-parceiro', reciboId: 'exemplo-telhado',
    tomador: { nome: 'Lúcia Prado', cpf: '' }, detalhe: { dias: [], diaria: 200_00, responsavel: { nome: 'Antônio' } } }));

  // serviços pequenos ao longo do ano até a barra do limite ficar amarela (~74%)
  const teto = tetoDoAno(regras(ano), ano, perfil.dataAbertura) || 81000_00;
  const jaRecebido = recebs.filter(r => r.situacao === 'recebido' && r.data.startsWith(String(ano))).reduce((s, r) => s + r.valor, 0);
  let falta = Math.round(teto * 0.74) - jaRecebido;
  const servicos = ['Conserto de calçada', 'Reboco de muro', 'Troca de piso da cozinha', 'Pequenos reparos', 'Contrapiso da garagem', 'Assentamento de porta', 'Churrasqueira'];
  const tomadores = ['Dona Cida', 'Seu Antônio', 'Marcos Paulo', 'Luciana', 'Condomínio Primavera', 'Pedro Henrique'];
  const ultimoDia = Number(hoje.slice(5, 7)) === 1 ? Math.max(1, Number(hoje.slice(8, 10)) - 1) : 28;
  const datas = [];
  for (let m = 1; m <= Number(hoje.slice(5, 7)); m++) {
    for (const d of [5, 18]) {
      const iso = `${ano}-${String(m).padStart(2, '0')}-${String(Math.min(d, ultimoDia)).padStart(2, '0')}`;
      if (iso < hoje) datas.push(iso);
    }
  }
  datas.forEach((data, i) => {
    if (falta <= 0) return;
    const valor = i === datas.length - 1 ? falta : Math.min(falta, Math.round(falta / (datas.length - i) / 10_00) * 10_00);
    falta -= valor;
    const comNota = i % 3 === 0;
    recebs.push(recebimento({ descricao: servicos[i % servicos.length], valor, situacao: 'recebido', data,
      forma: ['pix', 'dinheiro', 'pix', 'transferencia'][i % 4], notaEmitida: comNota, numeroNota: comNota ? String(i + 1) : '',
      tomador: { nome: tomadores[i % tomadores.length], cpf: '' } }));
  });
  // notas: as mais antigas ficam "sem nota (pessoa física)"; as dos últimos 2 meses ficam para emitir
  for (const r of recebs) {
    if (r.situacao === 'recebido' && !r.notaEmitida && r.data < dia(-60) && !regras(Number(r.data.slice(0, 4))).notaObrigatoriaPF) r.notaDispensada = true;
  }
  for (const r of recebs) await gravar('recebimentos', r);

  // obrigações: desde janeiro, quase tudo feito; o relatório de 2 meses atrás ficou atrasado; o atual fica para fazer
  const desde = `${ano}-01`;
  await salvarMeta('obrigacoes', { desde });
  const feitosAntes = new Set((await todos('checklist')).map(x => x.id));
  const lista = listarObrigacoes({ hoje, abertura: perfil.dataAbertura, desde, regrasDe: regras });
  const atrasado = `relatorio-${somarMeses(hoje.slice(0, 7), -2)}`;
  for (const o of lista) {
    if (o.prazo >= hoje || o.id === atrasado || feitosAntes.has(o.id)) continue;
    await gravar('checklist', { id: o.id, feito: true, feitoEm: o.prazo, exemplo: true });
  }
  return true;
}

/** Apaga tudo o que o exemplo criou e devolve perfil, preços e assistente como estavam. */
export async function apagarExemplo() {
  const meta = await lerMeta('exemplo');
  for (const store of ['orcamentos', 'clientes', 'parceiros', 'recebimentos', 'checklist']) {
    for (const x of await todos(store)) {
      if (x.exemplo || (store === 'recebimentos' && String(x.reciboId || '').startsWith('exemplo-'))) await apagar(store, x.id);
    }
  }
  if (meta.perfil) await salvarPerfil(meta.perfil);
  if (meta.config) await salvarConfig(meta.config);
  if (meta.assistente) await gravar('meta', { ...meta.assistente, id: 'assistente' });
  if (meta.obrigacoes?.desde) await gravar('meta', { ...meta.obrigacoes, id: 'obrigacoes' });
  else await apagar('meta', 'obrigacoes');
  await apagar('meta', 'exemplo');
}

/** Recibo de exemplo (arquivo .txt) para testar "Receber recibo do parceiro". */
export function reciboDeExemplo() {
  const agora = new Date().toISOString();
  const { blob, nome, recibo } = reciboEtapa({
    perfil: { nome: 'Antônio (exemplo)', cnpj: '98.765.432/0001-98', telefone: '(19) 98888-0000' },
    parceiro: { nome: 'Você', cnpj: '' },
    cliente: { nome: 'Cláudia Martins', cpf: '', telefone: '', endereco: 'Rua Azul, 9' },
    orc: { numero: 31 },
    etapa: { id: 'exemplo-' + agora.slice(0, 19), nome: 'Reboco', cobradaEm: agora, diasParceiro: [dia(-3), dia(-2), dia(-1)] },
    divisao: { diariaParceiro: 200_00, parteParceiro: 600_00 }
  });
  recibo.reciboId = 'exemplo-' + agora;
  return { blob: new Blob([JSON.stringify(recibo, null, 1)], { type: 'text/plain' }), nome };
}
